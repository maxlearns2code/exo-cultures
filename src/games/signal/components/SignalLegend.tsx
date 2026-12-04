"use client";

import React from "react";
import { ControlHints, ControlHintItem } from "@/components/molecules/ControlHints";
import { useGamepadConnected } from "@/hooks/useGamepadConnected";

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

export function SignalLegend() {
  const hasGamepad = useGamepadConnected();

  return (
    <div className="w-full px-3 pt-2 pb-1 text-[10px] sm:text-[11px] leading-relaxed text-[#5f6664] font-mono uppercase tracking-[0.06em] flex flex-wrap gap-x-4 gap-y-1 justify-center items-center select-none">
      <ControlHints items={hasGamepad ? GAMEPAD_HINTS : KEYBOARD_HINTS} />
    </div>
  );
}
