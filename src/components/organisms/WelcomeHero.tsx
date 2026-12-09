"use client";

import { ArcadeButton } from "@/components/atoms/Button";
import { useMenuNavigation } from "@/hooks/useMenuNavigation";
import type { GameDefinition } from "@/games/types";

interface WelcomeHeroProps {
  isActive?: boolean;
  isFlashing?: boolean;
  games: GameDefinition[];
  onSelectGame: (gameId: string) => void;
  onExplain: () => void;
}

export function WelcomeHero({
  isActive = true,
  isFlashing = false,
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
      <h1 className="sr-only">LOST SIGNAL — Intergalactic Worlds Expo 2026</h1>
      <div className="flex flex-col items-center gap-10 md:gap-12 w-full max-w-md">
        {/* Game Launch Buttons + Concept Dossier */}
        <nav
          aria-label="Main menu"
          className={`w-full max-w-xs flex flex-col gap-3.5 transition-transform duration-200 ${
            isFlashing ? "scale-[1.6]" : "scale-100"
          }`}
        >
          {games.map((game, idx) => (
            <ArcadeButton
              key={game.id}
              variant="mono-primary"
              size="lg"
              onClick={() => onSelectGame(game.id)}
              onMouseEnter={() => setSelectedIndex(idx)}
              onFocus={() => setSelectedIndex(idx)}
              className={`w-full py-3.5 arcade-text text-[11px] sm:text-xs tracking-wider ${
                selectedIndex === idx ? "ring-2 ring-[#e9ecea] ring-offset-2 ring-offset-[#050606]" : ""
              }`}
            >
              <span>{game.buttonLabel}</span>
            </ArcadeButton>
          ))}

          <ArcadeButton
            id="concept-dossier-trigger"
            variant="mono-secondary"
            size="lg"
            onClick={onExplain}
            onMouseEnter={() => setSelectedIndex(explainIndex)}
            onFocus={() => setSelectedIndex(explainIndex)}
            className={`w-full py-3.5 arcade-text text-[11px] sm:text-xs tracking-wider ${
              selectedIndex === explainIndex ? "ring-2 ring-[#b9bfbc] ring-offset-2 ring-offset-[#050606]" : ""
            }`}
          >
            <span>THE CONCEPT</span>
          </ArcadeButton>
        </nav>
      </div>
    </div>
  );
}
