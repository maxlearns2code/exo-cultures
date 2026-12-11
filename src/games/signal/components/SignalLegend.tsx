"use client";

import React from "react";
import { ControlHintItem } from "@/components/molecules/ControlHints";

const ARCADE_STICK_HINTS: ControlHintItem[] = [
  { keys: "Joystick", label: "move" },
  { keys: "A", label: "Jump" },
  { keys: "X", label: "scan" },
  { keys: "B", label: "Interact" },
  { keys: "Y", label: "Respawn" },
];

export function SignalLegend() {
  return (
    <div
      className="w-full px-3 pt-2 pb-1 text-[10px] sm:text-[11px] leading-relaxed tracking-[0.06em] flex flex-wrap gap-x-6 gap-y-1 justify-center items-center select-none"
      style={{ fontFamily: '"BytePolice", "Chakra Petch", sans-serif' }}
    >
      {ARCADE_STICK_HINTS.map((item) => (
        <span key={`${item.keys}-${item.label}`} className="text-[#f2d4ae]">
          <span className="text-[#cd8f2b]">{item.keys}</span>
          {" - "}
          {item.label}
        </span>
      ))}
    </div>
  );
}
