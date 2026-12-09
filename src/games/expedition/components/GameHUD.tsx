import React, { useEffect, useState } from "react";
import type { CaveMapData } from "./Lidar3DGame";
import { ControlHints, ControlHintItem } from "@/components/molecules/ControlHints";
import { useGamepadConnected } from "@/hooks/useGamepadConnected";
import { formatTimer } from "@/utils/format";
import lidar3dContent from "../data/lidar3dContent.json";
import { bindHoldButton } from "@/utils/touch";

const GAMEPAD_HINTS: ControlHintItem[] = [
  { keys: "Stick", label: "move / turn" },
  { keys: "A", label: "paint scan" },
  { keys: "B", label: "use / lock" },
  { keys: "B + Stick", label: "look up/down" },
  { keys: "Select + Start", label: "exit" },
];

const KEYBOARD_HINTS: ControlHintItem[] = [
  { keys: "WASD / ←↑↓→", label: "move" },
  { keys: "Click / Space", label: "paint scan" },
  { keys: "E", label: "use / lock" },
  { keys: "Shift", label: "sprint" },
  { keys: "Esc", label: "exit" },
];

export type GameTouchControlKey =
  | "forward"
  | "backward"
  | "strafeLeft"
  | "strafeRight"
  | "paint"
  | "sprint"
  | "interact";

export interface GameHUDProps {
  suitFilter: number;
  remainingSec: number;
  energy: number;
  isLocked: boolean;
  isMapOpen: boolean;
  onToggleMap: () => void;
  gameOver: "win" | "lose" | null;
  systemMessage?: string;
  promptText?: string | null;
  doorLocked: boolean;
  cureApplied: boolean;
  mapData: CaveMapData | null;
  onTouchControl?: (control: GameTouchControlKey, pressed: boolean) => void;
}

