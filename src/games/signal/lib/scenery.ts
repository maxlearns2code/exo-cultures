import { MH, MW, OS, SIGNAL_ASSET_PATHS, TS, VH } from "./constants";
import type { ForegroundMask, SignalAssets, SignalScenery } from "./types";

function loadImg(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

export function loadSignalAssets(): SignalAssets {
  return {
    background: loadImg(SIGNAL_ASSET_PATHS.background),
    foregroundWalking: loadImg(SIGNAL_ASSET_PATHS.foregroundWalking),
    foregroundGrass: loadImg(SIGNAL_ASSET_PATHS.foregroundGrass),
    caveGround: loadImg(SIGNAL_ASSET_PATHS.caveGround),
    caveRoof: loadImg(SIGNAL_ASSET_PATHS.caveRoof),
    caveWall: loadImg(SIGNAL_ASSET_PATHS.caveWall),
    caveDoor: loadImg(SIGNAL_ASSET_PATHS.caveDoor),
    box: loadImg(SIGNAL_ASSET_PATHS.box),
    boxOpen: loadImg(SIGNAL_ASSET_PATHS.boxOpen),
    virus: loadImg(SIGNAL_ASSET_PATHS.virus),
    caveVirus: loadImg(SIGNAL_ASSET_PATHS.caveVirus),
    building: loadImg(SIGNAL_ASSET_PATHS.building),
    spaceship: loadImg(SIGNAL_ASSET_PATHS.spaceship),
    flower: loadImg(SIGNAL_ASSET_PATHS.flower),
    endingBackground: loadImg(SIGNAL_ASSET_PATHS.endingBackground),
    endingForeground: loadImg(SIGNAL_ASSET_PATHS.endingForeground),
    endingGrass: loadImg(SIGNAL_ASSET_PATHS.endingGrass),
    alienRun: SIGNAL_ASSET_PATHS.alienRun.map(loadImg),
    alienWalk: SIGNAL_ASSET_PATHS.alienWalk.map(loadImg),
    portalFrames: SIGNAL_ASSET_PATHS.portalFrames.map(loadImg),
  };
}

export function getForegroundRect(img: HTMLImageElement, camY = 0) {
  const width = 90 * TS;
  const height = width * (img.naturalHeight / img.naturalWidth);
  const top = Math.round(20 * TS - height * 0.62) - camY;
  return { width, height, top };
}

export const ENDING_WORLD_W = 640;

export function getEndingLayerRect(img: HTMLImageElement) {
  const width = ENDING_WORLD_W;
  const height = width * (img.naturalHeight / img.naturalWidth);
  const top = VH - height;
  return { width, height, top };
}

let cachedEndingGroundY: Float32Array | null = null;
let cachedEndingGroundImg: HTMLImageElement | null = null;

export function getEndingGroundY(img: HTMLImageElement, worldX: number): number {
  if (!img.complete || img.naturalWidth <= 0) return 150;
  if (!cachedEndingGroundY || cachedEndingGroundImg !== img) {
    const { width, height, top } = getEndingLayerRect(img);
    const c = document.createElement("canvas");
    c.width = width;
    c.height = VH;
    const g = c.getContext("2d");
    if (!g) return 150;
    g.drawImage(img, 0, top, width, height);
    const pixels = g.getImageData(0, 0, width, VH).data;
    const ys = new Float32Array(width);
    for (let x = 0; x < width; x++) {
      let found = 150;
      for (let y = 0; y < VH; y++) {
        if (pixels[(y * width + x) * 4 + 3] > 128) {
          found = y + 1;
          break;
        }
      }
      ys[x] = found;
    }
    cachedEndingGroundY = ys;
    cachedEndingGroundImg = img;
  }
  const ix = Math.max(0, Math.min(cachedEndingGroundY.length - 1, Math.round(worldX)));
  return cachedEndingGroundY[ix];
}

export function buildForegroundMask(img: HTMLImageElement): ForegroundMask | null {
  if (!img.complete || img.naturalWidth <= 0) return null;
  const { width, height: fgH, top: fgTop } = getForegroundRect(img);
  const height = 310;

  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const g = c.getContext("2d");
  if (!g) return null;

  g.drawImage(img, 0, fgTop, width, fgH);
  const pixels = g.getImageData(0, 0, width, height).data;
  const data = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    // Ignore the top overhang vines/arch (y < 90) so player isn't blocked at spawn
    const y = Math.floor(i / width);
    if (y >= 90 && pixels[i * 4 + 3] > 128) {
      data[i] = 1;
    }
  }
  // Strip thin decorative grass blades (< 9px wide) so the player walks smoothly across grass
  const filtered = new Uint8Array(data);
  for (let y = 90; y < height; y++) {
    const row = y * width;
    for (let x = 4; x < width - 4; x++) {
      if (data[row + x] === 1 && data[row + x - 4] === 0 && data[row + x + 4] === 0) {
        filtered[row + x] = 0;
      }
    }
  }
  return { width, height, data: filtered };
}

