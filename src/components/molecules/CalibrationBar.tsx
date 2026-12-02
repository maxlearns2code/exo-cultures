import React from "react";

interface CalibrationBarProps {
  hasGamepad?: boolean;
  theme?: "phosphor" | "monochrome";
}

export function CalibrationBar({
  hasGamepad = false,
  theme = "phosphor",
}: CalibrationBarProps) {
  if (!hasGamepad) {
    return null;
  }

  const badgeClass =
    theme === "monochrome"
      ? "bg-[#050606]/90 border-[#e9ecea]/60 text-[#e9ecea]"
      : "bg-[#021509]/85 border-[#22c55e]/60 text-[#4ade80]";

  return (
    <div className="fixed md:absolute top-2 right-2 z-[300] flex items-center gap-1.5 font-mono select-none">
      {/* Gamepad status indicator */}
      <div className={`hidden sm:flex items-center gap-1 px-2 py-0.5 text-[9px] border font-bold uppercase ${badgeClass}`}>
        <span>STICK ACTIVE</span>
      </div>
    </div>
  );
}
