import { MAXP, TS } from "./constants";
import { isCaveGroundSolid, isForegroundSolid } from "./scenery";
import type { ForegroundMask, LidarBuffer, PlayerState, SignalWorld } from "./types";
import { chAt, chPx, solid } from "./world";

export const PLAYER_HALF_W = 3;
export const PLAYER_HEIGHT = 14;

export function addLidarPoint(
  lidar: LidarBuffer,
  x: number,
  y: number,
  c: number,
  time: number
): void {
  lidar.ptX[lidar.head] = x;
  lidar.ptY[lidar.head] = y;
  lidar.ptT[lidar.head] = time;
  lidar.ptC[lidar.head] = c;
  lidar.head = (lidar.head + 1) % MAXP;
}

export function clearLidarPoints(lidar: LidarBuffer): void {
  lidar.ptT.fill(-999);
}

export function castLidarRay(
  world: SignalWorld,
  lidar: LidarBuffer,
  ox: number,
  oy: number,
  ang: number,
  range: number,
  time: number,
  caveMask: ForegroundMask | null = null,
  caveRoofMask: ForegroundMask | null = null
): void {
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  for (let d = 3; d < range; d += 1.5) {
    const x = ox + dx * d;
    const y = oy + dy * d;
    const ch = chPx(world.map, x, y);
    if (caveMask && x >= 90 * TS) {
      if (isSolidAt(world, null, caveMask, x, y, caveRoofMask)) {
        addLidarPoint(lidar, x, y, ch === "D" ? 1 : 0, time);
        return;
      }
    } else if (solid(ch)) {
      addLidarPoint(lidar, x, y, ch === "D" ? 1 : 0, time);
      return;
    }
    if (ch === "w") {
      addLidarPoint(lidar, x, y, 2, time);
      return;
    }
    if (ch === "v" && Math.random() < 0.008) {
      addLidarPoint(lidar, x, y, 3, time);
    }
    for (const e of world.enemies) {
      if (x > e.x - 4 && x < e.x + 4 && y > e.y - 27 && y < e.y) {
        addLidarPoint(lidar, x, y, 4, time);
        return;
      }
    }
    if (
      world.chase.active &&
      x > world.chase.x - 4 &&
      x < world.chase.x + 4 &&
      y > world.chase.y - 27 &&
      y < world.chase.y
    ) {
      addLidarPoint(lidar, x, y, 4, time);
      return;
    }
  }
}

export function isSolidAt(
  world: SignalWorld,
  fgMask: ForegroundMask | null,
  caveMask: ForegroundMask | null,
  x: number,
  y: number,
  caveRoofMask: ForegroundMask | null = null
): boolean {
  if (fgMask && x < 90 * TS) {
    return isForegroundSolid(fgMask, x, y);
  }
  if (caveMask && x >= 90 * TS) {
    const c = Math.floor(x / TS);
    const r = Math.floor(y / TS);
    const ch = chAt(world.map, c, r);
    if (ch === "D") return true;
    if (c >= 416) return solid(ch);
    if (caveRoofMask) {
      return isCaveGroundSolid(caveMask, x, y) || isCaveGroundSolid(caveRoofMask, x, y);
    }
    if (r < 10 || c <= 91) return solid(ch);
    return isCaveGroundSolid(caveMask, x, y);
  }
  return solid(chPx(world.map, x, y));
}

function hasBodyCollision(
  world: SignalWorld,
  fgMask: ForegroundMask | null,
  caveMask: ForegroundMask | null,
  x: number,
  footY: number,
  caveRoofMask: ForegroundMask | null = null
): boolean {
  for (let py = footY - PLAYER_HEIGHT + 1; py <= footY - 2; py += 2) {
    if (
      isSolidAt(world, fgMask, caveMask, x - PLAYER_HALF_W, py, caveRoofMask) ||
      isSolidAt(world, fgMask, caveMask, x + PLAYER_HALF_W, py, caveRoofMask)
    ) {
      return true;
    }
  }
  return false;
}