export function isForegroundSolid(mask: ForegroundMask, x: number, y: number): boolean {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0) return true;
  if (ix >= mask.width || iy < 0 || iy >= mask.height) return false;
  return mask.data[iy * mask.width + ix] === 1;
}

export function getCaveGroundRect(camX = 0, camY = 0) {
  return {
    left: 90 * TS - camX - 1,
    top: -camY - 1.5,
    width: (MW - 90) * TS + 1,
    height: MH * TS,
  };
}

function buildCaveMask(img: HTMLImageElement, offsetY = 0): ForegroundMask | null {
  if (!img.complete || img.naturalWidth <= 0) return null;
  const width = (MW - 90) * TS;
  const height = MH * TS;

  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const g = c.getContext("2d");
  if (!g) return null;

  g.drawImage(img, 0, offsetY, width, height);
  const pixels = g.getImageData(0, 0, width, height).data;
  const data = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    if (pixels[i * 4 + 3] > 128) {
      data[i] = 1;
    }
  }
  return { width, height, data };
}

export function buildCaveGroundMask(img: HTMLImageElement): ForegroundMask | null {
  return buildCaveMask(img, -1.5);
}

export function buildCaveRoofMask(img: HTMLImageElement): ForegroundMask | null {
  return buildCaveMask(img, 0);
}

export function isCaveGroundSolid(mask: ForegroundMask, x: number, y: number): boolean {
  const mx = Math.floor(x - 90 * TS);
  const my = Math.floor(y);
  if (mx < 0 || my < 0 || mx >= mask.width || my >= mask.height) return false;
  return mask.data[my * mask.width + mx] === 1;
}

