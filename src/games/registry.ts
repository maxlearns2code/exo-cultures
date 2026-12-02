import { ExpeditionGame } from "./expedition";
import { SignalGame } from "./game-two";
import type { GameDefinition } from "./types";

export const GAMES: GameDefinition[] = [
  {
    id: "expedition",
    title: "EXO-EXPEDITION",
    buttonLabel: "GAME 1",
    subtitle: "2D Surface & 3D LiDAR Cave",
    component: ExpeditionGame,
  },
  {
    id: "signal",
    title: "SIGNAL",
    buttonLabel: "GAME 2",
    subtitle: "2D LiDAR & Stealth Horror",
    theme: "monochrome",
    component: SignalGame,
  },
];

export function getGameById(id: string | null | undefined): GameDefinition | undefined {
  if (!id) return undefined;
  return GAMES.find((game) => game.id === id);
}