export function movePlayerX(
  P: PlayerState,
  world: SignalWorld,
  fgMask: ForegroundMask | null,
  nx: number,
  caveMask: ForegroundMask | null = null,
  caveRoofMask: ForegroundMask | null = null
): void {
  if (Math.abs(nx - P.x) < 1e-6) return;
  if (
    (fgMask && (nx < 90 * TS || P.x < 90 * TS)) ||
    (caveMask && (nx >= 90 * TS || P.x >= 90 * TS))
  ) {
    const steps = Math.max(1, Math.ceil(Math.abs(nx - P.x)));
    const stepDx = (nx - P.x) / steps;
    for (let s = 0; s < steps; s++) {
      const candX = P.x + stepDx;
      if (!hasBodyCollision(world, fgMask, caveMask, candX, P.y, caveRoofMask)) {
        P.x = candX;
        if (P.ground) {
          for (let down = 1; down <= 4; down++) {
            if (
              isSolidAt(world, fgMask, caveMask, P.x - PLAYER_HALF_W + 1, P.y + down, caveRoofMask) ||
              isSolidAt(world, fgMask, caveMask, P.x + PLAYER_HALF_W - 1, P.y + down, caveRoofMask)
            ) {
              P.y += down - 1;
              break;
            }
          }
        }
      } else {
        let climbed = false;
        for (let up = 1; up <= 5; up++) {
          if (!hasBodyCollision(world, fgMask, caveMask, candX, P.y - up, caveRoofMask)) {
            P.x = candX;
            P.y -= up;
            climbed = true;
            break;
          }
        }
        if (!climbed) {
          P.vx = 0;
          return;
        }
      }
    }
    return;
  }

  const top = P.y - PLAYER_HEIGHT;
  const bot = P.y - 0.001;
  const r0 = Math.floor(top / TS);
  const r1 = Math.floor(bot / TS);
  if (nx > P.x) {
    const col = Math.floor((nx + PLAYER_HALF_W) / TS);
    for (let r = r0; r <= r1; r++) {
      if (solid(chAt(world.map, col, r))) {
        P.x = col * TS - PLAYER_HALF_W - 0.001;
        P.vx = 0;
        return;
      }
    }
  } else if (nx < P.x) {
    const col = Math.floor((nx - PLAYER_HALF_W) / TS);
    for (let r = r0; r <= r1; r++) {
      if (solid(chAt(world.map, col, r))) {
        P.x = (col + 1) * TS + PLAYER_HALF_W + 0.001;
        P.vx = 0;
        return;
      }
    }
  }
  P.x = nx;
}

export function movePlayerY(
  P: PlayerState,
  world: SignalWorld,
  fgMask: ForegroundMask | null,
  ny: number,
  caveMask: ForegroundMask | null = null,
  caveRoofMask: ForegroundMask | null = null
): void {
  if ((fgMask && P.x < 90 * TS) || (caveMask && P.x >= 90 * TS)) {
    const wasGrounded = P.ground;
    P.ground = false;
    const dy = ny - P.y;
    if (
      wasGrounded &&
      dy >= 0 &&
      dy <= 1.2 &&
      (isSolidAt(world, fgMask, caveMask, P.x - PLAYER_HALF_W + 1, P.y + 1, caveRoofMask) ||
        isSolidAt(world, fgMask, caveMask, P.x + PLAYER_HALF_W - 1, P.y + 1, caveRoofMask))
    ) {
      P.vy = 0;
      P.ground = true;
      return;
    }
    const steps = Math.max(1, Math.ceil(Math.abs(dy)));
    const stepDy = dy / steps;
    for (let s = 0; s < steps; s++) {
      const candY = P.y + stepDy;
      if (dy > 0) {
        if (
          isSolidAt(world, fgMask, caveMask, P.x - PLAYER_HALF_W + 1, candY, caveRoofMask) ||
          isSolidAt(world, fgMask, caveMask, P.x + PLAYER_HALF_W - 1, candY, caveRoofMask)
        ) {
          P.y = Math.floor(candY);
          P.vy = 0;
          P.ground = true;
          return;
        }
      } else if (dy < 0) {
        if (
          isSolidAt(world, fgMask, caveMask, P.x - PLAYER_HALF_W + 1, candY - PLAYER_HEIGHT, caveRoofMask) ||
          isSolidAt(world, fgMask, caveMask, P.x + PLAYER_HALF_W - 1, candY - PLAYER_HEIGHT, caveRoofMask)
        ) {
          P.vy = 0;
          return;
        }
      }
      P.y = candY;
    }
    return;
  }

  const c0 = Math.floor((P.x - PLAYER_HALF_W) / TS);
  const c1 = Math.floor((P.x + PLAYER_HALF_W - 0.001) / TS);
  P.ground = false;
  if (ny > P.y) {
    const row = Math.floor((ny - 0.001) / TS);
    for (let c = c0; c <= c1; c++) {
      if (solid(chAt(world.map, c, row))) {
        P.y = row * TS;
        P.vy = 0;
        P.ground = true;
        return;
      }
    }
  } else if (ny < P.y) {
    const row = Math.floor((ny - PLAYER_HEIGHT) / TS);
    for (let c = c0; c <= c1; c++) {
      if (solid(chAt(world.map, c, row))) {
        P.y = (row + 1) * TS + PLAYER_HEIGHT;
        P.vy = 0;
        return;
      }
    }
  }
  P.y = ny;
}

export function overlapsTile(P: PlayerState, world: SignalWorld, ch: string): boolean {
  const c0 = Math.floor((P.x - PLAYER_HALF_W + 1) / TS);
  const c1 = Math.floor((P.x + PLAYER_HALF_W - 1) / TS);
  const r0 = Math.floor((P.y - PLAYER_HEIGHT + 2) / TS);
  const r1 = Math.floor((P.y - 1) / TS);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (chAt(world.map, c, r) === ch) return true;
    }
  }
  return false;
}
