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
    <div className="crt-viewport bg-black">
      {/* Full-Screen Responsive CRT Display Box */}
      <div
        className={`crt-aspect-box relative bg-black text-[#e9ecea] transition-colors duration-200 ${
          activeFXType === "glitch" ? "fx-cryo-glitch" : ""
        }`}
      >
        {!isMono && <CRTEffects activeFXType={activeFXType} />}

        {/* Main Content inside Safe-Zone */}
        <div className="crt-safe-zone bg-transparent text-[#e9ecea]">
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

      {/* Full-Screen Broken Glass Shatter Overlay */}
      {activeFXType === "flash" && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[400] pointer-events-none select-none bg-center bg-cover fx-broken-glass-flash"
          style={{
            backgroundImage: "url('/assets/broken-glass.jpg')",
            filter: "contrast(4.5) brightness(1.15)",
          }}
        />
      )}
    </div>
  );
}
