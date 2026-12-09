"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { GameHUD, GameTouchControlKey } from "./GameHUD";
import { DoorLockedModal, GameModal, LockerOpenedModal } from "./GameModal";
import { HelmetVisorOverlay } from "./HelmetVisorOverlay";
import { useArcadeInput } from "@/hooks/useArcadeInput";
import { readNormalizedGamepad } from "@/utils/gamepad";
import { buildLidarWorld } from "../lib/lidar3d/level";
import {
  animateLidarWorld,
  damageAliensInBeam,
  emitLidarScan,
  LidarCallbacks,
  resolvePlayerCollision,
  updateLidarSimulation,
} from "../lib/lidar3d/simulation";
import { LoseReason, MapWallRect } from "../lib/lidar3d/types";
import {
  createExplorerViewmodel,
  PaintMode,
  updateExplorerViewmodel,
} from "../lib/lidar3d/viewmodel";
import { ExpeditionAudio } from "../lib/audio";

export interface CaveMapData {
  walls: MapWallRect[];
  playerX: number;
  playerZ: number;
  playerYaw: number;
  doorX: number;
  doorZ: number;
  doorLocked: boolean;
  lockerX: number;
  lockerZ: number;
  lockerOpened: boolean;
  aliens: Array<{ x: number; z: number; alerted: boolean }>;
}

interface GameProps {
  onReturnToHub: () => void;
  onRestart?: () => void;
  onExitToSurface?: (remainingSec: number) => void;
}

