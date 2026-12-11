import {
  INSIDE_X,
  INTRO_LINES,
  INTRO_TOTAL_SEC,
  LOGS,
  MAXP,
  MH,
  MONO,
  OS,
  PCA,
  SERIF,
  SUB_FONT,
  TITLE_FONT,
  TS,
  VH,
  VW,
} from "./constants";
import {
  ENDING_WORLD_W,
  getCaveGroundRect,
  getEndingGroundY,
  getEndingLayerRect,
  getForegroundRect,
} from "./scenery";
import type {
  EndingPlayerState,
  FakeEye,
  HintState,
  LidarBuffer,
  PlayerState,
  PulseFxState,
  SceneryLayer,
  SignalAssets,
  SignalPhase,
  SignalScenery,
  SignalWorld,
  SubtitleState,
} from "./types";
import { chAt, solid } from "./world";

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ri = (n: number) => Math.floor(Math.random() * n);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export interface RenderContext {
  ctx: CanvasRenderingContext2D;
  cv: HTMLCanvasElement;
  KS: number;
  time: number;
  state: SignalPhase;
  stateT: number;
  playTime: number;
  introT: number;
  endT: number;
  world: SignalWorld;
  scenery: SignalScenery;
  assets: SignalAssets;
  lidar: LidarBuffer;
  P: PlayerState;
  endP: EndingPlayerState | null;
  cam: { x: number; y: number };
  inside: number;
  cont: number;
  logsTaken: number;
  pulseCd: number;
  pulseFx: PulseFxState | null;
  sub: SubtitleState | null;
  hint: HintState | null;
  deathMsg: string;
  fade: number;
  shake: number;
  flash: number;
  fakeEyes: FakeEye[];
  distortion: number;
  endCamX: number;
}

function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rgb: string,
  a: number
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function eyes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  gap: number,
  a = 1,
  r = 0.55
) {
  ctx.fillStyle = `rgba(245,248,246,${a})`;
  ctx.beginPath();
  ctx.arc(x - gap, y, r, 0, Math.PI * 2);
  ctx.arc(x + gap, y, r, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, x, y, 4, "235,240,238", 0.25 * a);
}

function drawMan(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  face: number,
  anim: number,
  col: string,
  visorA = 1
) {
  const s = Math.sin(anim);
  const c = Math.cos(anim);
  ctx.strokeStyle = ctx.fillStyle = col;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 0.6, y - 5.5);
  ctx.lineTo(x - 0.6 + s * 2.2, y - 2.6);
  ctx.lineTo(x - 0.6 + s * 2.8, y - 0.2);
  ctx.moveTo(x + 0.6, y - 5.5);
  ctx.lineTo(x + 0.6 - s * 2.2, y - 2.6);
  ctx.lineTo(x + 0.6 - s * 2.8, y - 0.2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - 2.1, y - 11.2);
  ctx.quadraticCurveTo(x - 2.6, y - 7, x - 1.6, y - 5);
  ctx.lineTo(x + 1.6, y - 5);
  ctx.quadraticCurveTo(x + 2.6, y - 7, x + 2.1, y - 11.2);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(x - face * 2.3, y - 8.6, 1.1, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x, y - 10.3);
  ctx.lineTo(x + face * (0.6 + c * 1.6), y - 6.6);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x + face * 0.25, y - 12.9, 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(235,242,240,${visorA})`;
  ctx.beginPath();
  ctx.ellipse(x + face * 1.2, y - 13.1, 0.75, 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  if (visorA > 0.2) glow(ctx, x + face * 1.2, y - 13.1, 3, "230,240,238", 0.35 * visorA);
}

function drawTall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
  t: number,
  col: string,
  eyeA = 1,
  lunge = 0
) {
  const sway = Math.sin(t * 2) * 0.6;
  ctx.strokeStyle = ctx.fillStyle = col;
  ctx.lineCap = "round";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - 1, y - 9);
  ctx.lineTo(x - 2 + Math.sin(t * 4) * 1.5, y);
  ctx.moveTo(x + 1, y - 9);
  ctx.lineTo(x + 2 - Math.sin(t * 4) * 1.5, y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - 1.6, y - 9);
  ctx.quadraticCurveTo(x - 2.2 + sway, y - 17, x - 1 + sway + dir * lunge, y - 23);
  ctx.lineTo(x + 1 + sway + dir * lunge, y - 23);
  ctx.quadraticCurveTo(x + 2.2 + sway, y - 17, x + 1.6, y - 9);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x - 1.2 + sway, y - 21);
  ctx.quadraticCurveTo(x - 4 + sway, y - 13, x - 3.4 + dir * lunge * 2, y - 6 - lunge);
  ctx.moveTo(x + 1.2 + sway, y - 21);
  ctx.quadraticCurveTo(x + 4 + sway, y - 13, x + 3.4 + dir * lunge * 2, y - 6 - lunge);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(x + sway + dir * (lunge + 0.8), y - 25, 2, 2.8, dir * 0.25, 0, Math.PI * 2);
  ctx.fill();
  if (eyeA > 0) eyes(ctx, x + sway + dir * (lunge + 1.5), y - 25.4, 0.9, eyeA, 0.42);
}

function drawCaveAlien(
  ctx: CanvasRenderingContext2D,
  frames: HTMLImageElement[],
  x: number,
  y: number,
  dir: number,
  t: number,
  alpha = 1
): boolean {
  const frame = frames[Math.floor(Math.max(0, t) * 7) % frames.length];
  if (!frame || !frame.complete || frame.naturalWidth <= 0) return false;
  const size = 30;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  // Sprite faces left by default; flip horizontally when moving right
  ctx.scale(dir > 0 ? -1 : 1, 1);
  // Feet sit around 76% of the 1000x1000 canvas height
  ctx.drawImage(frame, -size * 0.5, -size * 0.76, size, size);
  ctx.restore();
  return true;
}

function drawChild(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  i: number,
  col: string,
  g: number
) {
  ctx.fillStyle = ctx.strokeStyle = col;
  ctx.lineCap = "round";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x - 0.6, y - 4);
  ctx.lineTo(x - 0.8, y);
  ctx.moveTo(x + 0.6, y - 4);
  ctx.lineTo(x + 0.8, y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - 1.7, y - 8.5);
  ctx.quadraticCurveTo(x - 2.2, y - 5, x - 1.3, y - 3.6);
  ctx.lineTo(x + 1.3, y - 3.6);
  ctx.quadraticCurveTo(x + 2.2, y - 5, x + 1.7, y - 8.5);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x, y - 10.4, 1.9, 0, Math.PI * 2);
  ctx.fill();
  if (col === "#0d0f0e") {
    eyes(ctx, x - (i ? -0.3 : 0.3), y - 10.6, 0.7, 1, g > 0.5 ? 0.5 : 0.35);
  }
}

function drawText(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  col: string,
  align: CanvasTextAlign = "left",
  alpha = 1,
  font = MONO,
  spacing = 0
) {
  ctx.globalAlpha = alpha;
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  if ("letterSpacing" in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = spacing + "px";
  }
  ctx.fillStyle = "rgba(0,0,0,.55)";
  ctx.fillText(s, x + 0.3, y + 0.3);
  ctx.fillStyle = col;
  ctx.fillText(s, x, y);
  if ("letterSpacing" in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
  }
  ctx.globalAlpha = 1;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  s: string,
  maxW: number,
  size: number,
  font = MONO
): string[] {
  ctx.font = `${size}px ${font}`;
  const words = s.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = t;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawGrain(rc: RenderContext, a: number) {
  const { ctx, cv, KS, scenery } = rc;
  if (!scenery.grain) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = "overlay";
  ctx.translate(-ri(220), -ri(220));
  ctx.fillStyle = scenery.grain;
  ctx.fillRect(0, 0, cv.width + 220, cv.height + 220);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.setTransform(KS, 0, 0, KS, 0, 0);
}

function drawVignette(ctx: CanvasRenderingContext2D, a: number, rgb = "0,0,0") {
  const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.65);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(1, `rgba(${rgb},${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);
}

