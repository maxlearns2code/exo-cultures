import React from "react";
import { PaintMode } from "../lib/lidar3d/viewmodel";
import { formatTimer } from "@/utils/format";
import lidar3dContent from "../data/lidar3dContent.json";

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
      ? lidar3dContent.visor.mode.focus
      : mode === "wide"
      ? lidar3dContent.visor.mode.wide
      : mode === "bloom"
      ? `${lidar3dContent.visor.mode.bloomPrefix} ${Math.round(interactProgress * 100)}%`
      : lidar3dContent.visor.mode.idle;

  const modeColor =
    mode === "focus" || mode === "wide"
      ? "text-[#f8fafc] border-[#e2e8f0]/70"
      : mode === "bloom"
      ? "text-[#e9ecea] border-[#e9ecea]/70"
      : "text-[#b9bfbc]/80 border-[#e9ecea]/35";

  const stealthLabel =
    alertedAliens > 0
      ? `${lidar3dContent.visor.stealth.alertPrefix} (${alertedAliens})`
      : isHiddenInDark
      ? lidar3dContent.visor.stealth.hidden
      : lidar3dContent.visor.stealth.exposed;

  const stealthColor =
    alertedAliens > 0
      ? "text-[#fb7185] border-[#f43f5e]/70 animate-pulse"
      : isHiddenInDark
      ? "text-[#e9ecea] border-[#e9ecea]/45"
      : "text-[#fbbf24] border-[#f59e0b]/60";

  return (
    <div className="absolute inset-0 pointer-events-none z-[5] select-none overflow-hidden">
      {/* Curved Amber-Tinted Helmet Visor Edge Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 88% 82% at 50% 48%, transparent 66%, rgba(245, 158, 11, 0.04) 84%, rgba(12, 18, 22, 0.45) 95%, rgba(4, 7, 10, 0.82) 100%)",
        }}
      />

      {/* Toxic Cave Virus Haze Vignette (clears when cureApplied is true) */}
      <div
        className={`absolute inset-0 ${!cureApplied && suitFilter <= 25 ? "animate-pulse" : ""}`}
        style={{
          background: `radial-gradient(ellipse 68% 62% at 50% 50%, rgba(163, 230, 53, ${0.02 + toxicity * 0.04}) 0%, rgba(132, 204, 22, ${0.03 + toxicity * 0.05}) 45%, rgba(190, 18, 60, ${hazardAlpha}) 88%, rgba(88, 12, 36, ${hazardAlpha * 1.45}) 100%)`,
        }}
      />

      {/* 2D Pixel-Art Photonic LiDAR Light Gun Sprite (transparent PNG, behind helmet frame) */}
      <img
        src="/assets/expedition/lidar3d/light-gun.png"
        alt=""
        draggable={false}
        className={`absolute bottom-[1%] right-[7%] w-[36%] max-w-[300px] aspect-square object-contain pointer-events-none select-none transition-transform duration-100 ${
          mode === "idle"
            ? "translate-y-0 scale-100 brightness-95"
            : mode === "focus"
              ? "-translate-x-1 -translate-y-1.5 scale-[1.03] brightness-110"
              : "-translate-x-0.5 -translate-y-1 scale-[1.02] brightness-105"
        }`}
        style={{ imageRendering: "pixelated" }}
      />

      {/* Pixel-Art Explorer Helmet Frame Asset (scaled slightly outward to expand visor view) */}
      <img
        src="/assets/expedition/lidar3d/helmet-interior.png"
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-fill scale-[1.16] origin-center pointer-events-none select-none"
        style={{ imageRendering: "pixelated" }}
      />

      {/* Inside-Visor Top-Left: Remaining Time Bar */}
      <div className="hidden sm:flex absolute top-9 left-[13%] w-40 arcade-text text-[7px] tracking-wider drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
        <div className="relative w-full h-4 rounded-none border border-[#e9ecea]/45 bg-[#010a04]/75 overflow-hidden flex items-center justify-center">
          <div
            className={`absolute inset-y-0 left-0 transition-all duration-150 ${
              cureApplied
                ? "bg-gradient-to-r from-[#15803d] to-[#4ade80]"
                : "bg-gradient-to-r from-[#991b1b] to-[#ef4444]"
            } ${!cureApplied && remainingSec <= 60 ? "animate-pulse" : ""}`}
            style={{ width: `${cureApplied ? 100 : Math.max(0, Math.min(100, suitFilter))}%` }}
          />
          <span className="relative z-10 font-bold text-[#f8fafc] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            {cureApplied ? lidar3dContent.visor.timeCured : `${lidar3dContent.visor.timePrefix} ${formatTimer(remainingSec)}`}
          </span>
        </div>
      </div>

      {/* Inside-Visor Top-Right: Running Energy */}
      <div className="hidden sm:flex absolute top-9 right-[13%] w-40 arcade-text text-[7px] tracking-wider drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
        <div className="relative w-full h-4 rounded-none border border-[#e9ecea]/45 bg-[#010a04]/75 overflow-hidden flex items-center justify-center">
          <div
            className="absolute inset-y-0 left-0 transition-all duration-150 bg-gradient-to-r from-[#0284c7] to-[#38bdf8]"
            style={{ width: `${energy}%` }}
          />
          <span className="relative z-10 font-bold text-[#f8fafc] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            {lidar3dContent.visor.energyPrefix} {energy}%
          </span>
        </div>
      </div>

    </div>
  );
}
