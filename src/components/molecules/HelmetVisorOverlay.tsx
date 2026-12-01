import React from "react";
import { PaintMode } from "@/lib/lidar3d/viewmodel";

export interface HelmetVisorOverlayProps {
  mode: PaintMode;
  isLocked: boolean;
  isMapOpen: boolean;
  interactProgress: number;
  suitFilter: number;
  remainingSec: number;
  energy: number;
  isHiddenInDark: boolean;
  alertedAliens: number;
  cureApplied: boolean;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function HelmetVisorOverlay({
  mode,
  isLocked,
  isMapOpen,
  interactProgress,
  suitFilter,
  remainingSec,
  energy,
  isHiddenInDark,
  alertedAliens,
  cureApplied,
}: HelmetVisorOverlayProps) {
  const toxicity = cureApplied ? 0 : Math.max(0, Math.min(1, (100 - suitFilter) / 100));
  const hazardAlpha = cureApplied ? 0.02 : 0.05 + toxicity * 0.28;
  const modeLabel =
    mode === "focus"
      ? "FOCUSED WHITE PAINT"
      : mode === "wide"
      ? "SPRAYING WHITE DOTS"
      : mode === "bloom"
      ? `INTERACTING ${Math.round(interactProgress * 100)}%`
      : "LIGHT GUN: STANDBY";

  const modeColor =
    mode === "focus" || mode === "wide"
      ? "text-[#f8fafc] border-[#e2e8f0]/70"
      : mode === "bloom"
      ? "text-[#4ade80] border-[#4ade80]/70"
      : "text-[#86efac]/80 border-[#22c55e]/40";

  const stealthLabel =
    alertedAliens > 0
      ? `ALIEN ALERT (${alertedAliens})`
      : isHiddenInDark
      ? "HIDDEN IN DARK"
      : "EXPOSED (LIGHT/RUN)";

  const stealthColor =
    alertedAliens > 0
      ? "text-[#fb7185] border-[#f43f5e]/70 animate-pulse"
      : isHiddenInDark
      ? "text-[#4ade80] border-[#22c55e]/50"
      : "text-[#fbbf24] border-[#f59e0b]/60";

  return (
    <div className="absolute inset-0 pointer-events-none z-[5] select-none overflow-hidden">
      {/* Curved Amber-Tinted Helmet Visor Edge Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 78% 72% at 50% 48%, transparent 58%, rgba(245, 158, 11, 0.045) 78%, rgba(12, 18, 22, 0.55) 94%, rgba(4, 7, 10, 0.88) 100%)",
        }}
      />

      {/* Toxic Cave Virus Haze Vignette (clears when cureApplied is true) */}
      <div
        className={`absolute inset-0 ${!cureApplied && suitFilter <= 25 ? "animate-pulse" : ""}`}
        style={{
          background: `radial-gradient(ellipse 68% 62% at 50% 50%, rgba(163, 230, 53, ${0.02 + toxicity * 0.04}) 0%, rgba(132, 204, 22, ${0.03 + toxicity * 0.05}) 45%, rgba(190, 18, 60, ${hazardAlpha}) 88%, rgba(88, 12, 36, ${hazardAlpha * 1.45}) 100%)`,
        }}
      />

      {/* Pixel-Art Explorer Helmet Frame Asset */}
      <img
        src="/assets/lidar3d/helmet-interior.png"
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
        style={{ imageRendering: "pixelated" }}
      />

      {/* Inside-Visor Left Screen: Remaining Time & Running Energy */}
      <div
        className={`hidden sm:flex absolute left-[21%] flex-col gap-1.5 text-[9px] font-mono tracking-widest bg-[#020c06]/75 border border-[#22c55e]/45 px-2.5 py-1.5 rounded transition-all ${
          isMapOpen ? "top-14" : "top-11"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#86efac]/80">TIME LEFT:</span>
          <span
            className={`font-bold ${
              cureApplied
                ? "text-[#4ade80]"
                : remainingSec <= 60
                ? "text-[#fb7185] animate-pulse"
                : remainingSec <= 120
                ? "text-[#fbbf24]"
                : "text-[#86efac]"
            }`}
          >
            {cureApplied ? "CURED" : formatTimer(remainingSec)}
          </span>
        </div>

        <div className="flex flex-col gap-0.5 w-36">
          <div className="flex items-center justify-between text-[8px]">
            <span className="text-[#38bdf8]">ENERGY:</span>
            <span className="text-[#bae6fd]">{energy}%</span>
          </div>
          <div className="w-full h-1.5 rounded bg-[#010a04] border border-[#38bdf8]/40 overflow-hidden">
            <div
              className="h-full transition-all duration-150 bg-gradient-to-r from-[#0284c7] to-[#38bdf8]"
              style={{ width: `${energy}%` }}
            />
          </div>
        </div>
      </div>

      {/* Inside-Visor Right Screen: Light Gun & Stealth Status */}
      <div
        className={`hidden sm:flex absolute right-[21%] flex-col items-end gap-1 text-[8px] font-mono tracking-widest transition-all ${
          isMapOpen ? "top-14" : "top-11"
        }`}
      >
        <div className={`px-2 py-0.5 rounded border bg-[#020c06]/75 ${modeColor}`}>
          {modeLabel}
        </div>
        <div className={`px-2 py-0.5 rounded border bg-[#020c06]/75 ${stealthColor}`}>
          {stealthLabel}
        </div>
        {!isLocked && (
          <span className="text-[#fbbf24]/85">CLICK VIEWPORT TO AIM HELMET</span>
        )}
      </div>

      {/* Subtle Bottom-Right Tool Action Legend */}
      <div
        className={`hidden md:flex absolute right-[21%] flex-col items-end gap-0.5 text-[8px] font-mono tracking-wider text-[#86efac]/70 transition-all ${
          isMapOpen ? "bottom-14" : "bottom-11"
        }`}
      >
        <span>[LMB / SPACE] SPRAY WHITE DOTS</span>
        <span>[SHIFT] SPRINT • [M] CAVE MAP</span>
        <span>[E] LOCK DOOR / OPEN LOCKER</span>
      </div>
    </div>
  );
}
