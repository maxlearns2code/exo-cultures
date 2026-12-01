"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { ArcadeButton } from "@/components/atoms/Button";
import { Intro2DHUD, TouchControlKey } from "@/components/molecules";
import { useArcadeInput, ArcadeInputs } from "@/hooks/useArcadeInput";
import { VIRTUAL_HEIGHT } from "@/lib/intro2d/constants";
import { loadIntro2DAssets, renderIntro2D } from "@/lib/intro2d/renderer";
import { createInitialIntro2DState, stepIntro2D } from "@/lib/intro2d/simulation";
import { ArcadeAudio } from "@/utils/audio";

interface Intro2DGameProps {
  onEnterBuilding: () => void;
  onReturnToHub: () => void;
  onRestart?: () => void;
}

export function Intro2DGame({ onEnterBuilding, onReturnToHub, onRestart }: Intro2DGameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arcadeInputsRef = useRef<ArcadeInputs | null>(null);
  const touchControlsRef = useRef<Record<TouchControlKey, boolean>>({
    moveLeft: false,
    moveRight: false,
    jump: false,
    interact: false,
  });
  const enteredRef = useRef<boolean>(false);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [distanceMeters, setDistanceMeters] = useState<number>(115);
  const [signalStrength, setSignalStrength] = useState<number>(8);
  const [statusBanner, setStatusBanner] = useState<string>("");
  const [statusLines, setStatusLines] = useState<string[]>([]);
  const [nearDoorway, setNearDoorway] = useState<boolean>(false);
  const [nearShip, setNearShip] = useState<boolean>(false);
  const [shipDeparting, setShipDeparting] = useState<boolean>(false);
  const [abandonedPlanet, setAbandonedPlanet] = useState<boolean>(false);
  const [transitioning, setTransitioning] = useState<boolean>(false);

  const safeReturnToHub = useCallback(() => {
    ArcadeAudio.playCancel();
    onReturnToHub();
  }, [onReturnToHub]);

  const triggerBuildingEntry = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    setTransitioning(true);
    setStatusBanner("ENTERING MOUNTAIN CAVE // SEALING SPACE HELMET...");
    ArcadeAudio.playPhosphorFlash();
    ArcadeAudio.playPowerup();
    transitionTimerRef.current = setTimeout(() => {
      onEnterBuilding();
    }, 950);
  }, [onEnterBuilding]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const handleArcadeInput = useCallback(
    (inputs: ArcadeInputs) => {
      arcadeInputsRef.current = inputs;
      if (inputs.action2 || inputs.select) {
        safeReturnToHub();
      }
    },
    [safeReturnToHub]
  );

  useArcadeInput(handleArcadeInput, safeReturnToHub);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const assets = loadIntro2DAssets();
    const state = createInitialIntro2DState();
    const keys: Record<string, boolean> = {};
    ArcadeAudio.playLandingDescent();

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    let viewW = 960;
    const resize = () => {
      const cw = container.clientWidth || 960;
      const ch = container.clientHeight || 540;
      viewW = Math.round(VIRTUAL_HEIGHT * (cw / Math.max(1, ch)));
      canvas.width = viewW;
      canvas.height = VIRTUAL_HEIGHT;
    };
    resize();
    window.addEventListener("resize", resize);

    let lastTime = performance.now();
    let animId = 0;
    let uiTick = 0;

    const frame = (now: number) => {
      animId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const arc = arcadeInputsRef.current;
      const touch = touchControlsRef.current;
      const telemetry = stepIntro2D(
        state,
        assets,
        {
          moveLeft: Boolean(keys.KeyA || keys.ArrowLeft || arc?.left || touch.moveLeft),
          moveRight: Boolean(keys.KeyD || keys.ArrowRight || arc?.right || touch.moveRight),
          jump: Boolean(keys.Space || keys.KeyW || keys.ArrowUp || arc?.action1 || touch.jump),
          sprint: Boolean(keys.ShiftLeft || keys.ShiftRight || arc?.action3),
          interact: Boolean(keys.KeyE || keys.Enter || arc?.action1 || touch.interact),
        },
        dt,
        viewW,
        enteredRef.current,
        {
          onFootstep: () => ArcadeAudio.playFootstep(),
          onFlowerChime: (idx) => ArcadeAudio.playFlowerChime(idx),
          onEnterDoor: triggerBuildingEntry,
          onTouchdown: () => ArcadeAudio.playLandingTouchdown(),
          onBoardShip: () => {
            setShipDeparting(true);
            ArcadeAudio.playLandingDescent();
          },
          onShipDeparted: () => {
            setAbandonedPlanet(true);
          },
        }
      );

      uiTick++;
      if (uiTick % 5 === 0) {
        setDistanceMeters(telemetry.distanceMeters);
        setSignalStrength(telemetry.signalStrength);
        setNearDoorway(telemetry.nearDoorway);
        setNearShip(telemetry.nearShip);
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

      renderIntro2D(ctx, state, assets, viewW, enteredRef.current);
    };

    animId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", resize);
    };
  }, [triggerBuildingEntry]);

  const handleTouchControl = useCallback((control: TouchControlKey, pressed: boolean) => {
    touchControlsRef.current[control] = pressed;
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full select-none overflow-hidden font-mono flex flex-col justify-between bg-[#080a0d] text-[#4ade80] touch-none"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0"
        style={{ imageRendering: "pixelated" }}
      />

      <Intro2DHUD
        distanceMeters={distanceMeters}
        signalStrength={signalStrength}
        statusBanner={statusBanner}
        statusLines={statusLines}
        nearDoorway={nearDoorway}
        nearShip={nearShip}
        shipDeparting={shipDeparting}
        transitioning={transitioning}
        onSkipTo3D={triggerBuildingEntry}
        onTouchControl={handleTouchControl}
      />

      {abandonedPlanet && (
        <div className="absolute inset-0 z-50 backdrop-blur-md flex flex-col items-center justify-center p-4 md:p-6 text-center select-none font-mono bg-[#010803]/92">
          <div className="relative w-full max-w-md p-6 text-center overflow-hidden phosphor-crt-screen border-2 border-[#4ade80] shadow-[0_0_32px_rgba(74,222,128,0.3)]">
            <div className="absolute inset-0 phosphor-crt-scanlines pointer-events-none opacity-45" />
            <div className="relative z-10">
              <h2 className="text-sm md:text-base font-bold mb-6 uppercase tracking-wider leading-loose arcade-text phosphor-text-glow flex flex-col gap-1">
                <span>YOU SURVIVED.</span>
                <span>THE PLANET DIDN&apos;T.</span>
                <span>ENJOY THE PANCAKES.</span>
              </h2>
              <div className="flex flex-col sm:flex-row gap-3 w-full mt-4">
                <ArcadeButton
                  variant="phosphor-secondary"
                  size="md"
                  onClick={safeReturnToHub}
                  className="flex-1 py-2.5 arcade-text text-[10px]"
                >
                  <span>X CLOSE</span>
                </ArcadeButton>
                <ArcadeButton
                  variant="phosphor-primary"
                  size="md"
                  onClick={() => {
                    ArcadeAudio.playSelect();
                    if (onRestart) onRestart();
                    else window.location.reload();
                  }}
                  className="flex-1 py-2.5 arcade-text text-[10px]"
                >
                  <span className="inline-flex items-center justify-center gap-2">
                    <span>PLAY AGAIN</span>
                    <svg
                      viewBox="0 0 9 10"
                      className="w-[9px] h-[10px] shrink-0 -translate-y-[1px]"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <polygon points="0,0 9,5 0,10" />
                    </svg>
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
