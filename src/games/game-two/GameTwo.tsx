"use client";

import React from "react";
import { ArcadeButton } from "@/components/atoms/Button";
import { useMenuNavigation } from "@/hooks/useMenuNavigation";
import { ArcadeAudio } from "@/utils/audio";
import type { GameEntryProps } from "../types";

export function GameTwo({ onReturnToHub }: GameEntryProps) {
  const { selectedIndex, setSelectedIndex } = useMenuNavigation({
    enabled: true,
    count: 1,
    initialIndex: 0,
    onSelect: () => {
      ArcadeAudio.playCancel();
      onReturnToHub();
    },
  });

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none relative">
      <div className="flex flex-col items-center gap-6 w-full max-w-md border-2 border-[#22c55e]/50 bg-[#021408]/90 p-6 sm:p-8 shadow-[0_0_24px_rgba(34,197,94,0.2)]">
        <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#4ade80]/80">
          MODULE 02 // STANDBY
        </div>

        <h2 className="arcade-text phosphor-text-glow text-base sm:text-xl uppercase tracking-wider leading-relaxed">
          GAME 02
        </h2>

        <p className="font-mono text-xs sm:text-sm text-[#86efac]/85 leading-relaxed">
          Dedicated module ready at{" "}
          <code className="text-[#bbf7d0] bg-[#052912] px-1.5 py-0.5 border border-[#22c55e]/40">
            src/games/game-two/
          </code>
          . Implement the new game loop, HUD, and assets here independently from Game 01.
        </p>

        <ArcadeButton
          variant="phosphor-secondary"
          size="lg"
          onClick={() => {
            ArcadeAudio.playCancel();
            onReturnToHub();
          }}
          onMouseEnter={() => setSelectedIndex(0)}
          className={`w-full max-w-xs py-3 arcade-text text-[11px] sm:text-xs tracking-wider ${
            selectedIndex === 0 ? "ring-2 ring-[#86efac] ring-offset-2 ring-offset-[#021206]" : ""
          }`}
        >
          RETURN TO HUB
        </ArcadeButton>
      </div>
    </div>
  );
}