function drawGlitch(rc: RenderContext, level: number) {
  const { ctx, cv, KS, time } = rc;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (Math.random() < 0.05 + level * 0.08) {
    for (let k = 0; k < 1 + level * 2; k++) {
      const y = ri(cv.height);
      const h = 1 + ri(Math.max(1, Math.floor(cv.height / 20)));
      const off = Math.round(rnd(-6, 6) * level * KS * 0.5);
      ctx.drawImage(cv, 0, y, cv.width, h, off, y, cv.width, h);
    }
  }
  if (level >= 1) {
    ctx.globalAlpha = 0.14 + level * 0.05;
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(cv, Math.round((1.2 + Math.sin(time * 2)) * level * KS * 0.5), 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
  ctx.setTransform(KS, 0, 0, KS, 0, 0);
}

function drawSky(ctx: CanvasRenderingContext2D, top: string, mid: string, bottom: string) {
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);
}

function drawFog(
  ctx: CanvasRenderingContext2D,
  time: number,
  rgb: string,
  n: number,
  a: number,
  base = 70
) {
  for (let i = 0; i < n; i++) {
    const y = base + i * 24 + Math.sin(time * 0.25 + i * 1.7) * 5;
    const h = 44 + i * 14;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(0.5, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y, VW, h);
  }
}

function drawLayer(ctx: CanvasRenderingContext2D, L: SceneryLayer, camX: number, yo: number) {
  const sx = camX * L.par;
  ctx.drawImage(L.c, sx * OS, 0, VW * OS, VH * OS, 0, -yo * L.par, VW, VH);
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  map: string[][],
  time: number,
  camX: number,
  camY: number,
  col: string
) {
  const c0 = Math.floor(camX / TS) - 1;
  const c1 = c0 + Math.ceil(VW / TS) + 2;
  const r0 = Math.floor(camY / TS);
  const r1 = r0 + Math.ceil(VH / TS) + 1;
  ctx.fillStyle = col;
  ctx.strokeStyle = col;
  ctx.lineCap = "round";

  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (c >= 90 || r >= MH || !solid(chAt(map, c, r))) continue;
      const x = c * TS - camX;
      const y = r * TS - camY;
      ctx.fillRect(x - 0.2, y - 0.2, TS + 0.4, TS + 0.4);
      if (!solid(chAt(map, c, r - 1))) {
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          ctx.ellipse(
            x + 1.5 + k * 3.5 + hash(c * 3 + k),
            y + 0.5,
            2.6,
            1.2 + hash(c + k * 7) * 1.4,
            0,
            0,
            Math.PI * 2
          );
        }
        ctx.fill();
        ctx.lineWidth = 0.3;
        for (let k = 0; k < 6; k++) {
          const gx = x + hash(c * 11 + k) * TS;
          const gh = 1 + hash(c * 5 + k) * 3.5;
          const sw = Math.sin(time * 1.2 + c + k) * 0.6;
          ctx.beginPath();
          ctx.moveTo(gx, y + 0.5);
          ctx.quadraticCurveTo(gx + sw * 0.5, y - gh * 0.6, gx + sw, y - gh);
          ctx.stroke();
        }
      }
    }
  }
}