export function GameHUD({
  suitFilter,
  remainingSec,
  energy,
  isLocked,
  isMapOpen,
  onToggleMap,
  gameOver,
  systemMessage,
  promptText,
  doorLocked,
  cureApplied,
  mapData,
  onTouchControl,
}: GameHUDProps) {
  const [hasTouch, setHasTouch] = useState(false);
  const hasGamepad = useGamepadConnected();

  useEffect(() => {
    const touchSupported =
      typeof window !== "undefined" &&
      ("ontouchstart" in window || navigator.maxTouchPoints > 0);
    setHasTouch(touchSupported);
  }, []);

  const bindTouch = (control: GameTouchControlKey) =>
    bindHoldButton((pressed) => onTouchControl?.(control, pressed));
  const isCritical = !cureApplied && suitFilter <= 20;
  const isWarn = !cureApplied && suitFilter <= 40 && suitFilter > 20;
  const timerColor = cureApplied
    ? "text-[#e9ecea]"
    : isCritical
    ? "text-[#fb7185] animate-pulse"
    : isWarn
    ? "text-[#fbbf24]"
    : "text-[#e9ecea]";

  return (
    <>
      {/* ALWAYS-ON CORNER CAVE MINIMAP (floating cleanly inside the explorer's visor vision) */}
      {mapData && !gameOver && (
        <div className="hidden sm:block absolute bottom-14 left-[7%] z-30 w-28 h-28 md:w-32 md:h-32 pointer-events-none select-none opacity-90">
          <div className="relative w-full h-full">
            <img
              src="/assets/expedition/lidar3d/cave-map.png"
              alt="Cave Map"
              draggable={false}
              className="w-full h-full object-cover"
            />
            <svg viewBox="-12 -12 24 24" className="absolute inset-0 w-full h-full pointer-events-none">
              {/* Main Door Marker */}
              <rect
                x={mapData.doorX - 0.9}
                y={mapData.doorZ - 0.45}
                width={1.8}
                height={0.9}
                fill={mapData.doorLocked ? "#22c55e" : "#f43f5e"}
              />
              {/* Locker Marker */}
              <rect
                x={mapData.lockerX - 0.55}
                y={mapData.lockerZ - 0.55}
                width={1.1}
                height={1.1}
                fill={mapData.lockerOpened ? "#4ade80" : "#38bdf8"}
              />
              {/* Cave Exit Marker (appears once locker is opened) */}
              {mapData.lockerOpened && (
                <g>
                  <circle cx={-10} cy={9.5} r={1.35} fill="none" stroke="#4ade80" strokeWidth={0.35} />
                  <rect x={-10.7} y={8.8} width={1.4} height={1.4} fill="#4ade80" />
                </g>
              )}
              {/* Patrolling / Hunting Horrors (pulse with interference ring when alerted) */}
              {mapData.aliens.map((a, idx) => (
                <g key={idx}>
                  {a.alerted && (
                    <circle
                      cx={a.x}
                      cy={a.z}
                      r={1.35}
                      fill="none"
                      stroke="#fb7185"
                      strokeWidth={0.25}
                      strokeDasharray="0.4 0.3"
                    />
                  )}
                  <circle
                    cx={a.x}
                    cy={a.z}
                    r={a.alerted ? 0.72 : 0.52}
                    fill={a.alerted ? "#fb7185" : "#ef4444"}
                  />
                </g>
              ))}
              {/* Explorer Position + Facing Arrow */}
              <g
                transform={`translate(${mapData.playerX}, ${mapData.playerZ}) rotate(${
                  (-mapData.playerYaw * 180) / Math.PI
                })`}
              >
                <polygon points="0,-1.05 0.65,0.68 0,0.34 -0.65,0.68" fill="#facc15" />
              </g>
            </svg>
          </div>
        </div>
      )}

      {/* CROSSHAIR RETICLE IN CENTER OF SCREEN */}
      {isLocked && !gameOver && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
          <div className="relative w-6 h-6 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-[#f8fafc] shadow-[0_0_8px_#ffffff]" />
            <div className="absolute w-6 h-[1px] bg-[#f8fafc]/45" />
            <div className="absolute h-6 w-[1px] bg-[#f8fafc]/45" />
          </div>
        </div>
      )}

      {/* SYSTEM ANNOUNCEMENT BANNER */}
      {systemMessage && (
        <div className="absolute top-24 left-0 right-0 z-40 pointer-events-none flex justify-center px-4 text-center">
          <div
            key={systemMessage}
            className="px-4 py-2.5 rounded-none bg-[#050606]/95 border-2 border-[#e9ecea]/80 arcade-text text-[9px] md:text-[10px] leading-relaxed font-bold tracking-wider text-[#e9ecea] shadow-[0_0_24px_rgba(0,0,0,0.95)]"
          >
            {systemMessage}
          </div>
        </div>
      )}

      {/* INTERACT PROMPT (MAIN DOOR / LOCKER) */}
      {promptText && !gameOver && (
        <div className="absolute inset-0 z-20 pointer-events-none flex items-center justify-center px-4 text-center">
          <div className="px-4 py-2.5 rounded-none arcade-text text-[9px] md:text-[10px] leading-relaxed font-bold animate-bounce shadow-[0_0_24px_rgba(0,0,0,0.95)] border-2 bg-[#050606]/95 border-[#e9ecea] text-[#e9ecea]">
            {promptText}
          </div>
        </div>
      )}

      {/* MOBILE / TOUCH CONTROLS OVERLAY */}
      {onTouchControl && !gameOver && (
        <div
          className={`${
            hasTouch ? "flex" : "flex md:hidden"
          } absolute bottom-10 left-3 right-3 z-30 items-end justify-between pointer-events-none select-none touch-none`}
        >
          {/* Left Thumb: Move D-Pad */}
          <div className="grid grid-cols-3 gap-1.5 pointer-events-auto touch-none">
            <div />
            <button
              type="button"
              aria-label="Move Forward"
              {...bindTouch("forward")}
              className="w-11 h-11 rounded-lg border-2 border-[#e9ecea]/65 bg-[#050606]/80 active:bg-[#e9ecea] active:text-[#050606] text-[#e9ecea] font-bold text-base flex items-center justify-center touch-none"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              aria-label="Strafe Left"
              {...bindTouch("strafeLeft")}
              className="w-11 h-11 rounded-lg border-2 border-[#e9ecea]/65 bg-[#050606]/80 active:bg-[#e9ecea] active:text-[#050606] text-[#e9ecea] font-bold text-base flex items-center justify-center touch-none"
            >
              ◀
            </button>
            <button
              type="button"
              aria-label="Move Backward"
              {...bindTouch("backward")}
              className="w-11 h-11 rounded-lg border-2 border-[#e9ecea]/65 bg-[#050606]/80 active:bg-[#e9ecea] active:text-[#050606] text-[#e9ecea] font-bold text-base flex items-center justify-center touch-none"
            >
              ▼
            </button>
            <button
              type="button"
              aria-label="Strafe Right"
              {...bindTouch("strafeRight")}
              className="w-11 h-11 rounded-lg border-2 border-[#e9ecea]/65 bg-[#050606]/80 active:bg-[#e9ecea] active:text-[#050606] text-[#e9ecea] font-bold text-base flex items-center justify-center touch-none"
            >
              ▶
            </button>
          </div>

          {/* Right Thumb: Paint Light / Sprint / Interact */}
          <div className="flex flex-col items-end gap-2 pointer-events-auto touch-none">
            {promptText && (
              <button
                type="button"
                aria-label="Interact"
                {...bindTouch("interact")}
                className="px-3.5 py-2.5 rounded-lg border-2 border-[#e9ecea] bg-[#27272a]/95 active:bg-[#e9ecea] active:text-[#050606] text-[#e9ecea] font-bold text-[10px] tracking-wider uppercase touch-none animate-pulse"
              >
                USE / LOCK
              </button>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Sprint"
                {...bindTouch("sprint")}
                className="w-12 h-12 rounded-lg border-2 border-[#38bdf8]/75 bg-[#021509]/80 active:bg-[#38bdf8] active:text-[#021206] text-[#bae6fd] font-bold text-[10px] tracking-wider uppercase flex items-center justify-center touch-none"
              >
                RUN
              </button>
              <button
                type="button"
                aria-label="Paint Light"
                {...bindTouch("paint")}
                className="w-16 h-12 rounded-lg border-2 border-[#f8fafc]/80 bg-[#021509]/85 active:bg-[#f8fafc] active:text-[#021206] text-[#f8fafc] font-bold text-[10px] tracking-wider uppercase flex items-center justify-center shadow-[0_0_12px_rgba(255,255,255,0.25)] touch-none"
              >
                LIGHT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DESKTOP BOTTOM CONTROL BAR */}
      <div className="hidden sm:flex absolute bottom-0 left-0 right-0 z-20 p-2.5 backdrop-blur-sm flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[10px] sm:text-[11px] uppercase tracking-[0.06em] bg-[#050606]/85 border-t border-[#e9ecea]/30 text-[#5f6664] pointer-events-none select-none">
        <ControlHints items={hasGamepad ? GAMEPAD_HINTS : KEYBOARD_HINTS} />
      </div>

      {/* MOBILE / LOW-RES TELEMETRY FOOTER */}
      <div className="sm:hidden absolute bottom-2 left-2 right-2 z-20 pointer-events-none flex justify-between arcade-text text-[8px] font-bold bg-[#050606]/85 border border-[#e9ecea]/45 px-2.5 py-1.5 rounded-none">
        <span className={timerColor}>
          {lidar3dContent.hud.mobileTimePrefix} {cureApplied ? lidar3dContent.hud.mobileCured : formatTimer(remainingSec)}
        </span>
        <span className="text-[#38bdf8]">
          {lidar3dContent.hud.mobileEnergyPrefix} {energy}%
        </span>
      </div>
    </>
  );
}
