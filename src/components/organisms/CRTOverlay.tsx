"use client";

import React from "react";
import { CalibrationBar } from "@/components/molecules/CalibrationBar";
import { ExitHoldProgress } from "@/components/molecules/ExitHoldProgress";
import { CRTEffects } from "@/components/atoms/CRTEffects";

interface CRTOverlayProps {
  exitHoldProgress?: number;
  hasGamepad?: boolean;
  activeFXType?: "flash" | "glitch" | null;
  onClose?: () => void;
  theme?: "phosphor" | "monochrome";
  children: React.ReactNode;
}

export function CRTOverlay({
  exitHoldProgress = 0,
  hasGamepad = false,
  activeFXType = null,
  onClose,
  theme = "phosphor",
  children,
}: CRTOverlayProps) {
  const isMono = theme === "monochrome";

  return (
    <div className={`crt-viewport transition-colors duration-200 ${isMono ? "bg-black" : "phosphor-crt-screen"}`}>
      {/* Subtle CRT Edge Vignette Overlay across full viewport */}
      {!isMono && <div className="absolute inset-0 phosphor-crt-scanlines pointer-events-none z-[150]" />}

      {/* Full-Screen Responsive CRT Display Box */}
      <div
        className={`crt-aspect-box relative transition-colors duration-200 ${
          isMono ? "bg-black text-[#e9ecea]" : "!bg-transparent text-[#4ade80]"
        } ${activeFXType === "flash" ? "fx-phosphor-flash" : ""} ${
          activeFXType === "glitch" ? "fx-cryo-glitch" : ""
        }`}
      >
        {!isMono && <CRTEffects activeFXType={activeFXType} />}

        {/* Main Content inside Safe-Zone */}
        <div className={`crt-safe-zone bg-transparent ${isMono ? "text-[#e9ecea]" : "text-[#4ade80]"}`}>
          {children}
        </div>

        {/* Universal Exit Progress Countdown Bar */}
        <ExitHoldProgress progress={exitHoldProgress} />

        {/* Top-Left: Close Button */}
        {onClose && (
          <div className="fixed md:absolute top-2 left-2 z-[300] flex items-center gap-1.5 font-mono select-none">
            <button
              onClick={onClose}
              className={`px-2 py-0.5 text-[9px] font-bold border transition-all cursor-pointer ${
                isMono
                  ? "bg-[#050606]/90 hover:bg-[#e9ecea] hover:text-[#050606] text-[#e9ecea] border-[#e9ecea]/60"
                  : "bg-[#021509]/85 hover:bg-[#4ade80] hover:text-[#021206] text-[#4ade80] border-[#22c55e]/60 shadow-[0_0_10px_rgba(34,197,94,0.2)]"
              }`}
              title="Close"
            >
              <span>✕ CLOSE</span>
            </button>
          </div>
        )}

        {/* Top-Right Quick Calibration: Gamepad indicator */}
        <CalibrationBar hasGamepad={hasGamepad} theme={theme} />
      </div>
    </div>
  );
}
