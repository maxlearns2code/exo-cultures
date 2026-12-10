import { GROUND_Y, INTRO_2D_ASSET_PATHS, SHIP_X, VIRTUAL_HEIGHT, WARNING_BOARD_SIZE } from "./constants";
import { getLandmarkMetrics } from "./simulation";
import { Intro2DAssets, Intro2DState } from "./types";

function loadImg(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

/** Preloads all 2D pixel-art images required for Part 1. */
export function loadIntro2DAssets(): Intro2DAssets {
  return {
    sky: loadImg(INTRO_2D_ASSET_PATHS.sky),
    ridges: loadImg(INTRO_2D_ASSET_PATHS.ridges),
    ground: loadImg(INTRO_2D_ASSET_PATHS.ground),
    ship: loadImg(INTRO_2D_ASSET_PATHS.ship),
    building: loadImg(INTRO_2D_ASSET_PATHS.building),
    explorer: loadImg(INTRO_2D_ASSET_PATHS.explorer),
    board: loadImg(INTRO_2D_ASSET_PATHS.board),
  };
}

function drawThrusterPlume(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  length: number,
  angle: number,
  power: number,
  time: number,
  seed: number
) {
  if (power <= 0.02 || length <= 2) return;
  const flicker = 0.82 + 0.34 * Math.sin(time * 48 + seed) * Math.cos(time * 31 + seed * 1.7);
  const len = length * power * flicker;
  const w = width * (0.75 + 0.25 * power);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Outer amber/orange exhaust flame
  ctx.fillStyle = `rgba(249, 115, 22, ${0.58 * power})`;
  ctx.beginPath();
  ctx.moveTo(-w * 0.65, 0);
  ctx.lineTo(0, len);
  ctx.lineTo(w * 0.65, 0);
  ctx.closePath();
  ctx.fill();

  // Mid bright gold flame
  ctx.fillStyle = `rgba(250, 204, 21, ${0.82 * power})`;
  ctx.beginPath();
  ctx.moveTo(-w * 0.4, 0);
  ctx.lineTo(0, len * 0.72);
  ctx.lineTo(w * 0.4, 0);
  ctx.closePath();
  ctx.fill();

  // Inner hot white-cyan plasma core
  ctx.fillStyle = `rgba(224, 242, 254, ${0.95 * power})`;
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, 0);
  ctx.lineTo(0, len * 0.42);
  ctx.lineTo(w * 0.2, 0);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/** Renders the parallax volcanic world, descending/landed spaceship, flower, explorer, and particles. */
function drawBoardPrompt(ctx: CanvasRenderingContext2D, boardX: number, label: string) {
  ctx.save();
  ctx.font = '8px "Press Start 2P", ui-monospace, monospace';
  const textW = ctx.measureText(label).width;
  const padX = 8;
  const boxW = Math.round(textW + padX * 2);
  const boxH = 18;
  const boxX = Math.round(boardX - boxW * 0.5);
  const boxY = GROUND_Y - WARNING_BOARD_SIZE - boxH - 14;
  ctx.fillStyle = "rgba(10, 12, 12, 0.94)";
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = "rgba(245, 158, 11, 0.9)";
  ctx.lineWidth = 1;
  ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);
  ctx.fillStyle = "#f59e0b";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, Math.round(boardX), Math.round(boxY + boxH * 0.5) + 1);
  ctx.restore();
}

