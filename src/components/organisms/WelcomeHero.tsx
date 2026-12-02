"use client";

import { ArcadeButton, PlayArrowIcon } from "@/components/atoms/Button";
import { useMenuNavigation } from "@/hooks/useMenuNavigation";
import type { GameDefinition } from "@/games/types";

interface WelcomeHeroProps {
  displayTitle: string;
  isActive?: boolean;
  games: GameDefinition[];
  onSelectGame: (gameId: string) => void;
  onExplain: () => void;
}

export function WelcomeHero({
  displayTitle,
  isActive = true,
  games,
  onSelectGame,
  onExplain,
}: WelcomeHeroProps) {
  const explainIndex = games.length;
  const { selectedIndex, setSelectedIndex } = useMenuNavigation({
    enabled: isActive,
    count: games.length + 1,
    initialIndex: 0,
    onSelect: (idx) => {
      if (idx < games.length) {
        onSelectGame(games[idx].id);
      } else {
        onExplain();
      }
    },
  });

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none relative">
      <div className="flex flex-col items-center gap-10 md:gap-12 w-full max-w-md">
        {/* Phosphor Green CRT Terminal Title */}
        <h1 className="arcade-text phosphor-text-glow text-xl sm:text-3xl md:text-4xl uppercase tracking-wider leading-relaxed">
          {displayTitle}
        </h1>

        {/* Game Launch Buttons + Concept Dossier */}
        <div className="w-full max-w-xs flex flex-col gap-3.5">
          {games.map((game, idx) => (
            <ArcadeButton
              key={game.id}
              variant="phosphor-primary"
              size="lg"
              onClick={() => onSelectGame(game.id)}
              onMouseEnter={() => setSelectedIndex(idx)}
              className={`w-full py-3.5 arcade-text text-[11px] sm:text-xs tracking-wider ${
                selectedIndex === idx ? "ring-2 ring-[#bbf7d0] ring-offset-2 ring-offset-[#021206]" : ""
              }`}
            >
              <span className="inline-flex flex-col items-center justify-center gap-1">
                <span className="inline-flex items-center justify-center gap-2">
                  <PlayArrowIcon />
                  <span>{game.buttonLabel}</span>
                </span>
                {game.subtitle && (
                  <span className="font-mono text-[9px] tracking-widest opacity-80">
                    {game.subtitle}
                  </span>
                )}
              </span>
            </ArcadeButton>
          ))}

          <ArcadeButton
            variant="phosphor-secondary"
            size="lg"
            onClick={onExplain}
            onMouseEnter={() => setSelectedIndex(explainIndex)}
            className={`w-full py-3.5 arcade-text text-[11px] sm:text-xs tracking-wider ${
              selectedIndex === explainIndex ? "ring-2 ring-[#86efac] ring-offset-2 ring-offset-[#021206]" : ""
            }`}
          >
            <span>THE CONCEPT</span>
          </ArcadeButton>
        </div>
      </div>
    </div>
  );
}