function drawFlowerCheckpoint(
  ctx: CanvasRenderingContext2D,
  flowerImg: HTMLImageElement,
  x: number,
  y: number,
  on: boolean,
  time: number
) {
  const wave = Math.sin(time * 2.6 + x * 0.05);
  glow(ctx, x, y - 11, 20, "215,155,230", 0.36 + 0.14 * wave);
  glow(ctx, x, y - 11, 10, "248,225,255", 0.3 + 0.12 * wave);
  if (flowerImg.complete && flowerImg.naturalWidth > 0) {
    const h = on ? 11 : 14;
    const w = h * (flowerImg.naturalWidth / flowerImg.naturalHeight);
    ctx.save();
    ctx.shadowColor = "rgba(228, 168, 245, 0.92)";
    ctx.shadowBlur = 8 + 4 * wave;
    ctx.drawImage(flowerImg, x - w * 0.5, y - h, w, h);
    ctx.restore();
  } else {
    ctx.fillStyle = "#d89ed2";
    ctx.fillRect(x - 0.8, y - 9, 1.6, 9);
  }
  for (let i = 0; i < 3; i++) {
    const phase = (time * 0.7 + i * 0.33 + x * 0.01) % 1;
    const mx = x + Math.sin(time * 2 + i * 2.1) * 5;
    const my = y - 6 - phase * 12;
    ctx.fillStyle = `rgba(245,215,255,${((1 - phase) * 0.75).toFixed(2)})`;
    ctx.fillRect(mx - 0.5, my - 0.5, 1, 1);
  }
}

function drawOutsideSpaceship(
  ctx: CanvasRenderingContext2D,
  spaceship: HTMLImageElement,
  camX: number,
  camY: number
) {
  if (!spaceship.complete || spaceship.naturalWidth <= 0) return;
  const shipH = 98;
  const shipW = shipH * (spaceship.naturalWidth / spaceship.naturalHeight);
  const shipX = 112 - camX - shipW * 0.5;
  const shipY = 236 - camY - shipH;
  ctx.drawImage(spaceship, shipX, shipY, shipW, shipH);
}

function drawBoxSprite(
  ctx: CanvasRenderingContext2D,
  boxImg: HTMLImageElement,
  centerX: number,
  bottomY: number
): boolean {
  if (!boxImg.complete || boxImg.naturalWidth <= 0) return false;
  const boxH = 14;
  const boxW = boxH * (boxImg.naturalWidth / boxImg.naturalHeight);
  ctx.drawImage(boxImg, centerX - boxW / 2, bottomY - boxH, boxW, boxH);
  return true;
}

function drawLogBox(
  ctx: CanvasRenderingContext2D,
  assets: SignalAssets,
  x: number,
  y: number,
  taken: boolean,
  id: number,
  time: number,
  alpha = 1
) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (!taken) {
    const a = 0.5 + 0.5 * Math.sin(time * 3 + id);
    glow(ctx, x, y, 14, "240,245,243", 0.16 + a * 0.2);
  }
  const boxImg = taken ? assets.boxOpen : assets.box;
  if (!drawBoxSprite(ctx, boxImg, x, y + 7) && !taken) {
    ctx.fillStyle = "#040505";
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 5);
    ctx.lineTo(x - 2, y - 1);
    ctx.lineTo(x + 5, y + 1);
    ctx.lineTo(x + 7, y + 5);
    ctx.fill();
  }
  ctx.restore();
}

