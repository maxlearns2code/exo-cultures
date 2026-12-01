import React from "react";
import { ArcadeButton } from "@/components/atoms/Button";
import { LoseReason } from "@/lib/lidar3d/types";

export interface GameModalProps {
  gameOver: "win" | "lose" | null;
  loseReason?: LoseReason;
  onReturnToHub: () => void;
  onRestart: () => void;
}

export function GameModal({
  gameOver,
  loseReason = "virus",
  onReturnToHub,
  onRestart,
}: GameModalProps) {
  if (!gameOver) return null;

  return (
    <div className="absolute inset-0 z-50 backdrop-blur-md flex flex-col items-center justify-center p-4 md:p-6 text-center select-none font-mono bg-[#010803]/92">
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg p-6 text-center overflow-hidden phosphor-crt-screen border-2 border-[#4ade80] shadow-[0_0_32px_rgba(74,222,128,0.3)]"
      >
        <div className="absolute inset-0 phosphor-crt-scanlines pointer-events-none opacity-45" />

        <div className="relative z-10">
          {gameOver === "win" ? (
            <>
              <div className="inline-block px-4 py-1.5 font-bold text-xs tracking-widest uppercase mb-3 border-2 bg-[#4ade80] text-[#021206] border-[#86efac]">
                [VIRUS TRAPPED • CURE APPLIED]
              </div>
              <h2 className="text-base md:text-lg font-bold mb-2 uppercase tracking-wider leading-relaxed arcade-text phosphor-text-glow">
                VISION CLEARED — MISSION COMPLETE
              </h2>
              <p className="text-xs leading-relaxed mb-4 text-[#bbf7d0]/90">
                You sealed the heavy main door, trapping the virus deep inside the mountain cave. Inside the locker next to the door, you took the cure—and found a letter tucked beside it:
              </p>

              <div className="text-left p-3.5 mb-5 rounded border border-[#4ade80]/60 bg-[#021409]/90 text-[11px] leading-relaxed text-[#dcfce7]">
                <p className="font-bold text-[#86efac] mb-1">
                  &ldquo;Dear Dad,
                </p>
                <p className="mb-1.5">
                  We drew two stars on the window so you can see our house from space. Be brave in the dark, lock the bad bug away, and come home soon. We saved you the biggest pancakes.
                </p>
                <p className="text-right font-bold text-[#86efac]">
                  — Love, your twin sons&rdquo;
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="inline-block px-4 py-1.5 font-bold text-xs tracking-widest uppercase mb-4 border-2 bg-[#4c0519] text-[#fda4af] border-[#fb7185]">
                [MISSION FAILED]
              </div>
              <h2 className="text-lg md:text-xl font-bold mb-3 uppercase tracking-wider leading-relaxed arcade-text text-[#fda4af]">
                {loseReason === "alien" ? "OVERRUN IN THE DARK" : "THE VIRUS TOOK HOLD"}
              </h2>
              <p className="text-xs leading-relaxed mb-6 text-[#bbf7d0]/90">
                The 5-minute window ran out before you could lock the main door and reach the cure in the locker. Try hiding in the dark when infected aliens patrol nearby.
              </p>
            </>
          )}

          <div className="flex flex-col sm:flex-row gap-3 w-full mt-2">
            <ArcadeButton
              variant="phosphor-secondary"
              size="md"
              onClick={onReturnToHub}
              className="flex-1 py-2.5 arcade-text text-[10px]"
            >
              <span>X CLOSE</span>
            </ArcadeButton>
            <ArcadeButton
              variant="phosphor-primary"
              size="md"
              onClick={onRestart}
              className="flex-1 py-2.5 arcade-text text-[10px]"
            >
              <span className="inline-flex items-center justify-center gap-2">
                <span>PLAY AGAIN</span>
                <svg
                  viewBox="0 0 9 10"
                  className="w-[9px] h-[10px] shrink-0 -translate-y-[1px]"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <polygon points="0,0 9,5 0,10" />
                </svg>
              </span>
            </ArcadeButton>
          </div>
        </div>
      </div>
    </div>
  );
}
