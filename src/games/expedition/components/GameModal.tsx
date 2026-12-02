import React from "react";
import { ArcadeButton, PlayArrowIcon } from "@/components/atoms/Button";
import { useMenuNavigation } from "@/hooks/useMenuNavigation";
import { LoseReason } from "../lib/lidar3d/types";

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
  const { selectedIndex, setSelectedIndex } = useMenuNavigation({
    enabled: Boolean(gameOver),
    count: 2,
    initialIndex: 1,
    onSelect: (idx) => {
      if (idx === 0) onReturnToHub();
      else onRestart();
    },
  });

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
            <h2 className="text-sm md:text-base font-bold mb-6 uppercase tracking-wider leading-loose arcade-text text-[#fda4af] flex flex-col gap-1">
              {loseReason === "alien" ? (
                <>
                  <span>KILLED.</span>
                  <span>MAYBE DON&apos;T HUG THE INFECTED ALIENS.</span>
                </>
              ) : (
                <>
                  <span>TOO SLOW.</span>
                  <span>NOW YOU&apos;RE PART OF THE CAVE.</span>
                </>
              )}
            </h2>
          )}

          <div className="flex flex-col sm:flex-row gap-3 w-full mt-2">
            <ArcadeButton
              variant="phosphor-secondary"
              size="md"
              onClick={onReturnToHub}
              onMouseEnter={() => setSelectedIndex(0)}
              className={`flex-1 py-2.5 arcade-text text-[10px] ${
                selectedIndex === 0 ? "ring-2 ring-[#86efac] ring-offset-2 ring-offset-[#021206]" : ""
              }`}
            >
              <span>X CLOSE</span>
            </ArcadeButton>
            <ArcadeButton
              variant="phosphor-primary"
              size="md"
              onClick={onRestart}
              onMouseEnter={() => setSelectedIndex(1)}
              className={`flex-1 py-2.5 arcade-text text-[10px] ${
                selectedIndex === 1 ? "ring-2 ring-[#bbf7d0] ring-offset-2 ring-offset-[#021206]" : ""
              }`}
            >
              <span className="inline-flex items-center justify-center gap-2">
                <span>PLAY AGAIN</span>
                <PlayArrowIcon />
              </span>
            </ArcadeButton>
          </div>
        </div>
      </div>
    </div>
  );
}
