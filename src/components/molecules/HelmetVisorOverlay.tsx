import React from "react";
import { PaintMode } from "@/lib/lidar3d/viewmodel";

export interface HelmetVisorOverlayProps {
  mode: PaintMode;
  isLocked: boolean;
  isMenuOpen: boolean;
  bloomProgress: number;
  suitFilter: number;
}

export function HelmetVisorOverlay({
  mode,
  isLocked,
  isMenuOpen,
  bloomProgress,
  suitFilter,
}: HelmetVisorOverlayProps) {
  const toxicity = Math.max(0, Math.min(1, (100 - suitFilter) / 100));
  const hazardAlpha = 0.06 + toxicity * 0.28;
  const modeLabel =
    mode === "focus"
      ? "FOCUSED BEAM"
      : mode === "wide"
      ? "WIDE LIGHT PAINT"
      : mode === "bloom"
      ? `RESONATING ${Math.round(bloomProgress * 100)}%`
      : "STANDBY";

  const modeColor =
    mode === "focus"
      ? "text-[#fbbf24] border-[#f59e0b]/60"
      : mode === "bloom"
      ? "text-[#f472b6] border-[#f472b6]/60"
      : mode === "wide"
      ? "text-[#38bdf8] border-[#38bdf8]/60"
      : "text-[#4ade80]/80 border-[#22c55e]/40";

  return (
    <div className="absolute inset-0 pointer-events-none z-[5] select-none overflow-hidden">
      {/* Curved Amber-Tinted Helmet Visor Edge Vignette (keeps center clear) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 78% 72% at 50% 48%, transparent 58%, rgba(245, 158, 11, 0.045) 78%, rgba(12, 18, 22, 0.55) 94%, rgba(4, 7, 10, 0.88) 100%)",
        }}
      />

      {/* Toxic Cave Spore Haze & Contamination Vignette */}
      <div
        className={`absolute inset-0 ${suitFilter <= 25 ? "animate-pulse" : ""}`}
        style={{
          background: `radial-gradient(ellipse 68% 62% at 50% 50%, rgba(163, 230, 53, ${0.03 + toxicity * 0.04}) 0%, rgba(132, 204, 22, ${0.04 + toxicity * 0.05}) 45%, rgba(190, 18, 60, ${hazardAlpha}) 88%, rgba(88, 12, 36, ${hazardAlpha * 1.45}) 100%)`,
        }}
      />

      {/* Pixel-Art Explorer Helmet Frame Asset (inspired by 2D explorer's orange-visored helmet) */}
      <img
        src="/assets/lidar3d/helmet-interior.png"
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
        style={{ imageRendering: "pixelated" }}
      />

      {/* Inside-Visor Corner AR Micro-Telemetry */}
      <div
        className={`hidden sm:flex absolute left-[22%] flex-col gap-1 text-[8px] font-mono tracking-widest text-[#fbbf24]/75 transition-all ${
          isMenuOpen ? "top-16" : "top-12"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-block w-1.5 h-1.5 rounded-full animate-pulse ${
              suitFilter <= 20 ? "bg-[#f43f5e]" : suitFilter <= 45 ? "bg-[#f59e0b]" : "bg-[#4ade80]"
            }`}
          />
          <span className={suitFilter <= 20 ? "text-[#fb7185]" : ""}>
            {suitFilter <= 25 ? `SPORE HAZARD // FILTER ${suitFilter}%` : `HELMET FILTER: ${suitFilter}%`}
          </span>
        </div>
        <span className="text-[#4ade80]/60">VISOR: PHOTONIC AR-04</span>
      </div>

      <div
        className={`hidden sm:flex absolute right-[22%] flex-col items-end gap-1 text-[8px] font-mono tracking-widest transition-all ${
          isMenuOpen ? "top-16" : "top-12"
        }`}
      >
        <div className={`px-2 py-0.5 rounded border bg-[#020c06]/65 ${modeColor}`}>
          BRUSH: {modeLabel}
        </div>
        {!isLocked && (
          <span className="text-[#fbbf24]/80">CLICK VIEWPORT TO ENGAGE HELMET AIM</span>
        )}
      </div>

      {/* Subtle Bottom-Right Tool Action Legend near the Hand Tool */}
      <div
        className={`hidden md:flex absolute right-[22%] flex-col items-end gap-0.5 text-[8px] font-mono tracking-wider text-[#86efac]/65 transition-all ${
          isMenuOpen ? "bottom-14" : "bottom-12"
        }`}
      >
        <span>[LMB / SPACE] PAINT WIDE LIGHT</span>
        <span>[RMB / Q] FOCUSED BURN BEAM</span>
      </div>
    </div>
  );
}
