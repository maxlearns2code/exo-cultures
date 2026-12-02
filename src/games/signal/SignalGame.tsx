"use client";

import React, { useEffect, useRef, useCallback } from "react";
import type { GameEntryProps } from "../types";
import { SignalLegend } from "./components/SignalLegend";
import { SignalAudio } from "./lib/audio";
import { VH, VW } from "./lib/constants";
import { createSignalInputController } from "./lib/input";
import { renderSignalFrame } from "./lib/renderer";
import { buildScenery, loadSignalAssets } from "./lib/scenery";
import { createSignalEngine } from "./lib/simulation";

export function SignalGame({ onReturnToHub }: GameEntryProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onReturnToHubRef = useRef(onReturnToHub);
  onReturnToHubRef.current = onReturnToHub;

  const handleFullscreen = useCallback(() => {
    const target = containerRef.current ?? document.documentElement;
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      } else {
        void target.requestFullscreen().catch(() => {});
      }
    } catch {
      // Ignore fullscreen errors
    }
    canvasRef.current?.focus();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const cv = canvasRef.current;
    if (!container || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const sfx = new SignalAudio();
    const scenery = buildScenery(ctx);
    const assets = loadSignalAssets();
    const engine = createSignalEngine(sfx, scenery, assets);
    const input = createSignalInputController(
      cv,
      () => sfx.init(),
      () => onReturnToHubRef.current()
    );

    let KS = 1;
    const fit = () => {
      const aw = Math.max(160, container.clientWidth - 16);
      const ah = Math.max(90, container.clientHeight - 44);
      const s = Math.min(aw / VW, ah / VH);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(VW * s);
      const h = Math.round(VH * s);
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      KS = cv.width / VW;
    };

    const ro = new ResizeObserver(fit);
    ro.observe(container);
    fit();
    cv.focus();

    let time = 0;
    let last = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;

      const IN = input.poll(time);
      engine.update(dt, time, IN, input.getMouse(), input.getLastInput());
      renderSignalFrame(engine.getRenderContext(ctx, cv, KS, time));
      input.clearPressed();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      input.dispose();
      engine.dispose();
      sfx.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="flex-1 w-full h-full bg-black text-[#b9bfbc] flex flex-col items-center justify-center p-2 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        aria-label="Signal game screen"
        className="block cursor-crosshair shadow-[0_0_0_1px_#151818] focus:outline-none"
      />
      <SignalLegend onFullscreen={handleFullscreen} />
    </div>
  );
}