export function renderIntro2D(
  ctx: CanvasRenderingContext2D,
  state: Intro2DState,
  assets: Intro2DAssets,
  viewW: number,
  entered: boolean,
  viewH = VIRTUAL_HEIGHT,
  boardPrompt?: string
) {
  const { shipW, shipH, bldgW, bldgH, buildingX, boardX, doorCenterX, doorCenterY } = getLandmarkMetrics(assets);
  const pulseBeacon = 0.55 + 0.45 * Math.sin(state.time * 3.1);
  const shakeX = state.shakeAmount > 0.05 ? Math.round((Math.random() - 0.5) * 2 * state.shakeAmount) : 0;
  const shakeY = state.shakeAmount > 0.05 ? Math.round((Math.random() - 0.5) * 2 * state.shakeAmount) : 0;
  const offsetY = Math.round((viewH - VIRTUAL_HEIGHT) * 0.5);

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#0a0d11";
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(shakeX, shakeY + offsetY);

  // 1. Parallax Sky (0.08x scroll)
  if (assets.sky.complete && assets.sky.naturalWidth > 0) {
    const skyH = VIRTUAL_HEIGHT;
    const skyW = Math.round((assets.sky.naturalWidth / assets.sky.naturalHeight) * skyH);
    const scroll = ((state.cameraX * 0.08) % skyW + skyW) % skyW;
    for (let x = -scroll; x < viewW; x += skyW) {
      ctx.drawImage(assets.sky, Math.round(x), 0, skyW, skyH);
    }
  }

  // 2. Parallax Volcanic Ridges + Integrated Ørgäæ Alien (0.30x scroll)
  if (assets.ridges.complete && assets.ridges.naturalWidth > 0) {
    const rScale = 0.72;
    const rW = Math.round(assets.ridges.naturalWidth * rScale);
    const rH = Math.round(assets.ridges.naturalHeight * rScale);
    const rY = GROUND_Y - Math.round(rH * 0.72);
    const scroll = ((state.cameraX * 0.30) % rW + rW) % rW;
    for (let x = -scroll; x < viewW; x += rW) {
      ctx.drawImage(assets.ridges, Math.round(x), rY, rW, rH);
    }
  }

  // 3. World Space Landmarks (1.0x scroll)
  ctx.save();
  ctx.translate(-Math.round(state.cameraX), 0);

  // 3a. Descending / Landed Spaceship
  if (assets.ship.complete && assets.ship.naturalWidth > 0) {
    const sx = SHIP_X + state.shipOffsetX;
    const sy = GROUND_Y - shipH + 6 + state.shipOffsetY;
    const cx = sx + shipW * 0.5;
    const cy = sy + shipH * 0.5;

    // Ground exhaust illumination as thrusters near the volcanic pad
    if (state.thrusterPower > 0.02 && state.shipOffsetY > -260) {
      const proximity = Math.max(0, 1 + state.shipOffsetY / 260);
      const washRadius = 90 + 75 * proximity;
      const washAlpha = 0.42 * state.thrusterPower * proximity;
      const wash = ctx.createRadialGradient(cx, GROUND_Y, 6, cx, GROUND_Y, washRadius);
      wash.addColorStop(0, `rgba(251, 191, 36, ${washAlpha})`);
      wash.addColorStop(0.5, `rgba(249, 115, 22, ${washAlpha * 0.55})`);
      wash.addColorStop(1, "rgba(249, 115, 22, 0)");
      ctx.fillStyle = wash;
      ctx.fillRect(cx - washRadius, GROUND_Y - 56, washRadius * 2, 72);
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.shipTilt);

    // Dual belly VTOL landing thrusters + rear braking thruster
    if (state.thrusterPower > 0.02) {
      drawThrusterPlume(ctx, -shipW * 0.24, shipH * 0.37, 26, 68, 0, state.thrusterPower, state.time, 0.3);
      drawThrusterPlume(ctx, shipW * 0.24, shipH * 0.37, 24, 64, 0, state.thrusterPower, state.time, 2.1);
      drawThrusterPlume(ctx, -shipW * 0.49, shipH * 0.02, 18, 48, Math.PI * 0.5, state.thrusterPower * 0.75, state.time, 4.2);
    }

    ctx.drawImage(assets.ship, -shipW * 0.5, -shipH * 0.5, shipW, shipH);

    // Warm amber hatch glow once landed (and ramping in during settle)
    const hatchLightScale =
      state.landingPhase === "landed"
        ? 1
        : state.landingPhase === "settling"
        ? Math.max(0, 1 - state.thrusterPower)
        : 0;
    if (hatchLightScale > 0.05) {
      const hatchX = shipW * 0.10;
      const hatchY = shipH * 0.26;
      const hatchPulse = (0.24 + 0.08 * Math.sin(state.time * 4.5)) * hatchLightScale;
      const hGrad = ctx.createRadialGradient(hatchX, hatchY, 4, hatchX + 20, hatchY + 38, 84);
      hGrad.addColorStop(0, `rgba(251, 191, 36, ${hatchPulse})`);
      hGrad.addColorStop(1, "rgba(217, 119, 6, 0)");
      ctx.fillStyle = hGrad;
      ctx.fillRect(hatchX - 60, hatchY - 40, 170, 120);
    }

    if (Math.sin(state.time * (state.landingPhase === "landed" ? 4.2 : 11.0)) > 0.15) {
      ctx.fillStyle = "rgba(239, 68, 68, 0.9)";
      ctx.beginPath();
      ctx.arc(shipW * 0.06, -shipH * 0.47, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // 3b. Tall Mountain Rock & Cave Entrance with Green Halo
  if (assets.building.complete && assets.building.naturalWidth > 0) {
    const by = GROUND_Y - bldgH + 5;
    ctx.drawImage(assets.building, buildingX, by, bldgW, bldgH);

    const entranceHalo = ctx.createRadialGradient(
      doorCenterX,
      doorCenterY,
      8,
      doorCenterX,
      doorCenterY,
      175 + 25 * pulseBeacon
    );
    entranceHalo.addColorStop(0, `rgba(187, 247, 208, ${0.42 + 0.18 * pulseBeacon})`);
    entranceHalo.addColorStop(0.35, `rgba(74, 222, 128, ${0.24 + 0.1 * pulseBeacon})`);
    entranceHalo.addColorStop(1, "rgba(34, 197, 94, 0)");
    ctx.fillStyle = entranceHalo;
    ctx.fillRect(doorCenterX - 200, doorCenterY - 190, 400, 260);
  }

  // 3c. Foreground Walkable Ground Strip
  if (assets.ground.complete && assets.ground.naturalWidth > 0) {
    const gScale = 0.48;
    const gW = Math.round(assets.ground.naturalWidth * gScale);
    const gH = Math.round(assets.ground.naturalHeight * gScale);
    const gY = GROUND_Y - Math.round(32 * gScale);
    const startTile = Math.floor(state.cameraX / gW) * gW;
    for (let gx = startTile; gx < state.cameraX + viewW + gW; gx += gW) {
      ctx.drawImage(assets.ground, gx, gY, gW, gH);
    }
  }

  // 3c-2. Warning Board at building entrance
  if (assets.board.complete && assets.board.naturalWidth > 0) {
    ctx.drawImage(
      assets.board,
      boardX - WARNING_BOARD_SIZE * 0.5,
      GROUND_Y - WARNING_BOARD_SIZE + 4,
      WARNING_BOARD_SIZE,
      WARNING_BOARD_SIZE
    );
  }
  if (boardPrompt) {
    drawBoardPrompt(ctx, boardX, boardPrompt);
  }

  // 3d. Human Explorer Sprite (hidden inside cockpit until spaceship lands or after boarding to leave)
  if (
    state.landingPhase === "landed" &&
    !state.shipDeparting &&
    assets.explorer.complete &&
    assets.explorer.naturalWidth > 0
  ) {
    const ew = assets.explorer.naturalWidth / 5;
    const eh = assets.explorer.naturalHeight;
    const drawEH = 76;
    const drawEW = Math.round((ew / eh) * drawEH);

    let frameIdx = 0;
    const isMoving = state.introStepTimer > 0 || (state.grounded && Math.abs(state.vx) > 25);
    if (!state.grounded && state.introStepTimer <= 0) {
      frameIdx = 1;
    } else if (isMoving) {
      frameIdx = 1 + (Math.floor(state.runDist / 28) % 4);
    }

    ctx.save();
    if (entered) {
      ctx.globalAlpha = Math.max(0.15, 1 - (state.px - (doorCenterX - 35)) / 40);
    }
    ctx.translate(Math.round(state.px), Math.round(state.py));
    ctx.scale(state.facing, 1);

    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 1, 13, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(
      assets.explorer,
      frameIdx * ew,
      0,
      ew,
      eh,
      -Math.round(drawEW / 2),
      -drawEH + 4,
      drawEW,
      drawEH
    );
    ctx.restore();
  }

  // 3f. Atmospheric volcanic ash / spore motes
  for (let i = 0; i < state.motes.length; i++) {
    const m = state.motes[i];
    if (m.x < state.cameraX - 20 || m.x > state.cameraX + viewW + 20) continue;
    ctx.globalAlpha = m.alpha;
    ctx.fillStyle = m.color;
    ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
  ctx.restore();
}
