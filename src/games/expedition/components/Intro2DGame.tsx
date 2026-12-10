"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { ArcadeButton, PlayArrowIcon } from "@/components/atoms/Button";
import { GameModal } from "./GameModal";
import { Intro2DHUD } from "./Intro2DHUD";
import { useArcadeInput, ArcadeInputs } from "@/hooks/useArcadeInput";
import { useGamepadConnected } from "@/hooks/useGamepadConnected";
import { useMenuNavigation } from "@/hooks/useMenuNavigation";
import { VIRTUAL_HEIGHT } from "../lib/intro2d/constants";
import { loadIntro2DAssets, renderIntro2D } from "../lib/intro2d/renderer";
import { createInitialIntro2DState, stepIntro2D } from "../lib/intro2d/simulation";
import { ExpeditionAudio } from "../lib/audio";
import { MAX_CAVE_SURVIVAL_SEC } from "../lib/lidar3d/level";
import intro2dContent from "../data/intro2dContent.json";

interface Intro2DGameProps {
  mode?: "intro" | "return";
  initialRemainingSec?: number;
  onEnterBuilding: () => void;
  onReturnToHub: () => void;
  onRestart?: () => void;
}

export function Intro2DGame({
  mode = "intro",
  initialRemainingSec,
  onEnterBuilding,
  onReturnToHub,
  onRestart,
}: Intro2DGameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arcadeInputsRef = useRef<ArcadeInputs | null>(null);
  const touchControlsRef = useRef<{ moveLeft: boolean; moveRight: boolean }>({
    moveLeft: false,
    moveRight: false,
  });
  const enteredRef = useRef<boolean>(false);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerBuildingEntryRef = useRef<() => void>(() => {});
  const audioRef = useRef<ExpeditionAudio | null>(null);

  const [distanceMeters, setDistanceMeters] = useState<number>(115);
  const [signalStrength, setSignalStrength] = useState<number>(8);
  const [statusBanner, setStatusBanner] = useState<string>("");
  const [statusLines, setStatusLines] = useState<string[]>([]);
  const [abandonedPlanet, setAbandonedPlanet] = useState<boolean>(false);
  const [virusExpired, setVirusExpired] = useState<boolean>(false);
  const [returnRemainingSec, setReturnRemainingSec] = useState<number | undefined>(
    mode === "return" ? initialRemainingSec ?? MAX_CAVE_SURVIVAL_SEC : undefined
  );
  const [transitioning, setTransitioning] = useState<boolean>(false);
  const [nearBoard, setNearBoard] = useState<boolean>(false);
  const [boardOpen, setBoardOpen] = useState<boolean>(false);

  const safeReturnToHub = useCallback(() => {
    onReturnToHub();
  }, [onReturnToHub]);

  const triggerBuildingEntry = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    setTransitioning(true);
    setStatusBanner(intro2dContent.transition.banner);
    audioRef.current?.playDoor();
    transitionTimerRef.current = setTimeout(() => {
      onEnterBuilding();
    }, 950);
  }, [onEnterBuilding]);

  triggerBuildingEntryRef.current = triggerBuildingEntry;

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const handleRestart = useCallback(() => {
    if (onRestart) onRestart();
    else window.location.reload();
  }, [onRestart]);

  const { selectedIndex: departSelectedIndex, setSelectedIndex: setDepartSelectedIndex } =
    useMenuNavigation({
      enabled: abandonedPlanet,
      count: 2,
      initialIndex: 1,
      silent: true,
      onSelect: (idx) => {
        if (idx === 0) safeReturnToHub();
        else handleRestart();
      },
    });

  const handleArcadeInput = useCallback((inputs: ArcadeInputs) => {
    arcadeInputsRef.current = inputs;
  }, []);

  useArcadeInput(handleArcadeInput, safeReturnToHub);
  const hasGamepad = useGamepadConnected();
  const hasGamepadRef = useRef<boolean>(hasGamepad);
  hasGamepadRef.current = hasGamepad;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const assets = loadIntro2DAssets();
    const state = createInitialIntro2DState(mode);
    const keys: Record<string, boolean> = {};
    const audio = new ExpeditionAudio();
    audioRef.current = audio;
    audio.init();
    audio.setLoop("outsideAmbiance", 0.42);
    audio.setLoop("shorterSong", 0.22);
    audio.playSpaceship();

    const onKeyDown = (e: KeyboardEvent) => {
      audio.init();
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    let viewW = 960;
    let viewH = VIRTUAL_HEIGHT;
    const resize = () => {
      const cw = container.clientWidth || 960;
      const ch = container.clientHeight || 540;
      const rawW = Math.round(VIRTUAL_HEIGHT * (cw / Math.max(1, ch)));
      viewW = Math.max(700, rawW);
      viewH = Math.max(VIRTUAL_HEIGHT, Math.round(viewW * (ch / Math.max(1, cw))));
      canvas.width = viewW;
      canvas.height = viewH;
    };
    resize();
    window.addEventListener("resize", resize);

    let lastTime = performance.now();
    let animId = 0;
    let uiTick = 0;
    let returnSec = mode === "return" ? initialRemainingSec ?? MAX_CAVE_SURVIVAL_SEC : MAX_CAVE_SURVIVAL_SEC;
    let expired = false;
    let prevInteract = false;
    let isBoardOpen = false;

    const frame = (now: number) => {
      animId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (mode === "return" && !state.shipDeparting && !expired) {
        returnSec = Math.max(0, returnSec - dt);
        if (returnSec <= 0) {
          expired = true;
          setVirusExpired(true);
          audio.playScream();
        }
      }

      const arc = arcadeInputsRef.current;
      const touch = touchControlsRef.current;
      const interactHeld = Boolean(keys.KeyE || keys.Space || keys.Enter || arc?.action1 || arc?.action2);
      const interactJustPressed = interactHeld && !prevInteract;
      prevInteract = interactHeld;

      const telemetry = stepIntro2D(
        state,
        assets,
        {
          moveLeft: Boolean(keys.KeyA || keys.ArrowLeft || arc?.left || touch.moveLeft),
          moveRight: Boolean(keys.KeyD || keys.ArrowRight || arc?.right || touch.moveRight),
          sprint: Boolean(keys.ShiftLeft || keys.ShiftRight || arc?.action3),
          interact: interactHeld,
        },
        dt,
        viewW,
        enteredRef.current,
        {
          onFootstep: () => audio.playFootstep(),
          onEnterDoor: () => triggerBuildingEntryRef.current(),
          onTouchdown: () => audio.playOutsideAlien(),
          onBoardShip: () => {
            audio.playSpaceship();
          },
          onShipDeparted: () => {
            setAbandonedPlanet(true);
          },
        },
        mode === "return"
      );

      if (!telemetry.nearBoard) {
        if (isBoardOpen) {
          isBoardOpen = false;
          setBoardOpen(false);
        }
      } else if (interactJustPressed && !enteredRef.current) {
        isBoardOpen = !isBoardOpen;
        setBoardOpen(isBoardOpen);
      }

      uiTick++;
      if (uiTick % 5 === 0) {
        setDistanceMeters(telemetry.distanceMeters);
        setSignalStrength(telemetry.signalStrength);
        setNearBoard(telemetry.nearBoard);
        if (mode === "return") {
          setReturnRemainingSec(Math.ceil(returnSec));
        }
        if (telemetry.statusBanner) {
          setStatusBanner(telemetry.statusBanner);
        }
        if (telemetry.statusLines) {
          setStatusLines((prev) =>
            prev.length === telemetry.statusLines!.length &&
            prev.every((v, i) => v === telemetry.statusLines![i])
              ? prev
              : telemetry.statusLines!
          );
        }
      }

      const boardPrompt =
        telemetry.nearBoard && !isBoardOpen && !enteredRef.current
          ? hasGamepadRef.current
            ? "PRESS [A / B] TO READ"
            : "PRESS [E / SPACE] TO READ"
          : undefined;
      renderIntro2D(ctx, state, assets, viewW, enteredRef.current, viewH, boardPrompt);
    };

    animId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", resize);
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  const updateScreenTouch = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    let left = false;
    let right = false;
    const midX = rect.left + rect.width * 0.5;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].clientX < midX) left = true;
      else right = true;
    }
    touchControlsRef.current.moveLeft = left;
    touchControlsRef.current.moveRight = right;
  }, []);

  return (
    <div
      ref={containerRef}
      onTouchStart={updateScreenTouch}
      onTouchMove={updateScreenTouch}
      onTouchEnd={updateScreenTouch}
      onTouchCancel={() => {
        touchControlsRef.current.moveLeft = false;
        touchControlsRef.current.moveRight = false;
      }}
      className="relative w-full h-full select-none overflow-hidden font-mono flex flex-col justify-between bg-[#080a0d] text-[#e9ecea] touch-none"
    >
      <canvas
        ref={canvasRef}
        aria-label="Expedition surface exploration game"
        className="absolute inset-0 w-full h-full z-0"
        style={{ imageRendering: "pixelated" }}
      />

      <Intro2DHUD
        distanceMeters={distanceMeters}
        signalStrength={signalStrength}
        statusBanner={statusBanner}
        statusLines={statusLines}
        nearBoard={nearBoard}
        boardOpen={boardOpen}
        returnRemainingSec={returnRemainingSec}
        transitioning={transitioning}
      />

      {virusExpired && mode === "return" && (
        <GameModal gameOver="lose" loseReason="virus" onRestart={handleRestart} onReturnToHub={safeReturnToHub} />
      )}

      {abandonedPlanet && mode === "return" && !virusExpired && (
        <GameModal gameOver="win" onRestart={handleRestart} onReturnToHub={safeReturnToHub} />
      )}

      {abandonedPlanet && mode === "intro" && (
        <div className="absolute inset-0 z-50 backdrop-blur-md flex flex-col items-center justify-center p-4 md:p-6 text-center select-none font-mono bg-black/92">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="abandon-modal-title"
            className="relative w-full max-w-md p-6 text-center overflow-hidden bg-[#050606] border-2 border-[#e9ecea]/80 shadow-[0_0_32px_rgba(233,236,234,0.18)]"
          >
            <div className="relative z-10">
              <h2
                id="abandon-modal-title"
                className="text-sm md:text-base font-bold mb-6 uppercase tracking-wider leading-loose arcade-text text-[#e9ecea] flex flex-col gap-1"
              >
                {intro2dContent.abandonModal.lines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </h2>
              <div className="flex flex-col sm:flex-row gap-3 w-full mt-4">
                <ArcadeButton
                  variant="mono-secondary"
                  size="md"
                  onClick={safeReturnToHub}
                  onMouseEnter={() => setDepartSelectedIndex(0)}
                  className={`flex-1 py-2.5 arcade-text text-[10px] ${
                    departSelectedIndex === 0
                      ? "ring-2 ring-[#b9bfbc] ring-offset-2 ring-offset-[#050606]"
                      : ""
                  }`}
                >
                  <span>{intro2dContent.abandonModal.close}</span>
                </ArcadeButton>
                <ArcadeButton
                  variant="mono-primary"
                  size="md"
                  onClick={handleRestart}
                  onMouseEnter={() => setDepartSelectedIndex(1)}
                  className={`flex-1 py-2.5 arcade-text text-[10px] ${
                    departSelectedIndex === 1
                      ? "ring-2 ring-[#e9ecea] ring-offset-2 ring-offset-[#050606]"
                      : ""
                  }`}
                >
                  <span className="inline-flex items-center justify-center gap-2">
                    <span>{intro2dContent.abandonModal.playAgain}</span>
                    <PlayArrowIcon />
                  </span>
                </ArcadeButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
