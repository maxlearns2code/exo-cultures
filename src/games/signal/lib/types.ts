export type SignalPhase = "title" | "intro" | "play" | "portal" | "ending" | "final";

export interface LogData {
  who: string;
  day: number;
  t: string;
}

export interface LogEntity {
  x: number;
  y: number;
  id: number;
  taken: boolean;
}

export interface LeverEntity {
  x: number;
  y: number;
  key: string;
  on: boolean;
}

export interface DoorEntity {
  id: number;
  x: number;
  y0: number;
  y1: number;
  open: boolean;
}

export interface CheckpointEntity {
  x: number;
  y: number;
  on: boolean;
}

export interface EnemyEntity {
  x0: number;
  x1: number;
  sx: number;
  x: number;
  y: number;
  dir: number;
  alert: number;
  blink: number;
  t: number;
}

export interface NodeEntity {
  x: number;
  y: number;
  on: boolean;
}

export interface HideEntity {
  x: number;
  y: number;
}

export interface PortalState {
  x: number;
  y: number;
  open: boolean;
  t: number;
}

export interface ChaseState {
  active: boolean;
  done: boolean;
  x: number;
  y: number;
  t: number;
  trigger: number;
  gate: number;
}

export interface ScareState {
  done: boolean;
  t: number;
  x: number;
  y: number;
}

export interface SignalWorld {
  map: string[][];
  logs: LogEntity[];
  levers: LeverEntity[];
  doors: DoorEntity[];
  checkpoints: CheckpointEntity[];
  enemies: EnemyEntity[];
  nodes: NodeEntity[];
  hides: HideEntity[];
  portal: PortalState;
  chase: ChaseState;
  scare: ScareState;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: number;
  ground: boolean;
  coyote: number;
  buf: number;
  anim: number;
  dead: boolean;
  deadT: number;
  hidden: HideEntity | null;
}

export interface EndingPlayerState {
  x: number;
  anim: number;
  lock: boolean;
  face: number;
}

export interface SubtitleState {
  header: string;
  text: string;
  shown: number;
  hold: number;
}

export interface HintState {
  text: string;
  t: number;
}

export interface PulseFxState {
  x: number;
  y: number;
  t: number;
}

export interface FakeEye {
  x: number;
  y: number;
  t: number;
  life: number;
}

export interface SceneryLayer {
  c: HTMLCanvasElement;
  par: number;
}

export interface SignalScenery {
  layers: SceneryLayer[];
  grain: CanvasPattern | null;
}

export interface SignalAssets {
  background: HTMLImageElement;
  foregroundWalking: HTMLImageElement;
  foregroundGrass: HTMLImageElement;
  caveGround: HTMLImageElement;
  caveRoof: HTMLImageElement;
  caveWall: HTMLImageElement;
  caveDoor: HTMLImageElement;
  box: HTMLImageElement;
  boxOpen: HTMLImageElement;
  virus: HTMLImageElement;
  caveVirus: HTMLImageElement;
  building: HTMLImageElement;
  spaceship: HTMLImageElement;
  flower: HTMLImageElement;
  endingBackground: HTMLImageElement;
  endingForeground: HTMLImageElement;
  endingGrass: HTMLImageElement;
  alienRun: HTMLImageElement[];
  alienWalk: HTMLImageElement[];
  portalFrames: HTMLImageElement[];
}

export interface ForegroundMask {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface SignalInput {
  left: boolean;
  right: boolean;
  lookDown: boolean;
  jumpHeld: boolean;
  jump: boolean;
  scan: boolean;
  pulse: boolean;
  use: boolean;
  respawn: boolean;
  anyKey: boolean;
}

export interface LidarBuffer {
  ptX: Float32Array;
  ptY: Float32Array;
  ptT: Float32Array;
  ptC: Uint8Array;
  head: number;
}
