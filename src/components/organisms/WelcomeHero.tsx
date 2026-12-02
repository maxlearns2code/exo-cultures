"use client";

import { ArcadeButton, PlayArrowIcon } from "@/components/atoms/Button";
import { useMenuNavigation } from "@/hooks/useMenuNavigation";

interface WelcomeHeroProps {
  displayTitle: string;
  isActive?: boolean;
  onStartGame: () => void;
  onExplain: () => void;
}

export function WelcomeHero({
  displayTitle,
  isActive = true,
  onStartGame,
  onExplain,
}: WelcomeHeroProps) {
  const { selectedIndex, setSelectedIndex } = useMenuNavigation({
    enabled: isActive,
    count: 2,
    initialIndex: 0,
    onSelect: (idx) => {
      if (idx === 0) onStartGame();
      else onExplain();
    },
  });

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none relative">
      <div className="flex flex-col items-center gap-10 md:gap-12 w-full max-w-md">
        {/* Phosphor Green CRT Terminal Title */}
        <h1 className="arcade-text phosphor-text-glow text-xl sm:text-3xl md:text-4xl uppercase tracking-wider leading-relaxed">
          {displayTitle}
        </h1>

        {/* Just the 2 CTA Action Buttons */}
        <div className="w-full max-w-xs flex flex-col gap-4">
          <ArcadeButton
            variant="phosphor-primary"
            size="lg"
            onClick={onStartGame}
            onMouseEnter={() => setSelectedIndex(0)}
            className={`w-full py-3.5 arcade-text text-[11px] sm:text-xs tracking-wider ${
              selectedIndex === 0 ? "ring-2 ring-[#bbf7d0] ring-offset-2 ring-offset-[#021206]" : ""
            }`}
          >
            <span className="inline-flex items-center justify-center gap-2">
              <PlayArrowIcon />
              <span>PLAY GAME</span>
            </span>
          </ArcadeButton>

          <ArcadeButton
            variant="phosphor-secondary"
            size="lg"
            onClick={onExplain}
            onMouseEnter={() => setSelectedIndex(1)}
            className={`w-full py-3.5 arcade-text text-[11px] sm:text-xs tracking-wider ${
              selectedIndex === 1 ? "ring-2 ring-[#86efac] ring-offset-2 ring-offset-[#021206]" : ""
            }`}
          >
            <span>THE CONCEPT</span>
          </ArcadeButton>
        </div>
      </div>
    </div>
  );
}
