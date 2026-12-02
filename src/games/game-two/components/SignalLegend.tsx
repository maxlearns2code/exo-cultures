import React from "react";

interface SignalLegendProps {
  onFullscreen?: () => void;
}

export function SignalLegend({ onFullscreen }: SignalLegendProps) {
  return (
    <div className="w-full px-3 pt-2 pb-1 text-[10px] sm:text-[11px] leading-relaxed text-[#5f6664] font-mono uppercase tracking-[0.06em] flex flex-wrap gap-x-4 gap-y-1 justify-center items-center select-none">
      <span>
        <b className="text-[#b9bfbc] font-medium">A/D</b> move
      </span>
      <span>
        <b className="text-[#b9bfbc] font-medium">W/Space</b> jump
      </span>
      <span>
        <b className="text-[#b9bfbc] font-medium">Hold F</b> or{" "}
        <b className="text-[#b9bfbc] font-medium">mouse</b> scan
      </span>
      <span>
        <b className="text-[#b9bfbc] font-medium">Q</b> pulse
      </span>
      <span>
        <b className="text-[#b9bfbc] font-medium">E</b> use / hide
      </span>
      <span>
        <b className="text-[#b9bfbc] font-medium">R</b> respawn
      </span>
      {onFullscreen && (
        <button
          type="button"
          onClick={onFullscreen}
          className="font-mono text-[#b9bfbc] border border-[#5f6664] px-2.5 py-0.5 cursor-pointer hover:border-[#e9ecea] hover:text-[#e9ecea] transition-colors"
        >
          Fullscreen
        </button>
      )}
    </div>
  );
}