function seeded(s: number) {
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function branches(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  ang: number,
  len: number,
  w: number,
  depth: number,
  R: (a: number, b: number) => number
) {
  const n = depth >= 2 ? 3 : 2;
  for (let k = 0; k < n; k++) {
    const a = ang + R(-0.85, 0.85);
    const l = len * R(0.6, 1);
    const mx = x + Math.cos(a) * l * 0.5 + R(-2, 2);
    const my = y + Math.sin(a) * l * 0.5 + R(-2, 2);
    const ex = x + Math.cos(a) * l;
    const ey = y + Math.sin(a) * l;
    g.lineWidth = Math.max(0.25, w);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(mx, my, ex, ey);
    g.stroke();
    if (depth > 0) {
      branches(g, ex, ey, a, l * 0.62, w * 0.58, depth - 1, R);
    } else if (R(0, 1) < 0.55) {
      g.lineWidth = 0.22;
      g.beginPath();
      g.moveTo(ex, ey);
      g.quadraticCurveTo(ex + R(-1, 1), ey + 4, ex + R(-1.5, 1.5), ey + R(5, 16));
      g.stroke();
    }
  }
}

function drawTree(
  g: CanvasRenderingContext2D,
  x: number,
  base: number,
  h: number,
  w: number,
  R: (a: number, b: number) => number
) {
  const lean = R(-0.12, 0.12);
  const topX = x + lean * h;
  const topY = base - h * 0.62;
  g.beginPath();
  g.moveTo(x - w, base + 3);
  g.quadraticCurveTo(x - w * 0.5 + lean * h * 0.3, base - h * 0.3, topX - w * 0.22, topY);
  g.lineTo(topX + w * 0.22, topY);
  g.quadraticCurveTo(x + w * 0.5 + lean * h * 0.3, base - h * 0.3, x + w, base + 3);
  g.closePath();
  g.fill();

  g.beginPath();
  g.moveTo(x - w * 2.4, base + 3);
  g.quadraticCurveTo(x - w * 0.9, base - w * 1.2, x, base - w * 1.6);
  g.quadraticCurveTo(x + w * 0.9, base - w * 1.2, x + w * 2.4, base + 3);
  g.fill();

  branches(g, topX, topY, -Math.PI / 2 + lean, h * 0.42, w * 0.55, 3, R);
}

interface LayerOptions {
  count: number;
  hMin?: number;
  hMax: number;
  col: string;
  base: number;
  thick: number;
  blur?: number;
  seed?: number;
  even?: boolean;
}

function makeLayer(widthU: number, o: LayerOptions): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = widthU * OS;
  c.height = VH * OS;
  const g = c.getContext("2d");
  if (!g) return c;

  g.scale(OS, OS);
  g.fillStyle = g.strokeStyle = o.col;
  g.lineCap = "round";
  g.lineJoin = "round";

  const R0 = seeded(o.seed || 11);
  const R = (a: number, b: number) => a + R0() * (b - a);
  const hMin = o.hMin ?? o.hMax * 0.5;

  for (let i = 0; i < o.count; i++) {
    if (o.even) {
      const Rs = seeded(99);
      const Rt = (a: number, b: number) => a + Rs() * (b - a);
      drawTree(g, ((i + 0.5) * widthU) / o.count, o.base, o.hMax, o.thick, Rt);
    } else {
      drawTree(g, R(0, widthU), o.base, R(hMin, o.hMax), R(o.thick * 0.6, o.thick), R);
    }
  }

  g.beginPath();
  g.moveTo(0, VH);
  for (let x = 0; x <= widthU; x += 3) {
    g.lineTo(x, o.base + Math.sin(x * 0.05 + (o.seed || 0)) * 1.5 + R(-0.6, 0.6));
  }
  g.lineTo(widthU, VH);
  g.closePath();
  g.fill();

  if (!o.blur) return c;

  const b = document.createElement("canvas");
  b.width = c.width;
  b.height = c.height;
  const bg = b.getContext("2d");
  if (bg) {
    bg.filter = `blur(${o.blur * OS}px)`;
    bg.drawImage(c, 0, 0);
  }
  return b;
}

export function buildScenery(ctx: CanvasRenderingContext2D): SignalScenery {
  const layers = [
    {
      c: makeLayer(1300, {
        count: 70,
        hMin: 50,
        hMax: 120,
        col: "#8b928f",
        base: 146,
        thick: 2.2,
        blur: 2.2,
        seed: 3,
      }),
      par: 0.18,
    },
    {
      c: makeLayer(1900, {
        count: 55,
        hMin: 60,
        hMax: 150,
        col: "#59605d",
        base: 156,
        thick: 3.4,
        blur: 1.1,
        seed: 8,
      }),
      par: 0.42,
    },
    {
      c: makeLayer(2500, {
        count: 40,
        hMin: 90,
        hMax: 190,
        col: "#262a29",
        base: 168,
        thick: 5,
        blur: 0.4,
        seed: 21,
      }),
      par: 0.7,
    },
  ];

  const n = document.createElement("canvas");
  n.width = n.height = 220;
  const ng = n.getContext("2d");
  let grain: CanvasPattern | null = null;
  if (ng) {
    const id = ng.createImageData(220, 220);
    for (let i = 0; i < id.data.length; i += 4) {
      const v = Math.random() * 255;
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
      id.data[i + 3] = 255;
    }
    ng.putImageData(id, 0, 0);
    grain = ctx.createPattern(n, "repeat");
  }

  return { layers, grain };
}
