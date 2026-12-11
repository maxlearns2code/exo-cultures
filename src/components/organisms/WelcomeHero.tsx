"use client";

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

  const menuItems = [
    ...games.map((game) => ({
      key: game.id,
      id: undefined as string | undefined,
      label: game.buttonLabel,
      onClick: () => onSelectGame(game.id),
    })),
    {
      key: "about",
      id: "concept-dossier-trigger",
      label: "ABOUT",
      onClick: onExplain,
    },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none relative">
      <h1 className="sr-only">LOST SIGNAL — Intergalactic Worlds Expo 2026</h1>
      <div className="flex flex-col items-center gap-10 md:gap-12 w-full max-w-md">
        {/* Game Launch Buttons + Concept Dossier */}
        {!isFlashing && (
          <nav
            aria-label="Main menu"
            className="w-full max-w-[176px] flex flex-col gap-4"
          >
            {menuItems.map((item, idx) => {
              const isSelected = selectedIndex === idx;
              return (
                <button
                  key={item.key}
                  id={item.id}
                  type="button"
                  onClick={item.onClick}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onFocus={() => setSelectedIndex(idx)}
                  className="group relative w-full p-1.5 bg-transparent cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f2d4ae] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050606] active:translate-x-0.5 active:translate-y-0.5 transition-all"
                >
                  <svg
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                  >
                    <rect
                      x="1"
                      y="1"
                      width="calc(100% - 2px)"
                      height="calc(100% - 2px)"
                      fill="none"
                      stroke="#b3421a"
                      strokeWidth="1.5"
                      strokeDasharray="10 8"
                    />
                  </svg>
                  <span
                    className={`relative block w-full py-4 byte-police-black-ital text-xs sm:text-sm tracking-widest uppercase transition-colors ${
                      isSelected
                        ? "bg-[#b3421a] text-[#f2d4ae]"
                        : "bg-transparent text-[#b3421a] group-hover:bg-[#b3421a] group-hover:text-[#f2d4ae]"
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