export function Game({ onReturnToHub, onRestart, onExitToSurface }: GameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<ExpeditionAudio | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isMapOpen, setIsMapOpen] = useState<boolean>(false);
  const [gameOver, setGameOver] = useState<"win" | "lose" | null>(null);
  const [loseReason, setLoseReason] = useState<LoseReason>("virus");
  const [suitFilter, setSuitFilter] = useState<number>(100);
  const [remainingSec, setRemainingSec] = useState<number>(180);
  const [blurPx, setBlurPx] = useState<number>(0);
  const [energy, setEnergy] = useState<number>(100);
  const [isHiddenInDark, setIsHiddenInDark] = useState<boolean>(true);
  const [doorLocked, setDoorLocked] = useState<boolean>(false);
  const [doorModalOpen, setDoorModalOpen] = useState<boolean>(false);
  const doorModalOpenRef = useRef<boolean>(false);
  const [lockerModalOpen, setLockerModalOpen] = useState<boolean>(false);
  const lockerModalOpenRef = useRef<boolean>(false);
  const [cureApplied, setCureApplied] = useState<boolean>(false);
  const [alertedAliens, setAlertedAliens] = useState<number>(0);
  const [paintMode, setPaintMode] = useState<PaintMode>("idle");
  const [interactProgress, setInteractProgress] = useState<number>(0);
  const [promptText, setPromptText] = useState<string | null>(null);
  const [systemMessage, setSystemMessage] = useState<string>("");
  const [mapData, setMapData] = useState<CaveMapData | null>(null);

  const touchControlsRef = useRef<Record<GameTouchControlKey, boolean>>({
    forward: false,
    backward: false,
    strafeLeft: false,
    strafeRight: false,
    paint: false,
    sprint: false,
    interact: false,
  });

  const safeReturnToHub = useCallback(() => {
    if (typeof document !== "undefined" && document.exitPointerLock) {
      document.exitPointerLock();
    }
    audioRef.current?.playButton();
    onReturnToHub();
  }, [onReturnToHub]);

  const safeReturnToHubRef = useRef(safeReturnToHub);
  useEffect(() => {
    safeReturnToHubRef.current = safeReturnToHub;
  }, [safeReturnToHub]);

  const onExitToSurfaceRef = useRef(onExitToSurface);
  useEffect(() => {
    onExitToSurfaceRef.current = onExitToSurface;
  }, [onExitToSurface]);

  useArcadeInput(undefined, safeReturnToHub);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let width = container.clientWidth || 800;
    let height = container.clientHeight || 600;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current || undefined,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);

    const initialAspect = width / Math.max(1, height);
    const getResponsiveFov = (aspect: number) =>
      aspect < 1
        ? Math.min(106, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(42)) / Math.max(0.48, aspect))))
        : 70;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(getResponsiveFov(initialAspect), initialAspect, 0.05, 120);
    camera.rotation.order = "YXZ";
    scene.add(camera);

    const world = buildLidarWorld(scene);
    const initialScale = height * Math.min(window.devicePixelRatio || 1, 2) * 0.52;
    world.pointMat.uniforms.uScale.value = initialScale;
    world.ambientSporeMat.uniforms.uScale.value = initialScale;
    const viewmodel = createExplorerViewmodel(camera);
    const muzzleWorldPos = new THREE.Vector3();

    let sayTimeout: ReturnType<typeof setTimeout> | null = null;
    let latestInteractProgress = 0;
    let lastUiMode: PaintMode = "idle";
    let lastUiSec = 180;
    let lastUiEnergy = 100;
    let uiFrameCount = 0;
    let wasPaintPressed = false;
    let paintPulseTimer = 0;

    const audio = new ExpeditionAudio();
    audioRef.current = audio;
    audio.init();
    audio.setLoop("insideAmbiance", 0.48);
    audio.setLoop("longerSong", 0.22);

    const callbacks: LidarCallbacks = {
      onMessage: (text) => {
        setSystemMessage(text);
        if (sayTimeout) clearTimeout(sayTimeout);
        sayTimeout = setTimeout(() => setSystemMessage(""), 6000);
      },
      onDoorLocked: () => {
        doorModalOpenRef.current = true;
        setDoorModalOpen(true);
        if (document.exitPointerLock) {
          document.exitPointerLock();
        }
      },
      onLockerOpened: () => {
        lockerModalOpenRef.current = true;
        setLockerModalOpen(true);
        if (document.exitPointerLock) {
          document.exitPointerLock();
        }
      },
      onExitCave: () => {
        world.ended = true;
        if (typeof document !== "undefined" && document.exitPointerLock) {
          document.exitPointerLock();
        }
        onExitToSurfaceRef.current?.(Math.max(1, lastUiSec));
      },
      onSelectCue: () => audio.playScanner(),
      onPowerupCue: () => audio.playRecorder(),
      onHazardCue: () => audio.playHazard(),
      onPromptText: setPromptText,
      onInteractProgress: (progress) => {
        latestInteractProgress = progress;
        setInteractProgress(progress);
      },
      onTelemetry: (t) => {
        if (t.remainingSec !== lastUiSec) {
          lastUiSec = t.remainingSec;
          setRemainingSec(t.remainingSec);
          setSuitFilter(t.suitFilter);
          setBlurPx(t.blurPx);
        }
        if (t.energy !== lastUiEnergy) {
          lastUiEnergy = t.energy;
          setEnergy(t.energy);
        }
        setIsHiddenInDark(t.isHiddenInDark);
        setDoorLocked(t.doorLocked);
        setCureApplied(t.cureApplied);
        setAlertedAliens(t.alertedAliens);
      },
      onFinish: (win, reason) => {
        if (!win) audio.playScream();
        if (!win && reason) setLoseReason(reason);
        setGameOver(win ? "win" : "lose");
        if (document.exitPointerLock) {
          document.exitPointerLock();
        }
      },
    };

    let px = -10.0;
    let pz = 9.5;
    let yaw = 0;
    let pitch = 0;
    let scrollImpulse = 0;
    let exhaustedCooldown = 0;
    const keys: Record<string, boolean> = {};
    const mouse: boolean[] = [false, false, false];
    let isPointerLocked = false;
    let lookTouchId: number | null = null;
    let lastTouchX = 0;
    let lastTouchY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      if (world.ended) return;
      if (lookTouchId === null && e.changedTouches.length > 0) {
        const t = e.changedTouches[0];
        lookTouchId = t.identifier;
        lastTouchX = t.clientX;
        lastTouchY = t.clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (lookTouchId === null || world.ended) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === lookTouchId) {
          e.preventDefault();
          const dx = t.clientX - lastTouchX;
          const dy = t.clientY - lastTouchY;
          lastTouchX = t.clientX;
          lastTouchY = t.clientY;
          yaw -= dx * 0.0055;
          pitch = Math.max(-1.45, Math.min(1.45, pitch - dy * 0.0045));
          break;
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (lookTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === lookTouchId) {
          lookTouchId = null;
          break;
        }
      }
    };

    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement;
      isPointerLocked = locked;
      setIsLocked(locked);
      if (!locked) {
        mouse[0] = false;
        mouse[1] = false;
        mouse[2] = false;
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isPointerLocked) return;
      yaw -= e.movementX * 0.0022;
      pitch = Math.max(-1.45, Math.min(1.45, pitch - e.movementY * 0.0022));
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (isPointerLocked) mouse[e.button] = true;
    };

    const handleMouseUp = (e: MouseEvent) => {
      mouse[e.button] = false;
    };

    const handleContextMenu = (e: MouseEvent) => e.preventDefault();

    const handleWheel = (e: WheelEvent) => {
      const isTarget = isPointerLocked || (container && container.contains(e.target as Node));
      if (!isTarget || world.ended) return;
      e.preventDefault();

      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 30;
      else if (e.deltaMode === 2) delta *= 300;

      const clampedDelta = Math.max(-180, Math.min(180, delta));
      scrollImpulse = Math.max(-3.5, Math.min(3.5, scrollImpulse - clampedDelta * 0.007));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      audio.init();
      keys[e.code] = true;
      if (
        e.key === "Escape" ||
        e.code === "Escape" ||
        e.key === "Backspace" ||
        e.code === "Backspace"
      ) {
        safeReturnToHubRef.current();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const handleResize = () => {
      if (!container) return;
      width = container.clientWidth || 800;
      height = container.clientHeight || 600;
      const nextAspect = width / Math.max(1, height);
      camera.aspect = nextAspect;
      camera.fov = getResponsiveFov(nextAspect);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      const nextScale = height * Math.min(window.devicePixelRatio || 1, 2) * 0.52;
      world.pointMat.uniforms.uScale.value = nextScale;
      world.ambientSporeMat.uniforms.uScale.value = nextScale;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("touchstart", handleTouchStart, { passive: true });
    domEl.addEventListener("touchmove", handleTouchMove, { passive: false });
    domEl.addEventListener("touchend", handleTouchEnd, { passive: true });
    domEl.addEventListener("touchcancel", handleTouchEnd, { passive: true });
    document.addEventListener("pointerlockchange", handlePointerLockChange);
    document.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("contextmenu", handleContextMenu);
    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("resize", handleResize);

    let animId: number;
    let lastTime = performance.now();
    let prevYaw = yaw;
    let prevPitch = pitch;

    function frame(ts: number) {
      animId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (ts - lastTime) / 1000);
      lastTime = ts;
      world.now = ts;

      const prevPx = px;
      const prevPz = pz;
      let frameMode: PaintMode = "idle";
      const touch = touchControlsRef.current;
      const pad = readNormalizedGamepad();
      let wantsSprint = Boolean(keys.ShiftLeft || keys.ShiftRight || touch.sprint);
      let isMovingInput = false;

      if (exhaustedCooldown > 0) {
        exhaustedCooldown = Math.max(0, exhaustedCooldown - dt);
        wantsSprint = false;
      }

      const modalOpen = doorModalOpenRef.current || lockerModalOpenRef.current;

      if (pad.connected && !world.ended && !modalOpen) {
        const turn = (pad.left ? 1 : 0) - (pad.right ? 1 : 0);
        if (turn !== 0) {
          yaw += turn * 2.3 * dt;
        }

        const f = (pad.up ? 1 : 0) - (pad.down ? 1 : 0);
        if (pad.b) {
          if (f !== 0) {
            pitch = Math.max(-1.45, Math.min(1.45, pitch + f * 1.8 * dt));
          }
        } else if (f !== 0) {
          isMovingInput = true;
          const canSprint = wantsSprint && world.energy > 2;
          const sp = (canSprint ? 5.2 : 3.1) * dt;
          [px, pz] = resolvePlayerCollision(
            world.boxes,
            px + -Math.sin(yaw) * f * sp,
            pz + -Math.cos(yaw) * f * sp
          );
        }

        if (pad.a) {
          frameMode = "wide";
        }
      }

      if (!world.ended && !modalOpen && (touch.forward || touch.backward || touch.strafeLeft || touch.strafeRight || touch.paint)) {
        const f = (touch.forward ? 1 : 0) - (touch.backward ? 1 : 0);
        const s = (touch.strafeRight ? 1 : 0) - (touch.strafeLeft ? 1 : 0);
        if (f !== 0 || s !== 0) {
          isMovingInput = true;
          const canSprint = wantsSprint && world.energy > 2;
          const sp = (canSprint ? 5.2 : 3.1) * dt;
          [px, pz] = resolvePlayerCollision(
            world.boxes,
            px + (-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp,
            pz + (-Math.cos(yaw) * f - Math.sin(yaw) * s) * sp
          );
        }
        if (touch.paint) {
          frameMode = "wide";
        }
      }

      if (isPointerLocked && !world.ended && !modalOpen) {
        const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
        const s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
        if (f !== 0 || s !== 0) {
          isMovingInput = true;
        }
        const canSprint = wantsSprint && isMovingInput && world.energy > 2;
        const sp = (canSprint ? 5.2 : 3.1) * dt;

        px += (-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp;
        pz += (-Math.cos(yaw) * f - Math.sin(yaw) * s) * sp;

        if (Math.abs(scrollImpulse) > 0.0001) {
          const step = scrollImpulse * Math.min(1, dt * 12);
          scrollImpulse -= step;
          px += -Math.sin(yaw) * step;
          pz += -Math.cos(yaw) * step;
        }

        [px, pz] = resolvePlayerCollision(world.boxes, px, pz);

        if (mouse[0] || keys.Space) {
          frameMode = "wide";
        }
      } else if (!world.ended && Math.abs(scrollImpulse) > 0.0001) {
        const step = scrollImpulse * Math.min(1, dt * 12);
        scrollImpulse -= step;
        [px, pz] = resolvePlayerCollision(
          world.boxes,
          px + -Math.sin(yaw) * step,
          pz + -Math.cos(yaw) * step
        );
      }

      // Energy only decreases when struck by a monster (no regeneration or sprint drain)
      const actuallySprinting = wantsSprint && isMovingInput && world.energy > 2 && !world.ended;

      camera.position.set(px, 1.6, pz);
      camera.rotation.set(pitch, yaw, 0);

      if (paintPulseTimer > 0) paintPulseTimer = Math.max(0, paintPulseTimer - dt);
      const paintButtonDown = frameMode === "wide";
      const paintTapped = paintButtonDown && !wasPaintPressed;
      wasPaintPressed = paintButtonDown;
      if (paintTapped) {
        paintPulseTimer = 0.18;
      }
      if (!paintTapped && paintPulseTimer <= 0 && frameMode === "wide") {
        frameMode = "idle";
      } else if (paintPulseTimer > 0 && frameMode === "idle") {
        frameMode = "wide";
      }

      const isHoldingInteract = Boolean(
        !world.ended &&
          !modalOpen &&
          (keys.KeyE || keys.Enter || mouse[1] || touch.interact || (pad.connected && pad.b))
      );
      if (!world.ended && !modalOpen) {
        const isPainting = paintPulseTimer > 0;
        updateLidarSimulation(
          world,
          px,
          pz,
          dt,
          isHoldingInteract,
          isPainting,
          actuallySprinting,
          callbacks
        );
      }
      if (latestInteractProgress > 0.01) {
        frameMode = "bloom";
      }

      const moveDist = Math.hypot(px - prevPx, pz - prevPz);
      const moveSpeed = dt > 0 ? moveDist / dt : 0;
      const yawVel = yaw - prevYaw;
      const pitchVel = pitch - prevPitch;
      prevYaw = yaw;
      prevPitch = pitch;

      updateExplorerViewmodel(viewmodel, {
        moveSpeed,
        yawVel,
        pitchVel,
        mode: frameMode,
        aspect: width / Math.max(1, height),
        bloomProgress: latestInteractProgress,
        flicker: world.flashlightFlicker,
        time: ts / 1000,
        dt,
      });

      // First-person horror camera flinch & subtle head-bob
      const bobOffset = moveSpeed > 0.2 ? Math.sin(ts * 0.011) * Math.min(0.045, moveSpeed * 0.008) : 0;
      const flinchKick = world.cameraFlinch > 0 ? Math.sin(ts * 0.075) * world.cameraFlinch * 0.08 : 0;
      camera.position.y = 1.62 + bobOffset + flinchKick * 0.4;
      camera.rotation.z = flinchKick;

      if (!world.ended && (world.suitHealth < 55 || world.nearestMonsterDist < 4.5)) {
        const healthUrgency = Math.max(0, (55 - world.suitHealth) / 55);
        const proxUrgency = Math.max(0, (4.5 - world.nearestMonsterDist) / 4.5);
        audio.playHeartbeat(Math.max(healthUrgency, proxUrgency));
      }

      camera.updateMatrixWorld(true);
      viewmodel.muzzleAnchor.getWorldPosition(muzzleWorldPos);

      if (paintTapped) {
        emitLidarScan(world, camera, 180, 0.075, 0.18, muzzleWorldPos);
        damageAliensInBeam(world, camera, 0.45, callbacks);
      }

      if (frameMode !== lastUiMode) {
        lastUiMode = frameMode;
        setPaintMode(frameMode);
      }

      uiFrameCount++;
      if (uiFrameCount % 6 === 0) {
        setMapData({
          walls: world.mapWalls,
          playerX: px,
          playerZ: pz,
          playerYaw: yaw,
          doorX: world.mainDoor.x,
          doorZ: world.mainDoor.z,
          doorLocked: world.mainDoor.locked,
          lockerX: world.locker.x,
          lockerZ: world.locker.z,
          lockerOpened: world.locker.opened,
          aliens: world.aliens
            .filter((a) => a.alive)
            .map((a) => ({ x: a.x, z: a.z, alerted: a.alerted })),
        });
      }

      animateLidarWorld(world, dt);
      renderer.render(scene, camera);
    }

    camera.position.set(px, 1.6, pz);
    camera.rotation.set(pitch, yaw, 0);
    animId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animId);
      if (sayTimeout) clearTimeout(sayTimeout);
      if (typeof document !== "undefined" && document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
      domEl.removeEventListener("touchstart", handleTouchStart);
      domEl.removeEventListener("touchmove", handleTouchMove);
      domEl.removeEventListener("touchend", handleTouchEnd);
      domEl.removeEventListener("touchcancel", handleTouchEnd);
      document.removeEventListener("pointerlockchange", handlePointerLockChange);
      document.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("resize", handleResize);

      viewmodel.dispose();
      world.dispose();
      renderer.dispose();
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  const handleTouchControl = useCallback((control: GameTouchControlKey, pressed: boolean) => {
    touchControlsRef.current[control] = pressed;
  }, []);

  const handleRestart = useCallback(() => {
    audioRef.current?.playButton();
    if (onRestart) {
      onRestart();
    } else {
      window.location.reload();
    }
  }, [onRestart]);

  const handleCanvasClick = () => {
    if (gameOver) {
      handleRestart();
      return;
    }
    if (containerRef.current && canvasRef.current) {
      canvasRef.current.requestPointerLock?.();
    }
  };

  const activeBlur = cureApplied ? 0 : blurPx;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full select-none overflow-hidden font-mono flex flex-col justify-between bg-[#050606] text-[#e9ecea]"
    >
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="absolute inset-0 w-full h-full cursor-crosshair z-0 transition-[filter] duration-300 touch-none"
        style={{ filter: `blur(${activeBlur}px) contrast(1.05)` }}
      />

      <HelmetVisorOverlay
        mode={paintMode}
        isLocked={isLocked}
        isMapOpen={isMapOpen}
        interactProgress={interactProgress}
        suitFilter={suitFilter}
        remainingSec={remainingSec}
        energy={energy}
        isHiddenInDark={isHiddenInDark}
        alertedAliens={alertedAliens}
        cureApplied={cureApplied}
      />

      <GameHUD
        suitFilter={suitFilter}
        remainingSec={remainingSec}
        energy={energy}
        isLocked={isLocked}
        isMapOpen={isMapOpen}
        onToggleMap={() => {
          audioRef.current?.playButton();
          setIsMapOpen((prev) => !prev);
        }}
        gameOver={gameOver}
        systemMessage={systemMessage}
        promptText={promptText}
        doorLocked={doorLocked}
        cureApplied={cureApplied}
        mapData={mapData}
        onTouchControl={handleTouchControl}
      />

      <DoorLockedModal
        isOpen={doorModalOpen && !gameOver}
        onContinue={() => {
          audioRef.current?.playButton();
          doorModalOpenRef.current = false;
          setDoorModalOpen(false);
          canvasRef.current?.requestPointerLock?.();
        }}
      />

      <LockerOpenedModal
        isOpen={lockerModalOpen && !gameOver}
        onContinue={() => {
          audioRef.current?.playButton();
          lockerModalOpenRef.current = false;
          setLockerModalOpen(false);
          canvasRef.current?.requestPointerLock?.();
        }}
      />

      <GameModal
        gameOver={gameOver}
        loseReason={loseReason}
        onReturnToHub={safeReturnToHub}
        onRestart={handleRestart}
      />
    </div>
  );
}
