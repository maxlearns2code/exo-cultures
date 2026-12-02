import React, { useEffect, useState } from "react";
import type { CaveMapData } from "@/components/organisms/Game";
import { formatTimer } from "@/utils/format";
import { bindHoldButton } from "@/utils/touch";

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
    ? "text-[#4ade80]"
    : isCritical
    ? "text-[#fb7185] animate-pulse"
    : isWarn
    ? "text-[#fbbf24]"
    : "text-[#86efac]";

  return (
    <>
      {/* TOP CENTER: CAVE MAP TOGGLE + COMPACT TELEMETRY */}
      <div className="absolute top-1.5 left-1/2 -translate-x-1/2 z-[60] select-none">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMap();
          }}
          className={`px-3 py-0.5 text-[9px] font-bold border backdrop-blur-sm transition-colors cursor-pointer flex items-center gap-2 ${
            isMapOpen
              ? "bg-[#4ade80] text-[#021206] border-[#86efac] shadow-[0_0_12px_rgba(74,222,128,0.45)]"
              : "bg-[#021207]/85 hover:bg-[#052e16] text-[#86efac] border-[#22c55e]/60"
          }`}
          title="Toggle Cave Map [M]"
        >
          <span>{isMapOpen ? "[✕ CLOSE MAP]" : "[M] CAVE MAP"}</span>
          {!isMapOpen && (
            <span className="hidden sm:inline text-[8px] opacity-90">
              • <span className={timerColor}>{cureApplied ? "CURED" : formatTimer(remainingSec)}</span> •{" "}
              <span className="text-[#38bdf8]">ENG {energy}%</span>
            </span>
          )}
        </button>
      </div>

      {/* CAVE MAP OVERLAY (found in the cave — toggle with [M]) */}
      {isMapOpen && mapData && !gameOver && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-12 left-1/2 -translate-x-1/2 z-50 w-[290px] sm:w-[330px] p-3 bg-[#021207]/92 border-2 border-[#4ade80]/80 shadow-[0_0_24px_rgba(74,222,128,0.3)] backdrop-blur-sm select-none"
        >
          <div className="flex items-center justify-between mb-2 border-b border-[#22c55e]/40 pb-1">
            <span className="text-[10px] font-bold arcade-text phosphor-text-glow">
              CAVE SURVEY MAP
            </span>
            <span className="text-[8px] text-[#86efac]/80">
              {doorLocked ? "DOOR LOCKED" : "OBJECTIVE: NE DOOR"}
            </span>
          </div>

          <svg
            viewBox="-13 -13 26 26"
            className="w-full h-56 bg-[#010803] border border-[#22c55e]/40"
          >
            {/* Cave Walls */}
            {mapData.walls.map((w, idx) => (
              <rect
                key={idx}
                x={w.minX}
                y={w.minZ}
                width={Math.max(0.2, w.maxX - w.minX)}
                height={Math.max(0.2, w.maxZ - w.minZ)}
                fill="#14532d"
                stroke="#22c55e"
                strokeWidth="0.08"
              />
            ))}

            {/* Main Door Marker */}
            <rect
              x={mapData.doorX - 0.9}
              y={mapData.doorZ - 0.35}
              width={1.8}
              height={0.7}
              fill={mapData.doorLocked ? "#22c55e" : "#f43f5e"}
            />

            {/* Locker Marker */}
            <rect
              x={mapData.lockerX - 0.45}
              y={mapData.lockerZ - 0.45}
              width={0.9}
              height={0.9}
              fill={mapData.lockerOpened ? "#4ade80" : "#38bdf8"}
            />

            {/* Patrolling Infected Aliens */}
            {mapData.aliens.map((a, idx) => (
              <circle
                key={idx}
                cx={a.x}
                cy={a.z}
                r={a.alerted ? 0.55 : 0.42}
                fill={a.alerted ? "#fb7185" : "#a855f7"}
              />
            ))}

            {/* Father (Player) Position + Facing Arrow */}
            <g
              transform={`translate(${mapData.playerX}, ${mapData.playerZ}) rotate(${
                (-mapData.playerYaw * 180) / Math.PI
              })`}
            >
              <polygon points="0,-0.85 0.52,0.55 0,0.28 -0.52,0.55" fill="#facc15" />
            </g>
          </svg>

          <div className="mt-2 grid grid-cols-2 gap-1 text-[8px] text-[#bbf7d0]/85">
            <span className="flex items-center gap-1">
              <span className="inline-block w-2 h-2 bg-[#facc15]" /> YOU
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2 h-2 bg-[#f43f5e]" /> MAIN DOOR
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2 h-2 bg-[#38bdf8]" /> CURE LOCKER
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2 h-2 rounded-full bg-[#a855f7]" /> INFECTED ALIEN
            </span>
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
        <div className="absolute top-20 left-0 right-0 z-20 pointer-events-none flex justify-center px-4 text-center">
          <div
            key={systemMessage}
            className="animate-slow-text text-xs font-bold tracking-wider text-[#86efac] phosphor-text-glow drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
          >
            {systemMessage}
          </div>
        </div>
      )}

      {/* INTERACT PROMPT (MAIN DOOR / LOCKER) */}
      {promptText && !gameOver && (
        <div className="absolute bottom-28 left-0 right-0 z-20 pointer-events-none flex justify-center px-4">
          <div className="px-4 py-2 rounded text-xs font-bold animate-bounce shadow-lg border-2 bg-[#031d0c]/95 border-[#4ade80] text-[#86efac]">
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
              className="w-11 h-11 rounded-lg border-2 border-[#4ade80]/75 bg-[#021509]/80 active:bg-[#4ade80] active:text-[#021206] text-[#86efac] font-bold text-base flex items-center justify-center touch-none"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              aria-label="Strafe Left"
              {...bindTouch("strafeLeft")}
              className="w-11 h-11 rounded-lg border-2 border-[#4ade80]/75 bg-[#021509]/80 active:bg-[#4ade80] active:text-[#021206] text-[#86efac] font-bold text-base flex items-center justify-center touch-none"
            >
              ◀
            </button>
            <button
              type="button"
              aria-label="Move Backward"
              {...bindTouch("backward")}
              className="w-11 h-11 rounded-lg border-2 border-[#4ade80]/75 bg-[#021509]/80 active:bg-[#4ade80] active:text-[#021206] text-[#86efac] font-bold text-base flex items-center justify-center touch-none"
            >
              ▼
            </button>
            <button
              type="button"
              aria-label="Strafe Right"
              {...bindTouch("strafeRight")}
              className="w-11 h-11 rounded-lg border-2 border-[#4ade80]/75 bg-[#021509]/80 active:bg-[#4ade80] active:text-[#021206] text-[#86efac] font-bold text-base flex items-center justify-center touch-none"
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
                className="px-3.5 py-2.5 rounded-lg border-2 border-[#86efac] bg-[#15803d]/90 active:bg-[#4ade80] active:text-[#021206] text-[#ecfdf5] font-bold text-[10px] tracking-wider uppercase touch-none animate-pulse"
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

      {/* MOBILE / LOW-RES TELEMETRY FOOTER */}
      <div className="sm:hidden absolute bottom-2 left-2 right-2 z-20 pointer-events-none flex justify-between text-[9px] font-bold bg-[#021207]/85 border border-[#22c55e]/50 px-2.5 py-1 rounded">
        <span className={timerColor}>TIME: {cureApplied ? "CURED" : formatTimer(remainingSec)}</span>
        <span className="text-[#38bdf8]">ENERGY: {energy}%</span>
      </div>
    </>
  );
}
