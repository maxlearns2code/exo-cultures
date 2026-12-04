"use client";

import React, { useEffect, useRef } from "react";
import { ControlHints, ControlHintItem } from "@/components/molecules/ControlHints";
import { useGamepadConnected } from "@/hooks/useGamepadConnected";
import { readNormalizedGamepad } from "@/utils/gamepad";

interface SignalLegendProps {
  onFullscreen?: () => void;
}

const GAMEPAD_HINTS: ControlHintItem[] = [
  { keys: "Stick", label: "move" },
  { keys: "A", label: "jump" },
  { keys: "Hold X / RT", label: "scan" },
  { keys: "Y", label: "pulse" },
  { keys: "B", label: "use / hide" },
  { keys: "LB / RB", label: "respawn" },
  { keys: "Select + Start", label: "exit" },
];

const KEYBOARD_HINTS: ControlHintItem[] = [
  { keys: "A/D", label: "move" },
  { keys: "W/Space", label: "jump" },
  { keys: "Hold F or mouse", label: "scan" },
  { keys: "Q", label: "pulse" },
  { keys: "E", label: "use / hide" },
  { keys: "R", label: "respawn" },
  { keys: "Esc", label: "exit" },
];

export function SignalLegend({ onFullscreen }: SignalLegendProps) {
  const hasGamepad = useGamepadConnected();
  const onFullscreenRef = useRef(onFullscreen);
  onFullscreenRef.current = onFullscreen;

  useEffect(() => {
    let rafId = 0;
    let prevL2 = false;
    const pollFullscreen = () => {
      const pad = readNormalizedGamepad();
      if (pad.connected) {
        if (pad.l2 && !prevL2) {
          onFullscreenRef.current?.();
        }
        prevL2 = pad.l2;
      } else {
        prevL2 = false;
      }
      rafId = requestAnimationFrame(pollFullscreen);
    };
    rafId = requestAnimationFrame(pollFullscreen);

    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="w-full px-3 pt-2 pb-1 text-[10px] sm:text-[11px] leading-relaxed text-[#5f6664] font-mono uppercase tracking-[0.06em] flex flex-wrap gap-x-4 gap-y-1 justify-center items-center select-none">
      <ControlHints items={hasGamepad ? GAMEPAD_HINTS : KEYBOARD_HINTS} />
      {onFullscreen && (
        <button
          type="button"
          onClick={onFullscreen}
          className="font-mono text-[#b9bfbc] border border-[#5f6664] px-2.5 py-0.5 cursor-pointer hover:border-[#e9ecea] hover:text-[#e9ecea] transition-colors"
        >
          {hasGamepad ? "LT Fullscreen" : "Fullscreen"}
        </button>
      )}
    </div>
  );
}