function drawOutsideVirus(
  ctx: CanvasRenderingContext2D,
  virus: HTMLImageElement,
  camX: number,
  fgTop: number,
  fgHeight: number,
  time: number,
  playerX: number,
  state: SignalPhase
) {
  if (!virus.complete || virus.naturalWidth <= 0) return;
  const baseH = 74;
  const baseW = baseH * (virus.naturalWidth / virus.naturalHeight);
  const holeCenterX = 352 - camX;
  const t = state === "title" ? 0 : clamp((playerX - 220) / 110, 0, 1);
  const riseProgress = 1 - Math.pow(1 - t, 2);
  const targetY = fgTop + fgHeight - 38;
  const startY = fgTop + fgHeight - 4;
  const virusY = startY + (targetY - startY) * riseProgress;

  // Subtle crimson/amber backlight halo so every thin branch stands out cleanly
  glow(ctx, holeCenterX, virusY + baseH * 0.48, 46, "220,75,60", 0.24 + 0.14 * riseProgress);
  ctx.drawImage(virus, holeCenterX - baseW / 2, virusY, baseW, baseH);

  // Rising glowing viral spores drifting upward out of the hole
  for (let i = 0; i < 12; i++) {
    const cycle = (time * (0.16 + hash(i + 7) * 0.14) + hash(i * 3)) % 1;
    const sx = holeCenterX + (hash(i + 20) - 0.5) * 32 + Math.sin(time * 1.6 + i) * 4;
    const sy = fgTop + fgHeight - 10 - cycle * 52;
    const alpha = Math.sin(cycle * Math.PI) * 0.72;
    const r = 0.7 + hash(i + 41) * 0.9;
    ctx.fillStyle = i % 3 === 0 ? `rgba(245,175,110,${alpha.toFixed(2)})` : `rgba(229,115,105,${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCaveWaterVirus(
  ctx: CanvasRenderingContext2D,
  virus: HTMLImageElement,
  centerX: number,
  waterTopY: number,
  time: number,
  seed: number
) {
  if (!virus.complete || virus.naturalWidth <= 0) return;
  const baseH = 74;
  const baseW = baseH * (virus.naturalWidth / virus.naturalHeight);
  const bob = Math.sin(time * 1.4 + seed) * 1.2;
  const waterBottomY = waterTopY + TS;
  const virusY = waterBottomY - 30 + bob;

  glow(ctx, centerX, waterTopY - 4, 24, "220,75,60", 0.22);
  ctx.drawImage(virus, centerX - baseW / 2, virusY, baseW, baseH);

  for (let i = 0; i < 3; i++) {
    const s = seed * 7 + i;
    const cycle = (time * (0.2 + hash(s + 3) * 0.14) + hash(s * 5)) % 1;
    const sx = centerX + (hash(s + 11) - 0.5) * baseW * 0.8 + Math.sin(time * 1.8 + s) * 2;
    const sy = waterTopY - 2 - cycle * 26;
    const alpha = Math.sin(cycle * Math.PI) * 0.65;
    const r = 0.5 + hash(s + 29) * 0.6;
    ctx.fillStyle = i === 0 ? `rgba(245,175,110,${alpha.toFixed(2)})` : `rgba(229,115,105,${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOutsideGrass(rc: RenderContext, inside: number) {
  const { ctx, cam, assets } = rc;
  const grass = assets.foregroundGrass;
  if (inside >= 1 || !grass.complete || grass.naturalWidth <= 0) return;
  const { width, height, top } = getForegroundRect(grass, cam.y);
  ctx.save();
  ctx.globalAlpha = 1 - inside;
  ctx.drawImage(grass, -cam.x, top, width, height);
  ctx.restore();
}

function drawParallaxBackground(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  camX: number,
  worldWidth: number
): boolean {
  if (!img.complete || img.naturalWidth <= 0) return false;
  const bgW = Math.max(VW * 1.15, VH * (img.naturalWidth / img.naturalHeight));
  const bgProgress = clamp(camX / Math.max(1, worldWidth - VW), 0, 1);
  const bgX = -bgProgress * (bgW - VW);
  ctx.drawImage(img, bgX, 0, bgW, VH);
  return true;
}

function drawOutside(rc: RenderContext) {
  const { ctx, cam, time, world, scenery, assets, state, playTime, P } = rc;
  const yo = cam.y - 80;

  if (!drawParallaxBackground(ctx, assets.background, cam.x, 90 * TS)) {
    drawSky(ctx, "#1c201f", "#7d8582", "#b4bab6");
    glow(ctx, 250 - cam.x * 0.02, 30, 140, "235,238,236", 0.45);

    for (let i = 0; i < 4; i++) {
      const x = 120 + i * 60 - cam.x * 0.05;
      const a = 0.05 + 0.03 * Math.sin(time * 0.4 + i);
      const g = ctx.createLinearGradient(x, 0, x - 60, VH);
      g.addColorStop(0, `rgba(240,243,241,${a})`);
      g.addColorStop(1, "rgba(240,243,241,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 18, 0);
      ctx.lineTo(x - 50, VH);
      ctx.lineTo(x - 80, VH);
      ctx.closePath();
      ctx.fill();
    }

    drawLayer(ctx, scenery.layers[0], cam.x, yo);
    drawFog(ctx, time, "200,206,203", 2, 0.18, 60);
    drawLayer(ctx, scenery.layers[1], cam.x, yo);
    drawFog(ctx, time, "170,177,174", 2, 0.16, 90);
    drawLayer(ctx, scenery.layers[2], cam.x, yo);
  }

  const tx = 90 * TS - cam.x;
  glow(ctx, tx + 70, 60 - yo, 110, "225,235,232", 0.14 + 0.07 * Math.sin(time * 1.6));

  for (const c of world.checkpoints) {
    if (!c.on && c.x <= INSIDE_X) {
      drawFlowerCheckpoint(ctx, assets.flower, c.x - cam.x, c.y - cam.y, c.on, time);
    }
  }

  if (assets.foregroundWalking.complete && assets.foregroundWalking.naturalWidth > 0) {
    const fg = getForegroundRect(assets.foregroundWalking, cam.y);
    if (state !== "title") {
      drawOutsideSpaceship(ctx, assets.spaceship, cam.x, cam.y);
    }
    drawOutsideVirus(ctx, assets.virus, cam.x, fg.top, fg.height, time, P.x, state);
    ctx.drawImage(assets.foregroundWalking, -cam.x, fg.top, fg.width, fg.height);
  } else {
    drawGround(ctx, world.map, time, cam.x, cam.y, "#040505");
  }

  if (tx < VW + 160) {
    const hasCaveGround = assets.caveGround.complete && assets.caveGround.naturalWidth > 0;
    if (assets.building.complete && assets.building.naturalWidth > 0) {
      const bldH = 210;
      const bldW = bldH * (assets.building.naturalWidth / assets.building.naturalHeight);
      const bldX = tx - bldW;
      const bldY = 18 * TS - cam.y - bldH * 0.9;
      const groundY = 18 * TS - cam.y - 2;
      ctx.fillStyle = "#000000";
      if (!hasCaveGround) {
        ctx.fillRect(tx - 4, groundY, VW - tx + 24, VH - groundY + 20);
      }
      if (tx < VW + 20) {
        ctx.fillRect(tx - 1, -10, VW - tx + 21, VH + 20);
      }
      if (hasCaveGround) {
        const cg = getCaveGroundRect(cam.x, cam.y);
        ctx.drawImage(assets.caveGround, cg.left, cg.top, cg.width, cg.height);
      }
      ctx.drawImage(assets.building, bldX, bldY, bldW, bldH);
    } else if (tx < VW + 10) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(tx, -10, VW - tx + 20, VH + 20);
      const ent = 15 * TS - cam.y;
      const a = 0.3 + 0.25 * Math.sin(time * 1.6);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = `rgba(225,235,232,${(a * (1 - i * 0.25)).toFixed(3)})`;
        ctx.fillRect(tx + 4 + i * 5, -10, 0.5, ent + 6);
      }
      glow(ctx, tx + 10, ent + 15, 30, "225,235,232", a * 0.5);
    }
  }

  for (const l of world.logs) {
    if (l.x > INSIDE_X) continue;
    drawLogBox(ctx, assets, l.x - cam.x, l.y - cam.y, l.taken, l.id, time);
  }

  drawDust(ctx, cam.x, time);
}

function drawDust(ctx: CanvasRenderingContext2D, camX: number, time: number) {
  for (let i = 0; i < 50; i++) {
    const sx = (((hash(i) * 900 - camX * 0.9 + time * (3 + hash(i + 3) * 5)) % 900) + 900) % 900 - 250;
    const sy = (hash(i + 9) * VH + Math.sin(time * 0.7 + i) * 5 + VH) % VH;
    if (sx >= 0 && sx < VW) {
      ctx.fillStyle = `rgba(240,244,242,${(0.25 + hash(i + 4) * 0.4).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.35 + hash(i + 2) * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPoints(
  ctx: CanvasRenderingContext2D,
  lidar: LidarBuffer,
  time: number,
  camX: number,
  camY: number,
  dl: number
) {
  const life = dl >= 2 ? 4.5 : dl >= 1 ? 6 : 8;
  const jit = dl >= 2 ? 1 : dl >= 1 ? 0.4 : 0;
  const sz = 0.7;
  for (let i = 0; i < MAXP; i++) {
    const age = time - lidar.ptT[i];
    if (age > life) continue;
    const x = lidar.ptX[i] - camX;
    const y = lidar.ptY[i] - camY;
    if (x < -2 || y < -2 || x > VW + 2 || y > VH + 2) continue;
    const a = Math.max(0, Math.min(9, Math.floor((1 - age / life) * 10)));
    ctx.fillStyle = PCA[lidar.ptC[i]][a];
    ctx.fillRect(
      x - sz / 2 + (jit ? rnd(-jit, jit) : 0),
      y - sz / 2 + (jit ? rnd(-jit, jit) : 0),
      sz,
      sz
    );
  }
}

function drawInside(rc: RenderContext) {
  const { ctx, P, cam, time, world, assets, lidar, distortion, pulseFx, fakeEyes } = rc;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, VW, VH);
  const hx = P.x - cam.x;
  const hy = P.y - 10 - cam.y;

  const lightFade = clamp((P.x - 95 * TS) / (4 * TS), 0, 1);
  if (lightFade > 0) {
    glow(ctx, hx, hy, 22, "130,138,135", (P.hidden ? 0.05 : 0.16) * lightFade);
  }
  const c0 = Math.floor((P.x - 46) / TS);
  const c1 = Math.floor((P.x + 46) / TS);
  const r0 = Math.floor((P.y - 56) / TS);
  const r1 = Math.floor((P.y + 36) / TS);

  const vc0 = Math.max(90, Math.floor(cam.x / TS) - 2);
  const vc1 = Math.min(world.map[0].length - 1, Math.ceil((cam.x + VW) / TS) + 2);
  for (let r = 1; r < MH; r++) {
    for (let c = vc0; c <= vc1; c++) {
      if (chAt(world.map, c, r) === "w" && chAt(world.map, c, r - 1) !== "w") {
        const wy = r * TS - cam.y;
        const isSingleTile =
          chAt(world.map, c - 1, r) !== "w" && chAt(world.map, c + 1, r) !== "w";
        if (c % 3 === 1 || isSingleTile) {
          const vx = c * TS + TS * 0.2;
          const alpha = clamp((68 - Math.abs(vx - P.x)) / 22, 0, 1);
          if (alpha > 0) {
            ctx.save();
            ctx.globalAlpha *= alpha;
            drawCaveWaterVirus(ctx, assets.caveVirus, vx - cam.x, wy, time, c);
            ctx.restore();
          }
        }
      }
    }
  }

  if (
    cam.x < 90 * TS &&
    assets.foregroundWalking.complete &&
    assets.foregroundWalking.naturalWidth > 0
  ) {
    const fg = getForegroundRect(assets.foregroundWalking, cam.y);
    ctx.drawImage(assets.foregroundWalking, -cam.x, fg.top, fg.width, fg.height);
  }

  const hasCaveGround = assets.caveGround.complete && assets.caveGround.naturalWidth > 0;
  const hasCaveRoof = assets.caveRoof.complete && assets.caveRoof.naturalWidth > 0;
  const hasCaveWall = assets.caveWall.complete && assets.caveWall.naturalWidth > 0;
  if (hasCaveGround || hasCaveRoof) {
    const cg = getCaveGroundRect(cam.x, cam.y);
    if (hasCaveGround) {
      ctx.drawImage(assets.caveGround, cg.left, cg.top, cg.width, cg.height);
    }
    if (hasCaveRoof) {
      ctx.drawImage(assets.caveRoof, cg.left, -cam.y, cg.width, cg.height);
    }
  }

  const drawCaveWallAt = (tileX: number, y0: number, y1: number) => {
    const topY = (y0 - 1) * TS - cam.y;
    const botY = (y1 + 1) * TS - cam.y;
    const wallH = botY - topY;
    const wallW = wallH * (assets.caveWall.naturalWidth / assets.caveWall.naturalHeight);
    const centerX = tileX * TS + TS * 0.5 - cam.x;
    ctx.drawImage(assets.caveWall, centerX - wallW * 0.5, topY, wallW, wallH);
  };

  if (hasCaveWall) {
    for (const d of world.doors) {
      if (!d.open) drawCaveWallAt(d.x, d.y0, d.y1);
    }
    if (world.chase.done) {
      drawCaveWallAt(world.chase.gate, 9, 17);
    }
  }

  ctx.fillStyle = "#000000";
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (c < 90) continue;
      const ch = chAt(world.map, c, r);
      if (ch === "D" && !hasCaveWall) {
        ctx.fillRect(c * TS - cam.x - 0.2, r * TS - cam.y - 0.2, TS + 0.4, TS + 0.4);
        continue;
      }
      if (hasCaveGround && c < 416 && (hasCaveRoof || r >= 10)) continue;
      if (solid(ch)) {
        ctx.fillRect(c * TS - cam.x - 0.2, r * TS - cam.y - 0.2, TS + 0.4, TS + 0.4);
      }
    }
  }

  drawPoints(ctx, lidar, time, cam.x, cam.y, distortion);

  const sx = (x: number) => x - cam.x;
  const sy = (y: number) => y - cam.y;

  for (const h of world.hides) {
    const dist = Math.hypot(h.x - P.x, h.y - P.y);
    const alpha = clamp((42 - dist) / 14, 0, 1);
    if (alpha <= 0) continue;
    const x = sx(h.x);
    const y = sy(h.y);
    if (x < -20 || x > VW + 20) continue;
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (assets.caveDoor.complete && assets.caveDoor.naturalWidth > 0) {
      const size = 24;
      glow(ctx, x, y - 10, 12, "200,210,206", 0.12);
      ctx.drawImage(assets.caveDoor, x - size * 0.5, y - size * 0.924, size, size);
    } else {
      ctx.strokeStyle = "rgba(200,210,206,.18)";
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x - 5, y - 13);
      ctx.quadraticCurveTo(x, y - 18, x + 5, y - 13);
      ctx.lineTo(x + 5, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const c of world.checkpoints) {
    if (!c.on && c.x > INSIDE_X) {
      drawFlowerCheckpoint(ctx, assets.flower, sx(c.x), sy(c.y), c.on, time);
    }
  }

  for (const l of world.logs) {
    if (l.x <= INSIDE_X) continue;
    const dist = Math.hypot(l.x - P.x, l.y - P.y);
    const alpha = clamp((42 - dist) / 14, 0, 1);
    drawLogBox(ctx, assets, sx(l.x), sy(l.y), l.taken, l.id, time, alpha);
  }

  for (const l of world.levers) {
    const dist = Math.hypot(l.x - P.x, l.y - P.y);
    const alpha = clamp((42 - dist) / 14, 0, 1);
    if (alpha <= 0) continue;
    ctx.save();
    ctx.globalAlpha *= alpha;
    glow(ctx, sx(l.x), sy(l.y - 4), 8, l.on ? "200,230,210" : "230,205,160", 0.22);
    ctx.strokeStyle = l.on ? "#cfe8d6" : "#d8c6a4";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(sx(l.x), sy(l.y));
    ctx.lineTo(sx(l.x) + (l.on ? 2 : -2), sy(l.y) - 6);
    ctx.stroke();
    ctx.restore();
  }

  for (const n of world.nodes) {
    const dist = Math.hypot(n.x - P.x, n.y - P.y);
    const alpha = clamp((42 - dist) / 14, 0, 1);
    if (alpha <= 0) continue;
    const nx = sx(n.x);
    const ny = sy(n.y);
    ctx.save();
    ctx.globalAlpha *= alpha;
    glow(ctx, nx, ny - 4, n.on ? 28 : 10, "215,208,240", n.on ? 0.3 + 0.08 * Math.sin(time * 3) : 0.16);
    const boxImg = n.on ? assets.boxOpen : assets.box;
    if (!drawBoxSprite(ctx, boxImg, nx, ny + 2)) {
      ctx.fillStyle = n.on ? "#efeaff" : "#5d5870";
      ctx.fillRect(nx - 1.8, ny - 5, 3.6, 5);
    }
    ctx.restore();
  }

  {
    const px = sx(world.portal.x);
    const py = sy(world.portal.y - 20);
    const isOpen = world.portal.open;
    const frameIndex = isOpen
      ? Math.floor(Math.max(0, world.portal.t) * 12) % assets.portalFrames.length
      : 0;
    const frame = assets.portalFrames[frameIndex];
    if (frame && frame.complete && frame.naturalWidth > 0) {
      const size = 54;
      glow(ctx, px, py, isOpen ? 46 : 28, "140,130,245", isOpen ? 0.32 : 0.12);
      ctx.save();
      ctx.globalAlpha *= isOpen ? 1 : 0.28;
      ctx.drawImage(frame, px - size * 0.5, py - size * 0.5, size, size);
      ctx.restore();
    } else if (isOpen) {
      glow(ctx, px, py, 50, "240,240,250", 0.4);
      ctx.strokeStyle = "rgba(255,255,255,.6)";
      ctx.lineWidth = 0.35;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(px, py, 4 + i * 1.6 + Math.sin(time * 3 + i), 14 + i * 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  for (const e of world.enemies) {
    if (Math.abs(e.x - P.x) > 175) continue;
    const near = Math.hypot(e.x - P.x, e.y - P.y) < 44;
    if (near) {
      if (!drawCaveAlien(ctx, assets.alienWalk, sx(e.x), sy(e.y), e.dir, e.t, 1)) {
        drawTall(ctx, sx(e.x), sy(e.y), e.dir, e.t, "#000", 0);
      }
    }
    const blink = (time + e.blink) % 4 < 0.15;
    if (!blink) eyes(ctx, sx(e.x) + e.dir * 9, sy(e.y) - 11, 0.7, e.alert > 0 ? 1 : 0.75, 0.35);
  }

  if (world.chase.active) {
    if (!drawCaveAlien(ctx, assets.alienRun, sx(world.chase.x), sy(world.chase.y), 1, world.chase.t * 1.6, 1)) {
      drawTall(ctx, sx(world.chase.x), sy(world.chase.y), 1, world.chase.t * 3, "#000", 1, 2.5 + Math.sin(world.chase.t * 9));
    }
    eyes(ctx, sx(world.chase.x) + 9, sy(world.chase.y) - 11, 0.75, 1, 0.38);
    glow(ctx, sx(world.chase.x) + 9, sy(world.chase.y) - 11, 9, "255,255,255", 0.25);
  }

  for (const f of fakeEyes) {
    const a = Math.min(1, f.t * 2, (f.life - f.t) * 2) * 0.7;
    eyes(ctx, sx(f.x), sy(f.y), 0.9, a, 0.4);
  }

  if (pulseFx) {
    const r = pulseFx.t * 260;
    const a = Math.max(0, 0.45 - pulseFx.t * 0.5);
    ctx.strokeStyle = `rgba(235,240,238,${a.toFixed(2)})`;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.arc(sx(pulseFx.x), sy(pulseFx.y), r, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (world.scare.t >= 0) {
    const a = Math.max(0, 1 - world.scare.t / 0.55);
    const scx = sx(world.scare.x);
    const scy = sy(world.scare.y);
    glow(ctx, scx, scy - 11, 32, "255,255,255", 0.4 * a);
    if (!drawCaveAlien(ctx, assets.alienWalk, scx, scy, -1, 0, a)) {
      drawTall(ctx, scx, scy, -1, 0, `rgba(0,0,0,${a})`, a, 0);
    } else {
      eyes(ctx, scx - 9, scy - 11, 0.75, a, 0.38);
    }
  }
}

function drawEnding(rc: RenderContext) {
  const { ctx, endP, endT, time, assets, lidar, endCamX } = rc;
  if (!endP) return;
  const g = Math.max(0, endP.lock ? (endT - 2) / 10 : 0);

  ctx.fillStyle = "#0d0f0e";
  ctx.fillRect(0, 0, VW, VH);

  drawParallaxBackground(ctx, assets.endingBackground, endCamX, ENDING_WORLD_W);

  if (assets.endingForeground.complete && assets.endingForeground.naturalWidth > 0) {
    const fg = getEndingLayerRect(assets.endingForeground);
    ctx.drawImage(assets.endingForeground, -endCamX, fg.top, fg.width, fg.height);
  }

  const tw = 600 - endCamX;
  for (const [i, off] of [
    [0, -9],
    [1, 7],
  ] as const) {
    const gx = g > 0.2 && Math.random() < g * 0.5 ? rnd(-4, 4) * g * 3 : 0;
    const bx = tw + off + gx;
    const by = getEndingGroundY(assets.endingForeground, 600 + off);
    if (g > 0.3) {
      ctx.globalAlpha = 0.45;
      drawChild(ctx, bx + g * 2, by, i, "rgb(255,70,70)", g);
      drawChild(ctx, bx - g * 2, by, i, "rgb(70,255,200)", g);
      ctx.globalAlpha = 1;
    }
    drawChild(ctx, bx, by, i, "#0d0f0e", g);
    if (g > 0.4 && Math.random() < g * 0.3) {
      ctx.fillStyle = "rgba(140,190,140,.8)";
      ctx.fillRect(bx - 7, by - 12 + ri(12), 14, 0.6);
    }
  }

  const py = getEndingGroundY(assets.endingForeground, endP.x);
  drawMan(ctx, endP.x - endCamX, py, endP.face, endP.anim, "#0d0f0e", 1);

  if (assets.endingGrass.complete && assets.endingGrass.naturalWidth > 0) {
    const grass = getEndingLayerRect(assets.endingGrass);
    ctx.drawImage(assets.endingGrass, -endCamX, grass.top, grass.width, grass.height);
  }

  drawDust(ctx, endCamX, time);
  drawPoints(ctx, lidar, time, endCamX, 0, 3);
  drawVignette(ctx, 0.35, "120,125,122");
  if (g > 0) drawGlitch(rc, Math.min(3, g * 3));
}

function drawSubtitles(ctx: CanvasRenderingContext2D, sub: SubtitleState | null, light: boolean) {
  if (!sub) return;
  const size = sub.header ? 7.2 : 9;
  const font = sub.header ? MONO : SERIF;
  const lines = wrapText(ctx, sub.text.slice(0, Math.floor(sub.shown)), 250, size, font);
  let y = VH - 16 - lines.length * (size + 2.2);
  if (sub.header) {
    drawText(ctx, sub.header, VW / 2, y - 10, 5.4, light ? "#3d4240" : "#9aa19e", "center", 1, MONO, 0.6);
  }
  for (const l of lines) {
    drawText(ctx, l, VW / 2, y, size, light ? "#111" : "#e9ecea", "center", 1, font);
    y += size + 2.2;
  }
}

export function renderSignalFrame(rc: RenderContext): void {
  const {
    ctx,
    KS,
    time,
    state,
    stateT,
    playTime,
    introT,
    world,
    P,
    cam,
    inside,
    cont,
    logsTaken,
    pulseCd,
    sub,
    hint,
    deathMsg,
    fade,
    shake,
    flash,
    distortion,
  } = rc;

  ctx.setTransform(KS, 0, 0, KS, 0, 0);
  ctx.save();
  if (shake > 0) ctx.translate(rnd(-1, 1) * shake * 3, rnd(-1, 1) * shake * 3);

  if (state === "title") {
    cam.x = 20 + Math.sin(time * 0.05) * 20;
    cam.y = 80;
    drawOutside(rc);
    drawVignette(ctx, 0.75);
    ctx.restore();
    drawGrain(rc, 0.12);
    ctx.save();
    ctx.translate(VW / 2, 46);
    ctx.transform(1, 0, -0.22, 1, 0, 0);
    drawText(ctx, "Lost signal", 1.5, 1.5, 34, "#1d232e", "center", 1, TITLE_FONT, 2);
    drawText(ctx, "Lost signal", 0, 0, 34, "#b3421a", "center", 1, TITLE_FONT, 2);
    ctx.restore();
    drawText(ctx, "PRESS ANY BUTTON TO START", VW / 2, 136, 6.5, "#f2d4ae", "center", 1, SUB_FONT, 1.2);
    return;
  }

  if (state === "intro") {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, VW, VH);
    ctx.restore();
    drawGrain(rc, 0.06);
    const leftX = 76;
    const quoteX = 92;
    const introFont = '"BytePolice", ui-monospace, monospace';
    const yPositions = [42, 60, 80, 90, 100, 110, 120, 138];

    INTRO_LINES.forEach((line, i) => {
      const y = yPositions[i] ?? 42 + i * 14;
      const n = Math.floor(clamp((introT - line.delay) * 32, 0, line.text.length));
      if (introT < line.delay) return;

      if (line.prefix) {
        drawText(ctx, line.prefix, leftX, y, line.kind === "quote" ? 6 : 7, "#cd8f2b", "left", 1, introFont, 0.5);
      }
      if (n > 0) {
        const isQuote = line.kind === "quote";
        drawText(
          ctx,
          line.text.slice(0, n),
          isQuote ? quoteX : leftX + 10,
          y,
          isQuote ? 5.6 : 7,
          isQuote ? "#f2d4ae" : "#cd8f2b",
          "left",
          1,
          introFont,
          isQuote ? 0.5 : 0.6
        );
      }
    });
    return;
  }

  if (state === "final") {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, VW, VH);
    ctx.restore();
    drawGrain(rc, 0.1);
    const f = (t: number) => Math.max(0, Math.min(1, stateT - t));
    drawText(ctx, "The signal was never theirs.", VW / 2, 48, 15, "#eef0ee", "center", f(0.8), SERIF);
    drawText(ctx, "LAST VITAL SIGNS FROM THE EXPEDITION: DAY 61", VW / 2, 84, 5.5, "#8f9794", "center", f(3), MONO, 1);
    drawText(ctx, "DISTRESS SIGNAL SENT: DAY 409", VW / 2, 94, 5.5, "#b9a684", "center", f(4.5), MONO, 1);
    drawText(ctx, "THE END", VW / 2, 120, 7, "#eef0ee", "center", f(6.5), MONO, 3);
    const s = Math.floor(playTime);
    drawText(
      ctx,
      `TIME ${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`,
      VW / 2,
      134,
      5,
      "#5f6664",
      "center",
      f(7.5),
      MONO,
      1
    );
    if (stateT > 9 && Math.floor(time * 1.2) % 2 === 0) {
      drawText(ctx, "PRESS ANY KEY", VW / 2, 156, 5, "#5f6664", "center", 1, MONO, 1.5);
    }
    return;
  }

  if (state === "ending") {
    drawEnding(rc);
    ctx.restore();
    drawGrain(rc, 0.1);
    drawSubtitles(ctx, sub, true);
    if (hint) drawText(ctx, hint.text, VW / 2, 14, 6, "#3d4240", "center", Math.min(1, hint.t), MONO, 1);
    if (fade > 0) {
      ctx.fillStyle = `rgba(245,246,244,${fade.toFixed(2)})`;
      ctx.fillRect(0, 0, VW, VH);
    }
    return;
  }

  // play / portal
  if (inside < 1) drawOutside(rc);
  if (inside > 0) {
    ctx.globalAlpha = inside;
    drawInside(rc);
    ctx.globalAlpha = 1;
  }
  if (!P.dead) {
    const exitAlpha = state === "play" ? Math.min(1, rc.playTime / 0.25) : 1;
    const body = inside > 0.5 ? (P.hidden ? "#0a0c0c" : "#1c2120") : "#020303";
    drawMan(
      ctx,
      P.x - cam.x,
      P.y - cam.y,
      P.face,
      P.anim,
      body,
      (P.hidden ? 0.25 : 1) * exitAlpha
    );
  }
  drawOutsideGrass(rc, inside);
  ctx.restore();

  if (cont > 0 && inside > 0) drawVignette(ctx, (cont / 100) * 0.7, "70,110,80");
  drawVignette(ctx, inside > 0.5 ? 0.85 : 0.6);
  if (distortion && inside > 0.5) drawGlitch(rc, distortion);
  drawGrain(rc, inside > 0.5 ? 0.16 + distortion * 0.04 : 0.11);

  if (flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${(flash * 0.35).toFixed(2)})`;
    ctx.fillRect(0, 0, VW, VH);
  }

  if (P.dead) {
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.9, P.deadT).toFixed(2)})`;
    ctx.fillRect(0, 0, VW, VH);
    drawText(ctx, deathMsg, VW / 2, 78, 16, "#e9ecea", "center", Math.min(1, P.deadT * 1.5), SERIF);
  }

  if (state === "portal") {
    ctx.fillStyle = `rgba(245,246,244,${Math.min(1, stateT / 2).toFixed(2)})`;
    ctx.fillRect(0, 0, VW, VH);
  }

  if (inside > 0.5 && state === "play") {
    drawText(ctx, "AIR", 12, VH - 14, 5, "#7d8582", "left", 1, MONO, 1);
    ctx.fillStyle = "rgba(255,255,255,.08)";
    ctx.fillRect(26, VH - 12.4, 46, 1.6);
    ctx.fillStyle = cont > 60 ? (Math.floor(time * 4) % 2 ? "#d8c6a4" : "#e59a95") : "#dfe3e1";
    ctx.fillRect(26, VH - 12.4, 46 * (1 - cont / 100), 1.6);
    drawText(ctx, `${logsTaken} / ${LOGS.length}  RECORDINGS`, VW - 12, VH - 22, 5, "#9aa19e", "right", 1, MONO, 1);
    drawText(
      ctx,
      pulseCd > 0 ? "PULSE" : "PULSE READY",
      VW - 12,
      VH - 14,
      5,
      pulseCd > 0 ? "#353a38" : "#7d8582",
      "right",
      1,
      MONO,
      1
    );
  }

  if (state === "play" && !P.dead) {
    for (const o of [...world.levers, ...world.nodes]) {
      if (Math.abs(P.x - o.x) < 12 && Math.abs(P.y - o.y) < 16 && !o.on) {
        drawText(ctx, "E", o.x - cam.x, o.y - cam.y - 19, 6, "#e9ecea", "center", 0.55 + 0.45 * Math.sin(time * 5), MONO);
      }
    }
    if (!P.hidden) {
      for (const h of world.hides) {
        if (Math.abs(P.x - h.x) < 10 && Math.abs(P.y - h.y) < 14) {
          drawText(ctx, "E  hide", h.x - cam.x, h.y - cam.y - 24, 5.5, "#e9ecea", "center", 0.55 + 0.45 * Math.sin(time * 5), MONO);
        }
      }
    }
  }

  if (fade > 0) {
    ctx.fillStyle = `rgba(0,0,0,${fade.toFixed(2)})`;
    ctx.fillRect(0, 0, VW, VH);
  }

  drawSubtitles(ctx, sub, false);
  if (hint) {
    drawText(
      ctx,
      hint.text,
      VW / 2,
      14,
      hint.text === "RUN" ? 14 : 6,
      "#dfe3e1",
      "center",
      Math.min(1, hint.t),
      hint.text === "RUN" ? SERIF : MONO,
      hint.text === "RUN" ? 6 : 1
    );
  }
}
