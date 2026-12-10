"use client";

import React from "react";
import { ControlHints, ControlHintItem } from "@/components/molecules/ControlHints";
import { useGamepadConnected } from "@/hooks/useGamepadConnected";
import { formatTimer } from "@/utils/format";
import { MAX_CAVE_SURVIVAL_SEC } from "../lib/lidar3d/level";
import intro2dContent from "../data/intro2dContent.json";

const GAMEPAD_HINTS: ControlHintItem[] = [
  { keys: "Stick", label: "run" },
  { keys: "A / B", label: "read" },
  { keys: "X / RB", label: "sprint" },
  { keys: "Select + Start", label: "exit" },
];

const KEYBOARD_HINTS: ControlHintItem[] = [
  { keys: "A/D / ←→", label: "run" },
  { keys: "E / Space", label: "read" },
  { keys: "Shift", label: "sprint" },
  { keys: "Esc", label: "exit" },
];

export interface Intro2DHUDProps {
  distanceMeters: number;
  signalStrength: number;
  statusBanner: string;
  statusLines?: string[];
  nearBoard?: boolean;
  boardOpen?: boolean;
  returnRemainingSec?: number;
  transitioning: boolean;
}

export function Intro2DHUD({
  distanceMeters,
  signalStrength,
  statusBanner,
  statusLines = [],
  nearBoard = false,
  boardOpen = false,
  returnRemainingSec,
  transitioning,
}: Intro2DHUDProps) {
  const hasGamepad = useGamepadConnected();

  return (
    <>
      {/* TOP HUD: Surface Telemetry & Beacon Distance */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 pt-8 sm:pt-2.5 p-2.5 md:p-3 backdrop-blur-sm bg-[#050606]/85 border-b-2 border-[#e9ecea]/35">
        <div className="flex items-center gap-2.5 sm:pl-24">
          <div>
            <h1 className="text-[10px] md:text-xs font-bold tracking-wider uppercase arcade-text text-[#e9ecea]">
              {intro2dContent.hud.title}
            </h1>
            <p className="text-[9px] tracking-widest hidden sm:block mt-0.5 text-[#b9bfbc]/75">
              {intro2dContent.hud.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:pr-44">
          {returnRemainingSec !== undefined ? (
            <div className="flex flex-col items-end gap-1.5 min-w-[150px] md:min-w-[210px]">
              <div className="flex items-center justify-between w-full arcade-text text-[8px] font-bold">
                <span className="text-[#b9bfbc]">{intro2dContent.hud.timeLabel}</span>
                <span className={returnRemainingSec <= 45 ? "text-[#fb7185] animate-pulse" : "text-[#e9ecea]"}>
                  {formatTimer(returnRemainingSec)}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-none border overflow-hidden border-[#e9ecea]/50 bg-[#050606]">
                <div
                  className={`h-full transition-all duration-150 bg-gradient-to-r from-[#991b1b] to-[#ef4444] ${
                    returnRemainingSec <= 45 ? "animate-pulse" : ""
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, (returnRemainingSec / MAX_CAVE_SURVIVAL_SEC) * 100))}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-end gap-1.5 min-w-[150px] md:min-w-[210px]">
              <div className="flex items-center justify-between w-full arcade-text text-[8px] font-bold">
                <span className="text-[#b9bfbc]">{intro2dContent.hud.distanceLabel}</span>
                <span className="text-[#e9ecea]">{distanceMeters}m</span>
              </div>
              <div className="w-full h-2.5 rounded-none border overflow-hidden border-[#e9ecea]/50 bg-[#050606]">
                <div
                  className="h-full transition-all duration-150 bg-gradient-to-r from-[#7c8280] via-[#b9bfbc] to-[#e9ecea] shadow-[0_0_10px_rgba(233,236,234,0.35)]"
                  style={{ width: `${signalStrength}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SYSTEM STATUS LINES (appear slowly line-by-line after landing, hidden when reading board) */}
      {!(nearBoard && boardOpen) && (statusLines.length > 0 || statusBanner) && (
        <div className="absolute top-24 sm:top-24 left-0 right-0 z-20 pointer-events-none flex flex-col items-center gap-1.5 px-4 text-center">
          {(statusLines.length > 0 ? statusLines : [statusBanner]).map((line) => (
            <div
              key={line}
              className="animate-slow-text arcade-text text-[9px] md:text-[11px] leading-relaxed tracking-wider text-[#e9ecea] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
            >
              {line}
            </div>
          ))}
        </div>
      )}

      {/* WARNING BOARD POPUP ABOVE ASTRONAUT */}
      {nearBoard && boardOpen && !transitioning && (
        <div className="absolute top-24 left-0 right-0 z-30 pointer-events-none flex justify-center px-4">
          <div className="max-w-md w-full p-3.5 bg-[#0a0c0c]/95 border-2 border-[#f59e0b]/85 shadow-[0_0_24px_rgba(245,158,11,0.2)] text-left">
            <p className="arcade-text text-[8px] text-[#f59e0b] mb-1.5 tracking-wider">
              {intro2dContent.warningBoard.title}
            </p>
            <p className="text-[11px] leading-relaxed text-[#e9ecea] whitespace-pre-line">
              {intro2dContent.warningBoard.body}
            </p>
            <p className="arcade-text text-[7px] text-[#f59e0b]/80 mt-2.5 tracking-wider">
              {hasGamepad ? "[A / B] CLOSE" : "[E / SPACE] CLOSE"}
            </p>
          </div>
        </div>
      )}

      {/* TRANSITION WASH INTO 3D GAME */}
      {transitioning && (
        <div className="absolute inset-0 z-40 bg-[#e9ecea]/15 backdrop-blur-[2px] flex items-center justify-center animate-pulse">
          <div className="px-6 py-4 bg-[#050606]/95 border-2 border-[#e9ecea] text-center shadow-[0_0_40px_rgba(233,236,234,0.3)]">
            <p className="arcade-text text-xs md:text-sm text-[#e9ecea]">
              {intro2dContent.transition.title}
            </p>
            <p className="text-[10px] text-[#b9bfbc] mt-2 tracking-widest">
              {intro2dContent.transition.subtitle}
            </p>
          </div>
        </div>
      )}

      {/* BOTTOM HUD */}
      <div className="relative z-20 p-2.5 backdrop-blur-sm flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[10px] sm:text-[11px] uppercase tracking-[0.06em] bg-[#050606]/85 border-t border-[#e9ecea]/30 text-[#5f6664]">
        <div className="hidden sm:flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <ControlHints items={hasGamepad ? GAMEPAD_HINTS : KEYBOARD_HINTS} />
        </div>
        <span className="sm:hidden font-bold text-[#b9bfbc]/90">
          TOUCH LEFT / RIGHT TO MOVE
        </span>
      </div>
    </>
  );
}
