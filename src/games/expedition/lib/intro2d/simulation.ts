import {
  BUILDING_DRAW_HEIGHT,
  GROUND_Y,
  RAMP_END_X,
  RAMP_START_X,
  SHIP_DRAW_HEIGHT,
  SHIP_X,
  WARNING_BOARD_OFFSET_X,
  WARNING_BOARD_TRIGGER_DIST,
  WORLD_WIDTH,
} from "./constants";
import intro2dContent from "../../data/intro2dContent.json";
import { DustMote, Intro2DAssets, Intro2DInput, Intro2DState, Intro2DTelemetry } from "./types";

const LANDING_DESCENT_DURATION = 2.05;
const LANDING_SETTLE_DURATION = 0.55;

function createDustMotes(): DustMote[] {
  return Array.from({ length: 58 }, (_, i) => ({
    x: Math.random() * WORLD_WIDTH,
    y: 80 + Math.random() * (GROUND_Y - 90),
    vx: -12 - Math.random() * 18,
    vy: -4 + Math.random() * 8,
    size: i % 5 === 0 ? 3 : 2,
    alpha: 0.2 + Math.random() * 0.45,
    color: i % 9 === 0 ? "#86efac" : "#94a3b8",
  }));
}

/** Creates initial world state for Part 1 (orbital descent) or Part 3 (returning to ship). */
export function createInitialIntro2DState(mode: "intro" | "return" = "intro"): Intro2DState {
  const isReturn = mode === "return";
  return {
    px: isReturn ? WORLD_WIDTH - 240 : RAMP_START_X,
    py: isReturn ? GROUND_Y : GROUND_Y - 26,
    vx: 0,
    vy: 0,
    grounded: isReturn,
    landingPhase: isReturn ? "landed" : "descending",
    landingElapsed: 0,
    landedElapsed: 0,
    shipOffsetX: isReturn ? 0 : -110,
    shipOffsetY: isReturn ? 0 : -360,
    shipTilt: isReturn ? 0 : -0.14,
    thrusterPower: isReturn ? 0 : 0.75,
    shakeAmount: isReturn ? 0 : 0.8,
    touchdownTriggered: isReturn,
    hasLeftShip: isReturn,
    shipDeparting: false,
    departElapsed: 0,
    introStepTimer: isReturn ? 0 : 0.75,
    facing: isReturn ? -1 : 1,
    runDist: 0,
    lastStepFrame: -1,
    cameraX: isReturn ? Math.max(0, WORLD_WIDTH - 960) : 0,
    time: 0,
    motes: createDustMotes(),
  };
}

/** Computes scaled world dimensions and doorway anchor from loaded landmark sprites. */
export function getLandmarkMetrics(assets: Intro2DAssets) {
  const shipW = assets.ship.naturalWidth
    ? Math.round((assets.ship.naturalWidth / assets.ship.naturalHeight) * SHIP_DRAW_HEIGHT)
    : 351;
  const bldgW = assets.building.naturalWidth
    ? Math.round((assets.building.naturalWidth / assets.building.naturalHeight) * BUILDING_DRAW_HEIGHT)
    : 453;
  const buildingX = WORLD_WIDTH - bldgW;
  const boardX = buildingX + WARNING_BOARD_OFFSET_X;
  const doorCenterX = buildingX + bldgW * 0.62;
  const doorCenterY = GROUND_Y - 46;
  return { shipW, shipH: SHIP_DRAW_HEIGHT, bldgW, bldgH: BUILDING_DRAW_HEIGHT, buildingX, boardX, doorCenterX, doorCenterY };
}

function spawnBurst(motes: DustMote[], x: number, y: number, color: string, count: number) {
  for (let i = 0; i < count; i++) {
    motes.push({
      x: x + (Math.random() - 0.5) * 18,
      y: y - Math.random() * 10,
      vx: (Math.random() - 0.5) * 42,
      vy: -16 - Math.random() * 32,
      size: 2,
      alpha: 0.75,
      color,
    });
  }
  if (motes.length > 95) {
    motes.splice(0, motes.length - 95);
  }
}

function spawnGroundShockwave(motes: DustMote[], centerX: number, y: number, spread: number, count: number) {
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    motes.push({
      x: centerX + (Math.random() - 0.5) * spread,
      y: y - Math.random() * 6,
      vx: side * (45 + Math.random() * 110),
      vy: -8 - Math.random() * 28,
      size: i % 3 === 0 ? 3 : 2,
      alpha: 0.78,
      color: i % 5 === 0 ? "#fbbf24" : i % 2 === 0 ? "#94a3b8" : "#64748b",
    });
  }
  if (motes.length > 130) {
    motes.splice(0, motes.length - 130);
  }
}

