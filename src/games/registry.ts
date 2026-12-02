import { ExpeditionGame } from "./expedition";
import { GameTwo } from "./game-two";
import type { GameDefinition } from "./types";

export const GAMES: GameDefinition[] = [
  {
    id: "expedition",
    title: "EXO-EXPEDITION",
    buttonLabel: "PLAY GAME 01: EXPEDITION",
    subtitle: "2D Surface & 3D LiDAR Cave",
    component: ExpeditionGame,
  },
  {
    id: "game-two",
    title: "NEW MISSION",
    buttonLabel: "PLAY GAME 02",
    subtitle: "In Development",
    component: GameTwo,
  },
];

export function getGameById(id: string | null | undefined): GameDefinition | undefined {
  if (!id) return undefined;
  return GAMES.find((game) => game.id === id);
}
