import { ExpeditionGame } from "./expedition";
import { SignalGame } from "./signal";
import type { GameDefinition } from "./types";

export const GAMES: GameDefinition[] = [
  {
    id: "lost-signal",
    title: "LOST SIGNAL",
    buttonLabel: "LOST SIGNAL",
    subtitle: "2D LiDAR & Stealth Horror",
    theme: "monochrome",
    component: SignalGame,
  },
  {
    id: "expedition",
    title: "EXPEDITION",
    buttonLabel: "EXPEDITION",
    subtitle: "2D Surface & 3D LiDAR Cave",
    theme: "monochrome",
    hidden: true,
    component: ExpeditionGame,
  },
];

export function getGameById(id: string | null | undefined): GameDefinition | undefined {
  if (!id) return undefined;
  return GAMES.find((game) => game.id === id);
}
