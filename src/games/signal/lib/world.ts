import { MH, MW, TS } from "./constants";
import type {
  CheckpointEntity,
  DoorEntity,
  EnemyEntity,
  HideEntity,
  LeverEntity,
  LogEntity,
  NodeEntity,
  SignalWorld,
} from "./types";

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function buildWorld(): SignalWorld {
  const map: string[][] = Array.from({ length: MH }, () => Array(MW).fill("."));

  const S = (x0: number, y0: number, x1: number, y1: number, ch = "#") => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (x >= 0 && y >= 0 && x < MW && y < MH) map[y][x] = ch;
      }
    }
  };
  const E = (x0: number, y0: number, x1: number, y1: number) => S(x0, y0, x1, y1, ".");
  const V = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (map[y][x] === ".") map[y][x] = "v";
      }
    }
  };

  const logs: LogEntity[] = [];
  const levers: LeverEntity[] = [];
  const doors: DoorEntity[] = [];
  const checkpoints: CheckpointEntity[] = [];
  const enemies: EnemyEntity[] = [];
  const nodes: NodeEntity[] = [];
  const hides: HideEntity[] = [];

  const T = (tx: number, ty: number) => ({ x: tx * TS + 5, y: (ty + 1) * TS });
  const log = (tx: number, ty: number) => {
    const p = T(tx, ty);
    logs.push({ x: p.x, y: p.y - 5, id: logs.length, taken: false });
  };
  const cp = (tx: number, ty: number) => {
    const p = T(tx, ty);
    checkpoints.push({ x: p.x, y: p.y, on: false });
  };
  const lever = (tx: number, ty: number, key: string) => {
    const p = T(tx, ty);
    levers.push({ x: p.x, y: p.y, key, on: false });
  };
  const door = (tx: number, y0: number, y1: number, id: number) => {
    S(tx, y0, tx, y1, "D");
    doors.push({ id, x: tx, y0, y1, open: false });
  };
  const enemy = (tx0: number, tx1: number, ty: number) => {
    const p = T(tx0, ty);
    enemies.push({
      x0: tx0 * TS + 5,
      x1: tx1 * TS + 5,
      sx: p.x,
      x: p.x,
      y: p.y,
      dir: 1,
      alert: 0,
      blink: rnd(0, 4),
      t: rnd(0, 9),
    });
  };
  const node = (tx: number, ty: number) => {
    const p = T(tx, ty);
    nodes.push({ x: p.x, y: p.y, on: false });
  };
  const hide = (tx: number, ty: number) => {
    const p = T(tx, ty);
    hides.push({ x: p.x, y: p.y });
  };

  // A: outside forest
  S(0, 20, 89, 25);
  S(18, 19, 24, 19);
  S(20, 18, 22, 18);
  E(32, 20, 35, 25);
  S(48, 18, 49, 19);
  E(60, 20, 63, 25);
  S(70, 19, 72, 19);
  S(80, 19, 89, 19);
  S(84, 18, 89, 18);
  log(53, 19);

  // the tower (entrance flower checkpoint + interior)
  cp(81, 17);
  S(90, 18, MW - 1, 25);
  S(90, 0, MW - 1, 3);
  S(90, 4, 91, 14);

  // B: first corridor
  S(92, 4, 150, 9);
  cp(96, 17);
  S(105, 17, 110, 17);
  S(108, 16, 110, 16);
  S(117, 15, 122, 15);
  lever(120, 14, "a");
  E(126, 18, 128, 18);
  S(126, 19, 128, 19, "w");
  S(132, 16, 137, 16);
  log(134, 15);
  door(148, 10, 17, 1);

  // C: the pool room
  cp(152, 17);
  E(158, 18, 190, 18);
  S(158, 19, 190, 19, "w");
  S(161, 16, 164, 16);
  S(167, 15, 170, 15);
  S(173, 14, 176, 14);
  S(179, 15, 182, 15);
  S(185, 16, 188, 16);
  V(156, 6, 189, 18);
  hide(192, 17);
  enemy(196, 208, 17);
  log(207, 17);

  // D: the old order
  cp(213, 17);
  log(217, 17);
  lever(225, 17, "x");
  S(231, 15, 234, 15);
  S(237, 12, 240, 12);
  S(243, 9, 246, 9);
  lever(245, 8, "y");
  S(250, 13, 254, 13);
  lever(252, 12, "z");
  V(256, 10, 266, 17);
  door(268, 4, 17, 4);

  // E: the nest, then the chase
  S(270, 4, 350, 8);
  hide(272, 17);
  enemy(278, 296, 17);
  cp(299, 17);
  V(303, 9, 322, 17);
  S(310, 16, 311, 17);
  S(324, 17, 325, 17);
  log(318, 17);
  cp(340, 17);
  S(343, 16, 347, 16);
  log(345, 15);

  // F: portal chamber
  node(358, 17);
  S(371, 16, 373, 16);
  S(377, 14, 381, 14);
  node(379, 13);
  node(398, 17);

  const portal = { x: 410 * TS + 5, y: 18 * TS, open: false, t: 0 };
  S(416, 0, MW - 1, 25);

  return {
    map,
    logs,
    levers,
    doors,
    checkpoints,
    enemies,
    nodes,
    hides,
    portal,
    chase: { active: false, done: false, x: 0, y: 180, t: 0, trigger: 302 * TS, gate: 336 },
    scare: { done: false, t: -1, x: 0, y: 0 },
  };
}

export const chAt = (map: string[][], tx: number, ty: number): string =>
  tx < 0 || tx >= MW || ty < 0 ? "#" : ty >= MH ? "." : map[ty][tx];

export const chPx = (map: string[][], x: number, y: number): string =>
  chAt(map, Math.floor(x / TS), Math.floor(y / TS));

export const solid = (ch: string): boolean => ch === "#" || ch === "D";

export function floorBelow(map: string[][], x: number, fromY: number): number {
  const c = Math.floor(x / TS);
  for (let r = Math.max(0, Math.floor(fromY / TS)); r < MH; r++) {
    if (solid(chAt(map, c, r))) return r * TS;
  }
  return MH * TS;
}

export function canStep(map: string[][], e: EnemyEntity, dir: number): boolean {
  const col = Math.floor((e.x + dir * 6) / TS);
  const body = Math.floor((e.y - 5) / TS);
  const foot = Math.floor((e.y + 1) / TS);
  return !solid(chAt(map, col, body)) && solid(chAt(map, col, foot));
}