export interface StepCallbacks {
  onFootstep: () => void;
  onEnterDoor: () => void;
  onTouchdown?: () => void;
  onBoardShip?: () => void;
  onShipDeparted?: () => void;
}

/** Advances Part 1 landing sequence, physics, camera, flowers, and dust motes by `dt` seconds. */
export function stepIntro2D(
  state: Intro2DState,
  assets: Intro2DAssets,
  input: Intro2DInput,
  dt: number,
  viewW: number,
  entered: boolean,
  callbacks: StepCallbacks,
  isReturnMode = false
): Intro2DTelemetry {
  state.time += dt;
  const { shipW, buildingX, boardX, doorCenterX } = getLandmarkMetrics(assets);

  if (state.landingPhase !== "landed" && !entered) {
    state.landingElapsed += dt;

    if (state.landingElapsed < LANDING_DESCENT_DURATION) {
      state.landingPhase = "descending";
      const p = state.landingElapsed / LANDING_DESCENT_DURATION;
      const ease = 1 - Math.pow(1 - p, 2.6);

      state.shipOffsetX = -110 * Math.pow(1 - p, 2.0);
      state.shipOffsetY = -360 * (1 - ease);
      state.shipTilt = -0.14 * Math.pow(1 - p, 2.2);
      state.thrusterPower = 0.65 + 0.35 * Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5);
      state.shakeAmount = p > 0.55 ? (p - 0.55) * 4.2 : 0.65;

      // Kick up volcanic dust & sparks as thruster wash hits the ground
      if (p > 0.52 && Math.random() < 0.75) {
        spawnGroundShockwave(
          state.motes,
          SHIP_X + state.shipOffsetX + shipW * 0.48,
          GROUND_Y,
          shipW * 0.45,
          3
        );
      }
    } else {
      state.landingPhase = "settling";
      if (!state.touchdownTriggered) {
        state.touchdownTriggered = true;
        state.shakeAmount = 6.5;
        spawnGroundShockwave(state.motes, SHIP_X + shipW * 0.48, GROUND_Y, shipW * 0.55, 22);
        callbacks.onTouchdown?.();
      }

      const sp = Math.min(1, (state.landingElapsed - LANDING_DESCENT_DURATION) / LANDING_SETTLE_DURATION);
      state.shipOffsetX = 0;
      state.shipOffsetY = Math.sin(sp * Math.PI) * 5 * (1 - sp);
      state.shipTilt = 0;
      state.thrusterPower = Math.max(0, 1 - sp * 3.2);
      state.shakeAmount = 6.5 * Math.pow(1 - sp, 2);

      if (sp >= 1) {
        state.landingPhase = "landed";
        state.landedElapsed = 0;
        state.shipOffsetY = 0;
        state.thrusterPower = 0;
        state.shakeAmount = 0;
      }
    }
  } else if (state.shipDeparting) {
    state.departElapsed += dt;
    if (state.departElapsed < 0.45) {
      const p = state.departElapsed / 0.45;
      state.thrusterPower = p * 0.95;
      state.shakeAmount = p * 3.5;
      if (Math.random() < 0.75) {
        spawnGroundShockwave(state.motes, SHIP_X + shipW * 0.48, GROUND_Y, shipW * 0.5, 3);
      }
    } else {
      const p = Math.min(1, (state.departElapsed - 0.45) / 1.9);
      const ease = Math.pow(p, 2.0);
      state.shipOffsetY = -440 * ease;
      state.shipOffsetX = -95 * ease;
      state.shipTilt = -0.16 * p;
      state.thrusterPower = 1.0;
      state.shakeAmount = Math.max(0.3, 3.5 * (1 - p));
      if (p < 0.35 && Math.random() < 0.6) {
        spawnGroundShockwave(state.motes, SHIP_X + shipW * 0.48, GROUND_Y, shipW * 0.45, 2);
      }
      if (p >= 1) {
        callbacks.onShipDeparted?.();
      }
    }
  } else if (state.introStepTimer > 0 && !entered) {
    state.introStepTimer = Math.max(0, state.introStepTimer - dt);
    const progress = 1 - state.introStepTimer / 0.75;
    state.px = RAMP_START_X + (RAMP_END_X - RAMP_START_X) * progress;
    state.py = GROUND_Y - 26 * (1 - progress);
    state.facing = 1;
    state.runDist += 140 * dt;
    if (state.introStepTimer === 0) {
      state.grounded = true;
      state.py = GROUND_Y;
    }
  } else if (!entered) {
    const dir = (input.moveRight ? 1 : 0) - (input.moveLeft ? 1 : 0);
    const maxSpeed = input.sprint ? 310 : 225;
    const accel = state.grounded ? 1600 : 950;

    if (dir !== 0) {
      state.facing = dir > 0 ? 1 : -1;
      state.vx += dir * accel * dt;
      if (Math.abs(state.vx) > maxSpeed) state.vx = dir * maxSpeed;
    } else {
      const friction = state.grounded ? 1500 : 250;
      if (Math.abs(state.vx) <= friction * dt) state.vx = 0;
      else state.vx -= Math.sign(state.vx) * friction * dt;
    }

    state.vy += 1180 * dt;
    state.px += state.vx * dt;
    state.py += state.vy * dt;

    const onRamp = state.px >= RAMP_START_X - 10 && state.px <= RAMP_END_X;
    const rampFloorY = onRamp
      ? GROUND_Y - 24 * (1 - Math.max(0, Math.min(1, (state.px - RAMP_START_X) / (RAMP_END_X - RAMP_START_X))))
      : GROUND_Y;

    if (state.py >= rampFloorY) {
      if (!state.grounded && state.vy > 180) {
        spawnBurst(state.motes, state.px, rampFloorY, "#64748b", 4);
        callbacks.onFootstep();
      }
      state.py = rampFloorY;
      state.vy = 0;
      state.grounded = true;
    } else {
      state.grounded = false;
    }

    state.px = Math.max(SHIP_X + 50, Math.min(doorCenterX + 8, state.px));

    if (state.grounded && Math.abs(state.vx) > 20) {
      state.runDist += Math.abs(state.vx) * dt;
      const stepIdx = Math.floor(state.runDist / 56);
      if (stepIdx !== state.lastStepFrame) {
        state.lastStepFrame = stepIdx;
        callbacks.onFootstep();
        if (Math.random() < 0.65) {
          spawnBurst(state.motes, state.px - state.facing * 8, state.py, "#475569", 2);
        }
      }
    }
  } else {
    state.px += (doorCenterX - state.px) * Math.min(1, dt * 6);
    state.py = GROUND_Y;
  }

  const maxCamX = Math.max(0, WORLD_WIDTH - viewW);
  const targetCamX = Math.max(0, Math.min(maxCamX, state.px - viewW * 0.34));
  state.cameraX = Math.max(0, Math.min(maxCamX, state.cameraX + (targetCamX - state.cameraX) * Math.min(1, dt * 7.5)));

  if (state.landingPhase === "landed" && state.introStepTimer === 0 && state.px > RAMP_END_X + 75) {
    state.hasLeftShip = true;
  }

  const nearShip =
    state.hasLeftShip &&
    !state.shipDeparting &&
    !entered &&
    state.px <= RAMP_START_X + 18;

  if (nearShip) {
    state.shipDeparting = true;
    state.departElapsed = 0;
    callbacks.onBoardShip?.();
  }

  const distToDoor = Math.max(0, doorCenterX - state.px);
  const nearDoorway = !isReturnMode && distToDoor < 78 && !state.shipDeparting;
  if (nearDoorway && !entered) {
    if (distToDoor < 24 || (input.interact && Math.abs(state.vx) < 250 && distToDoor < 64 && state.px > buildingX + 60)) {
      callbacks.onEnterDoor();
    }
  }

  for (let i = 0; i < state.motes.length; i++) {
    const m = state.motes[i];
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.x < 0) m.x = WORLD_WIDTH;
    if (m.x > WORLD_WIDTH) m.x = 0;
    if (m.y < 30 || m.y > GROUND_Y + 4) {
      m.y = 80 + Math.random() * (GROUND_Y - 100);
    }
  }

  if (state.landingPhase === "landed" && !state.shipDeparting && !entered) {
    state.landedElapsed += dt;
  }

  let statusBanner: string | undefined;
  let statusLines: string[] = [];
  if (!entered) {
    if (state.shipDeparting) {
      statusLines = [intro2dContent.status.shipDeparting];
    } else if (state.landingPhase === "landed") {
      if (isReturnMode) {
        statusLines.push(...intro2dContent.status.returnMode);
      } else {
        statusLines.push(intro2dContent.status.introLanded[0]);
        if (state.landedElapsed >= 2.0) {
          statusLines.push(intro2dContent.status.introLanded[1]);
        }
        if (state.landedElapsed >= 4.2) {
          statusLines.push(intro2dContent.status.introLanded[2]);
        }
      }
      statusBanner = statusLines[statusLines.length - 1];
    }
  }

  const nearBoard =
    !isReturnMode &&
    state.landingPhase === "landed" &&
    !state.shipDeparting &&
    !entered &&
    Math.abs(state.px - boardX) < WARNING_BOARD_TRIGGER_DIST;

  return {
    distanceMeters: Math.max(0, Math.round(distToDoor / 9.5)),
    signalStrength: Math.min(100, Math.max(6, Math.round(100 - (distToDoor / (doorCenterX - RAMP_START_X)) * 94))),
    nearDoorway,
    nearBoard,
    nearShip,
    shipDeparting: state.shipDeparting,
    statusBanner,
    statusLines,
  };
}
