export interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

export interface Intro2DAssets {
  sky: HTMLImageElement;
  ridges: HTMLImageElement;
  ground: HTMLImageElement;
  ship: HTMLImageElement;
  building: HTMLImageElement;
  explorer: HTMLImageElement;
  board: HTMLImageElement;
}

export interface Intro2DInput {
  moveLeft: boolean;
  moveRight: boolean;
  sprint: boolean;
  interact: boolean;
}

export type LandingPhase = "descending" | "settling" | "landed";

export interface Intro2DState {
  px: number;
  py: number;
  vx: number;
  vy: number;
  grounded: boolean;
  landingPhase: LandingPhase;
  landingElapsed: number;
  landedElapsed: number;
  shipOffsetX: number;
  shipOffsetY: number;
  shipTilt: number;
  thrusterPower: number;
  shakeAmount: number;
  touchdownTriggered: boolean;
  hasLeftShip: boolean;
  shipDeparting: boolean;
  departElapsed: number;
  introStepTimer: number;
  facing: 1 | -1;
  runDist: number;
  lastStepFrame: number;
  cameraX: number;
  time: number;
  motes: DustMote[];
}

export interface Intro2DTelemetry {
  distanceMeters: number;
  signalStrength: number;
  nearDoorway: boolean;
  nearBoard: boolean;
  nearShip: boolean;
  shipDeparting: boolean;
  statusBanner?: string;
  statusLines?: string[];
}
