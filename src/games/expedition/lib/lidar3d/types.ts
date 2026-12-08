import * as THREE from "three";

export type LoseReason = "virus" | "alien" | "crawler" | "screamer" | "lurker" | "brute";

export type MonsterKind = "alien" | "crawler" | "screamer" | "lurker" | "brute";
export type MonsterAIState = "patrol" | "investigate" | "chase" | "lunge" | "stunned" | "dead";

export interface BloodFXState {
  geo: THREE.BufferGeometry;
  pos: Float32Array;
  vel: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  maxParticles: number;
  headIdx: number;
  mat: THREE.PointsMaterial;
}

export interface BloodRegion {
  x: number;
  z: number;
  radius: number;
}

export interface LevelBox {
  min: number[];
  max: number[];
  t: number; // 0: rock/wall, 3: rock rib/trim, 4: main door, 5: locker
  hits: number;
  collide?: boolean;
}

export interface MainDoorState {
  x: number;
  z: number;
  locked: boolean;
  lockProgress: number;
  mesh: THREE.Group;
  doorPanel: THREE.Mesh;
  statusLight: THREE.PointLight;
  indicatorMat: THREE.MeshBasicMaterial;
}

export interface LockerState {
  x: number;
  z: number;
  opened: boolean;
  openProgress: number;
  mesh: THREE.Group;
  doorMesh: THREE.Mesh;
  light: THREE.PointLight;
  indicatorMat: THREE.MeshBasicMaterial;
}

export interface VirusSourceState {
  x: number;
  z: number;
  core: THREE.Mesh;
  light: THREE.PointLight;
}

export interface AlienPatrol {
  id: number;
  kind: MonsterKind;
  state: MonsterAIState;
  x: number;
  z: number;
  yaw: number;
  waypoints: Array<[number, number]>;
  wpIndex: number;
  speed: number;
  chaseSpeed: number;
  sightRange: number;
  hearingRange: number;
  damage: number;
  alerted: boolean;
  alertTimer: number;
  investigateX: number;
  investigateZ: number;
  stunTimer: number;
  lungeCooldown: number;
  screamCooldown: number;
  revealed: boolean;
  attackCooldown: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
  mesh: THREE.Group;
  spriteMat: THREE.SpriteMaterial;
  eyeLight: THREE.PointLight;
}

export interface MapWallRect {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

export interface PaintBeamFX {
  lineGeo: THREE.BufferGeometry;
  linePos: Float32Array;
  lineCol: Float32Array;
  lineMat: THREE.LineBasicMaterial;
  maxBeams: number;
  fadeAlpha: number;
}

export interface ExitDoorState {
  statusLight: THREE.PointLight;
  indicatorMat: THREE.MeshBasicMaterial;
}

export interface LidarWorld {
  boxes: LevelBox[];
  mapWalls: MapWallRect[];
  mainDoor: MainDoorState;
  exitDoor: ExitDoorState;
  locker: LockerState;
  virusSource: VirusSourceState;
  aliens: AlienPatrol[];
  geo: THREE.BufferGeometry;
  pos: Float32Array;
  col: Float32Array;
  birth: Float32Array;
  pointMat: THREE.ShaderMaterial;
  ambientSporeMat: THREE.ShaderMaterial;
  beamFX: PaintBeamFX;
  bloodFX: BloodFXState;
  bloodRegions: BloodRegion[];
  spawnBloodPool: (x: number, z: number, scale?: number) => void;
  lightMapTex: THREE.DataTexture;
  lightMapData: Uint8Array;
  lightMapFloat: Float32Array;
  lightMapSize: number;
  lightMapDirty: boolean;
  headIdx: number;
  totalCount: number;
  energy: number;
  suitHealth: number;
  visorBlood: number;
  cameraFlinch: number;
  screamBlur: number;
  flashlightFlicker: number;
  nearestMonsterDist: number;
  isHiddenInDark: boolean;
  isSprinting: boolean;
  cureApplied: boolean;
  suitFilter: number;
  toxicityWarnStage: number;
  now: number;
  ended: boolean;
  dispose: () => void;
}
