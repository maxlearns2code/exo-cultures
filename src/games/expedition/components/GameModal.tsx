import React from "react";
import { ArcadeButton, PlayArrowIcon } from "@/components/atoms/Button";
import { useMenuNavigation } from "@/hooks/useMenuNavigation";
import { LoseReason } from "../lib/lidar3d/types";

export interface DoorLockedModalProps {
  isOpen: boolean;
  onContinue: () => void;
}

export function DoorLockedModal({ isOpen, onContinue }: DoorLockedModalProps) {
  useMenuNavigation({
    enabled: isOpen,
    count: 1,
    initialIndex: 0,
    onSelect: () => onContinue(),
  });

  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-50 backdrop-blur-md flex flex-col items-center justify-center p-4 md:p-6 text-center select-none font-mono bg-black/88">
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg p-6 text-center overflow-hidden bg-[#050606] border-2 border-[#e9ecea]/80 shadow-[0_0_32px_rgba(233,236,234,0.18)]"
      >
        <div className="relative z-10">
          <h2 className="text-base md:text-lg font-bold mb-3 uppercase tracking-wider leading-relaxed arcade-text text-[#e9ecea]">
            MAIN DOOR LOCKED — VIRUS TRAPPED
          </h2>
          <p className="text-xs leading-relaxed mb-5 text-[#d4d8d6]/90">
            You sealed the heavy main door, trapping the virus deep inside the mountain cave. Now it&apos;s time to open the locker!
          </p>
          <ArcadeButton
            variant="mono-primary"
            size="md"
            onClick={onContinue}
            className="w-full sm:w-auto px-8 py-2.5 arcade-text text-[10px] ring-2 ring-[#e9ecea] ring-offset-2 ring-offset-[#050606]"
          >
            <span className="inline-flex items-center justify-center gap-2">
              <span>CONTINUE</span>
              <PlayArrowIcon />
            </span>
          </ArcadeButton>
        </div>
      </div>
    </div>
  );
}

export function LockerOpenedModal({ isOpen, onContinue }: DoorLockedModalProps) {
  useMenuNavigation({
    enabled: isOpen,
    count: 1,
    initialIndex: 0,
    onSelect: () => onContinue(),
  });

  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-50 backdrop-blur-md flex flex-col items-center justify-center p-4 md:p-6 text-center select-none font-mono bg-black/88">
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg p-6 text-center overflow-hidden bg-[#050606] border-2 border-[#e9ecea]/80 shadow-[0_0_32px_rgba(233,236,234,0.18)]"
      >
        <div className="relative z-10">
          <h2 className="text-base md:text-lg font-bold mb-3 uppercase tracking-wider leading-relaxed arcade-text text-[#e9ecea]">
            LOCKER OPENED: CURE RECOVERED
          </h2>
          <p className="text-xs leading-relaxed mb-3 text-[#d4d8d6]/90">
            Inside the locker, beside the cure, you find a folded letter and three pressed leaves from the humming forest, a clue left by your twin sons, Kai and Leo.
          </p>
          <div className="text-left p-3 mb-5 border border-[#e9ecea]/40 bg-[#0a0c0c] text-[11px] leading-relaxed text-[#e9ecea]">
            <p className="italic text-[#d4d8d6]">
              &ldquo;Dad, if this reaches you: don&apos;t stay in the green air, and don&apos;t follow the voices calling our names. Save yourself and our future. The signal from the other side isn&apos;t us. - Kai &amp; Leo&rdquo;
            </p>
          </div>
          <ArcadeButton
            variant="mono-primary"
            size="md"
            onClick={onContinue}
            className="w-full sm:w-auto px-8 py-2.5 arcade-text text-[10px] ring-2 ring-[#e9ecea] ring-offset-2 ring-offset-[#050606]"
          >
            <span className="inline-flex items-center justify-center gap-2">
              <span>CONTINUE</span>
              <PlayArrowIcon />
            </span>
          </ArcadeButton>
        </div>
      </div>
    </div>
  );
}

interface GameModalProps {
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
    <div className="absolute inset-0 z-50 backdrop-blur-md flex flex-col items-center justify-center p-4 md:p-6 text-center select-none font-mono bg-black/92">
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg p-6 text-center overflow-hidden bg-[#050606] border-2 border-[#e9ecea]/80 shadow-[0_0_32px_rgba(233,236,234,0.18)]"
      >
        <div className="relative z-10">
          {gameOver === "win" ? (
            <>
              <h2 className="text-base md:text-lg font-bold mb-2 uppercase tracking-wider leading-relaxed arcade-text text-[#e9ecea]">
                VISION CLEARED — MISSION COMPLETE
              </h2>
              <p className="text-xs leading-relaxed mb-4 text-[#d4d8d6]/90">
                Inside the locker, you took the cure—and found a letter tucked beside it:
              </p>

              <div className="text-left p-3.5 mb-5 rounded border border-[#e9ecea]/40 bg-[#0a0c0c] text-[11px] leading-relaxed text-[#e9ecea]">
                <p className="font-bold text-white mb-1">
                  &ldquo;Dear Dad,
                </p>
                <p className="mb-1.5">
                  We drew two stars on the window so you can see our house from space. Be brave in the dark, lock the bad bug away, and come home soon. We saved you the biggest pancakes.
                </p>
                <p className="text-right font-bold text-white">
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
              variant="mono-secondary"
              size="md"
              onClick={onReturnToHub}
              onMouseEnter={() => setSelectedIndex(0)}
              className={`flex-1 py-2.5 arcade-text text-[10px] ${
                selectedIndex === 0 ? "ring-2 ring-[#b9bfbc] ring-offset-2 ring-offset-[#050606]" : ""
              }`}
            >
              <span>X CLOSE</span>
            </ArcadeButton>
            <ArcadeButton
              variant="mono-primary"
              size="md"
              onClick={onRestart}
              onMouseEnter={() => setSelectedIndex(1)}
              className={`flex-1 py-2.5 arcade-text text-[10px] ${
                selectedIndex === 1 ? "ring-2 ring-[#e9ecea] ring-offset-2 ring-offset-[#050606]" : ""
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
