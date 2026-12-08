import * as THREE from "three";
import {
  AlienPatrol,
  BloodFXState,
  BloodRegion,
  LevelBox,
  LidarWorld,
  LockerState,
  MainDoorState,
  MapWallRect,
  MonsterKind,
  VirusSourceState,
} from "./types";

export const MAX_LIDAR_POINTS = 240000;
export const MAX_AMBIENT_SPORES = 360;
export const MAX_CAVE_SURVIVAL_SEC = 300; // 5 minutes before breathed-in virus overwhelms the father
export const LIGHTMAP_SIZE = 128;
export const PAINT_LIFETIME_SEC = 240.0; // White light-paint dots persist to mark explored paths

type BoxMaterialKind = "wall" | "floor" | "ceiling" | "rock";

/**
 * Assigns world-space triplanar UVs after displacement so pixels are always 1:1 square
 * on subdivided walls, ceilings, floors, and rock ribs with zero horizontal stretching.
 */
function assignTriplanarUVs(mesh: THREE.Mesh, tileMeters: number) {
  mesh.updateMatrixWorld(true);
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMat = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    n.fromBufferAttribute(norm, i).applyMatrix3(normalMat);
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);

    if (ay >= ax && ay >= az) {
      uv.setXY(i, v.x / tileMeters, v.z / tileMeters);
    } else if (ax >= az) {
      uv.setXY(i, v.z / tileMeters, v.y / tileMeters);
    } else {
      uv.setXY(i, v.x / tileMeters, v.y / tileMeters);
    }
  }
  uv.needsUpdate = true;
}

/**
 * Displaces vertices deterministically in world space so carved rock slabs and ribs
 * look rough-hewn and stratified without opening seams between touching faces.
 */
function displaceRockGeometry(
  mesh: THREE.Mesh,
  ampXZ: number,
  ampY: number,
  keepFloorFlat = true
) {
  mesh.updateMatrixWorld(true);
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  const invMat = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    const wx = v.x;
    const wy = v.y;
    const wz = v.z;

    const floorFade = keepFloorFlat ? THREE.MathUtils.smoothstep(wy, 0.02, 0.35) : 1;
    const n1 = Math.sin(wx * 1.55 + wy * 1.15) * Math.cos(wz * 1.45 - wy * 0.85);
    const n2 = Math.sin(wx * 3.3 - wz * 2.7 + wy * 2.4) * 0.45;
    const n3 = Math.cos(wx * 5.1 + wz * 4.7 - wy * 3.2) * 0.18;
    const strata = Math.sin(wy * 4.2 + wx * 0.6) * 0.35;

    const d = (n1 + n2 + n3) * floorFade;
    v.x += (d + strata * 0.4 * floorFade) * ampXZ;
    v.z += (Math.cos(wz * 1.7 + wy * 1.9) * 0.65 + n2) * floorFade * ampXZ;
    v.y += (n1 * 0.6 + strata) * floorFade * ampY;

    v.applyMatrix4(invMat);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function assignWorldLightMapUV(mesh: THREE.Mesh) {
  mesh.updateMatrixWorld(true);
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  const uv1 = new Float32Array(pos.count * 2);
  const tmp = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    uv1[i * 2] = THREE.MathUtils.clamp((tmp.x + 13) / 26, 0, 1);
    uv1[i * 2 + 1] = THREE.MathUtils.clamp((tmp.z + 13) / 26, 0, 1);
  }
  geo.setAttribute("uv1", new THREE.BufferAttribute(uv1, 2));
}

interface MonsterConfig {
  kind: MonsterKind;
  tex: THREE.Texture;
  scaleX: number;
  scaleY: number;
  posY: number;
  eyeColor: number;
  eyeIntensity: number;
  speed: number;
  chaseSpeed: number;
  sightRange: number;
  hearingRange: number;
  damage: number;
  hp: number;
  revealed: boolean;
}

function createInfectedAlienMesh(
  id: number,
  x: number,
  z: number,
  waypoints: Array<[number, number]>,
  cfg: MonsterConfig,
  track: <T extends { dispose: () => void }>(item: T) => T
): AlienPatrol {
  const mesh = new THREE.Group();
  mesh.position.set(x, 0, z);

  const spriteMat = track(
    new THREE.SpriteMaterial({
      map: cfg.tex,
      transparent: true,
      alphaTest: cfg.revealed ? 0.25 : 0.08,
      opacity: cfg.revealed ? 1.0 : 0.14,
      color: 0xe2e8f0,
    })
  );
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(cfg.scaleX, cfg.scaleY, 1);
  sprite.position.set(0, cfg.posY, 0);
  mesh.add(sprite);

  const eyeLight = new THREE.PointLight(cfg.eyeColor, cfg.revealed ? cfg.eyeIntensity : 0, 6.0, 1.7);
  eyeLight.position.set(0, cfg.posY + 0.35, 0);
  mesh.add(eyeLight);

  return {
    id,
    kind: cfg.kind,
    state: "patrol",
    x,
    z,
    yaw: 0,
    waypoints,
    wpIndex: 1 % waypoints.length,
    speed: cfg.speed,
    chaseSpeed: cfg.chaseSpeed,
    sightRange: cfg.sightRange,
    hearingRange: cfg.hearingRange,
    damage: cfg.damage,
    alerted: false,
    alertTimer: 0,
    investigateX: x,
    investigateZ: z,
    stunTimer: 0,
    lungeCooldown: 0,
    screamCooldown: 0,
    revealed: cfg.revealed,
    attackCooldown: 0,
    hp: cfg.hp,
    maxHp: cfg.hp,
    alive: true,
    hitFlash: 0,
    mesh,
    spriteMat,
    eyeLight,
  };
}

/** Builds the pitch-black mountain cave, Heavy Main Door, Locker, Virus Source, Infected Aliens, and White Light-Paint Point Cloud. */
export function buildLidarWorld(scene: THREE.Scene): LidarWorld {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Pitch-dark subterranean mountain atmosphere
  scene.background = new THREE.Color(0x010102);
  scene.fog = new THREE.FogExp2(0x010102, 0.095);

  const hemi = new THREE.HemisphereLight(0x0e1214, 0x010202, 0.05);
  scene.add(hemi);

  // Dynamic painted lightmap texture (128x128 covering x,z in [-13, 13])
  const lightMapData = new Uint8Array(LIGHTMAP_SIZE * LIGHTMAP_SIZE * 4);
  const lightMapFloat = new Float32Array(LIGHTMAP_SIZE * LIGHTMAP_SIZE * 3);
  for (let i = 3; i < lightMapData.length; i += 4) {
    lightMapData[i] = 255;
  }
  const lightMapTex = track(
    new THREE.DataTexture(lightMapData, LIGHTMAP_SIZE, LIGHTMAP_SIZE, THREE.RGBAFormat)
  );
  lightMapTex.magFilter = THREE.LinearFilter;
  lightMapTex.minFilter = THREE.LinearFilter;
  lightMapTex.wrapS = THREE.ClampToEdgeWrapping;
  lightMapTex.wrapT = THREE.ClampToEdgeWrapping;
  lightMapTex.channel = 1;
  lightMapTex.needsUpdate = true;

  // Load seamless 64x64 pixel-art cave textures
  const loader = new THREE.TextureLoader();
  const loadTex = (path: string) => {
    const tex = track(loader.load(path));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    return tex;
  };

  const wallTex = loadTex("/assets/expedition/lidar3d/cave-wall.png");
  const floorTex = loadTex("/assets/expedition/lidar3d/cave-floor.png");
  const ceilTex = loadTex("/assets/expedition/lidar3d/cave-ceiling.png");
  const ribTex = loadTex("/assets/expedition/lidar3d/rock-rib.png");
  const mainDoorTex = loadTex("/assets/expedition/lidar3d/main-door.png");
  const lockerTex = loadTex("/assets/expedition/lidar3d/locker.png");
  const labWallTex = loadTex("/assets/expedition/lidar3d/lab-wall.png");
  const labFloorTex = loadTex("/assets/expedition/lidar3d/lab-floor.png");
  const alienTex = track(loader.load("/assets/expedition/lidar3d/alien-creature.png"));
  alienTex.colorSpace = THREE.SRGBColorSpace;
  alienTex.magFilter = THREE.NearestFilter;
  alienTex.minFilter = THREE.NearestFilter;
  alienTex.generateMipmaps = false;
  const sporeTex = track(loader.load("/assets/expedition/lidar3d/cave-spore.png"));
  sporeTex.colorSpace = THREE.SRGBColorSpace;
  sporeTex.magFilter = THREE.NearestFilter;
  sporeTex.minFilter = THREE.NearestFilter;
  sporeTex.generateMipmaps = false;

  const loadSpriteTex = (path: string) => {
    const tex = track(loader.load(path));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    return tex;
  };
  const bloodPoolTex = loadSpriteTex("/assets/expedition/lidar3d/blood-pool.png");
  const bloodWallTex = loadSpriteTex("/assets/expedition/lidar3d/blood-splatter-wall.png");
  const bloodTrailTex = loadSpriteTex("/assets/expedition/lidar3d/blood-trail.png");
  const corpseTex = loadSpriteTex("/assets/expedition/lidar3d/corpse-explorer.png");
  const crawlerTex = loadSpriteTex("/assets/expedition/lidar3d/monster-crawler.png");
  const screamerTex = loadSpriteTex("/assets/expedition/lidar3d/monster-screamer.png");
  const lurkerTex = loadSpriteTex("/assets/expedition/lidar3d/monster-lurker.png");
  const bruteTex = loadSpriteTex("/assets/expedition/lidar3d/monster-brute.png");

  const wallMat = track(
    new THREE.MeshStandardMaterial({
      map: wallTex,
      lightMap: lightMapTex,
      lightMapIntensity: 3.1,
      roughness: 0.96,
      metalness: 0.02,
    })
  );
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      lightMap: lightMapTex,
      lightMapIntensity: 3.0,
      roughness: 0.94,
      metalness: 0.03,
    })
  );
  const ceilMat = track(
    new THREE.MeshStandardMaterial({
      map: ceilTex,
      lightMap: lightMapTex,
      lightMapIntensity: 3.0,
      roughness: 0.96,
      metalness: 0.02,
    })
  );
  const rockMat = track(
    new THREE.MeshStandardMaterial({
      map: ribTex,
      lightMap: lightMapTex,
      lightMapIntensity: 3.1,
      roughness: 0.95,
      metalness: 0.02,
    })
  );

  const boxes: LevelBox[] = [];
  const mapWalls: MapWallRect[] = [];

  const addBox = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    t = 0,
    collide = true,
    matKind: BoxMaterialKind = "wall",
    displaceAmp = 0.08
  ): LevelBox => {
    const b: LevelBox = { min: [x0, y0, z0], max: [x1, y1, z1], t: t || 0, hits: 0, collide };
    boxes.push(b);

    if (collide && t === 0 && y1 > 1.2 && y0 < 1.0 && matKind !== "floor" && matKind !== "ceiling") {
      mapWalls.push({ minX: x0, minZ: z0, maxX: x1, maxZ: z1 });
    }

    const w = x1 - x0;
    const h = y1 - y0;
    const d = z1 - z0;

    const isSubdividable = matKind === "wall" || matKind === "rock" || matKind === "ceiling";
    const segX = isSubdividable ? Math.min(12, Math.max(1, Math.round(w * 1.1))) : 1;
    const segY = isSubdividable ? Math.min(8, Math.max(1, Math.round(h * 1.4))) : 1;
    const segZ = isSubdividable ? Math.min(12, Math.max(1, Math.round(d * 1.1))) : 1;

    const geo = track(new THREE.BoxGeometry(w, h, d, segX, segY, segZ));

    const mat =
      matKind === "floor"
        ? floorMat
        : matKind === "ceiling"
        ? ceilMat
        : matKind === "rock"
        ? rockMat
        : wallMat;

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);

    if (displaceAmp > 0 && isSubdividable) {
      displaceRockGeometry(mesh, displaceAmp, displaceAmp * 0.65, matKind !== "ceiling");
    }

    assignTriplanarUVs(mesh, 2.2);
    assignWorldLightMapUV(mesh);
    scene.add(mesh);

    return b;
  };

  const addCaveRibArch = (
    cx: number,
    cz: number,
    halfSpan: number,
    thickness: number,
    axis: "z" | "x",
    archClearHeight = 2.65
  ) => {
    const ribDepth = 0.42;
    const sideWidth = 0.55;
    if (axis === "z") {
      addBox(cx - halfSpan - sideWidth, 0, cz - ribDepth * 0.5, cx - halfSpan, 4.0, cz + ribDepth * 0.5, 3, false, "rock", 0.14);
      addBox(cx + halfSpan, 0, cz - ribDepth * 0.5, cx + halfSpan + sideWidth, 4.0, cz + ribDepth * 0.5, 3, false, "rock", 0.14);
      addBox(cx - halfSpan - sideWidth, archClearHeight, cz - ribDepth * 0.55, cx + halfSpan + sideWidth, 4.0, cz + ribDepth * 0.55, 3, false, "rock", 0.16);
      addBox(cx - halfSpan - 0.1, archClearHeight - 0.55, cz - thickness * 0.5, cx - halfSpan + 0.45, archClearHeight + 0.15, cz + thickness * 0.5, 3, false, "rock", 0.15);
      addBox(cx + halfSpan - 0.45, archClearHeight - 0.55, cz - thickness * 0.5, cx + halfSpan + 0.1, archClearHeight + 0.15, cz + thickness * 0.5, 3, false, "rock", 0.15);
    } else {
      addBox(cx - ribDepth * 0.5, 0, cz - halfSpan - sideWidth, cx + ribDepth * 0.5, 4.0, cz - halfSpan, 3, false, "rock", 0.14);
      addBox(cx - ribDepth * 0.5, 0, cz + halfSpan, cx + ribDepth * 0.5, 4.0, cz + halfSpan + sideWidth, 3, false, "rock", 0.14);
      addBox(cx - ribDepth * 0.55, archClearHeight, cz - halfSpan - sideWidth, cx + ribDepth * 0.55, 4.0, cz + halfSpan + sideWidth, 3, false, "rock", 0.16);
      addBox(cx - thickness * 0.5, archClearHeight - 0.55, cz - halfSpan - 0.1, cx + thickness * 0.5, archClearHeight + 0.15, cz - halfSpan + 0.45, 3, false, "rock", 0.15);
      addBox(cx - thickness * 0.5, archClearHeight - 0.55, cz + halfSpan - 0.45, cx + thickness * 0.5, archClearHeight + 0.15, cz + halfSpan + 0.1, 3, false, "rock", 0.15);
    }
  };

  // Floor & Craggy Mountain Ceiling
  addBox(-12, -1, -12, 12, 0, 12, 0, true, "floor", 0);
  addBox(-12, 4, -12, 12, 5, 12, 0, true, "ceiling", 0.12);

  // Carved 24x24 Mountain Cave Grid (each cell = 1m x 1m in [-12, 12] x [-12, 12])
  // '#' = solid rock wall, '.' = walkable cave floor
  const CAVE_GRID: string[] = [
    "########################", // r00: z = -12..-11
    "##################.....#", // r01: z = -11..-10 (END containment lab)
    "###.......########.....#", // r02: z = -10..-9  (Upper loop top + END lab)
    "###.......########..####", // r03: z = -9..-8   (Upper loop top + Doorway at cols 18..19)
    "###..###..#####.......##", // r04: z = -8..-7   (Upper loop L/R + Final E to door)
    "###..###...####..#######", // r05: z = -7..-6   (East hiding alcove on loop + Final N)
    "###..###..#####..#######", // r06: z = -6..-5
    "###..###..#####....#####", // r07: z = -5..-4   (Final W jog)
    "###..###..#####....#####", // r08: z = -4..-3
    "####.......#######..####", // r09: z = -3..-2   (Central-Left Chamber + Final S)
    "####..........####..####", // r10: z = -2..-1   (Central-Left Chamber + E exit)
    "####..........####..####", // r11: z = -1..0
    "####.......#..####..####", // r12: z = 0..1     (Mid corridor)
    "#.#....##..#....##...###", // r13: z = 1..2     (Alcove + Round mid alcove + E alcove)
    "#.....###..#....##..####", // r14: z = 2..3     (Corridor1 top bend)
    "#..#..###..##..###..####", // r15: z = 3..4
    "#..#..###..##..###..####", // r16: z = 4..5
    "#..#..###..##..###..####", // r17: z = 5..6
    "#..#..###..#........####", // r18: z = 6..7     (Bottom-Right Chamber)
    "#..#.......#...........#", // r19: z = 7..8     (START + Dip + Bottom-Right + E dead-end)
    "#...#......#...........#", // r20: z = 8..9     (START + Dip + Bottom-Right + E dead-end)
    "#...#......#........####", // r21: z = 9..10    (START + Bottom hiding alcove + Bottom-Right)
    "#...####################", // r22: z = 10..11   (START)
    "########################", // r23: z = 11..12
  ];

  // Merge horizontal '#' runs into wall boxes
  for (let r = 0; r < 24; r++) {
    const row = CAVE_GRID[r];
    let c = 0;
    while (c < 24) {
      if (row[c] === "#") {
        const startC = c;
        while (c < 24 && row[c] === "#") c++;
        const x0 = startC - 12;
        const x1 = c - 12;
        const z0 = r - 12;
        const z1 = r + 1 - 12;
        addBox(x0, 0, z0, x1, 4, z1, 0, true, "wall", 0);
      } else {
        c++;
      }
    }
  }

  // Carved Stone Threshold Pad at START (bottom-left: x = -10.0, z = 9.5)
  addBox(-11.2, 0, 8.2, -8.8, 0.08, 10.6, 3, false, "rock", 0.04);

  // === HEAVY MAIN DOOR (at x = 7.0, z = -8.1, front of END lab doorway) ===
  const doorGroup = new THREE.Group();
  doorGroup.position.set(7.0, 0, -8.1);
  const frameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.55,
      metalness: 0.7,
    })
  );
  const doorMat = track(
    new THREE.MeshStandardMaterial({
      map: mainDoorTex,
      roughness: 0.5,
      metalness: 0.65,
    })
  );
  const doorIndicatorMat = track(new THREE.MeshBasicMaterial({ color: 0xf43f5e }));

  const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 0.35, 0.55)), frameMat);
  lintel.position.set(0, 2.85, 0);
  doorGroup.add(lintel);

  const indicatorBar = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.12, 0.6)), doorIndicatorMat);
  indicatorBar.position.set(0, 2.85, 0);
  doorGroup.add(indicatorBar);

  // Sliding heavy door panel (starts slid fully open to the right, slides to x=0 when locked)
  const doorPanel = new THREE.Mesh(track(new THREE.BoxGeometry(2.05, 2.7, 0.28)), doorMat);
  doorPanel.position.set(2.15, 1.35, 0);
  doorGroup.add(doorPanel);

  const doorStatusLight = new THREE.PointLight(0xf43f5e, 1.8, 6.5, 1.5);
  doorStatusLight.position.set(0, 2.55, 0.65);
  doorGroup.add(doorStatusLight);
  scene.add(doorGroup);

  const mainDoor: MainDoorState = {
    x: 7.0,
    z: -8.1,
    locked: false,
    lockProgress: 0,
    mesh: doorGroup,
    doorPanel,
    statusLight: doorStatusLight,
    indicatorMat: doorIndicatorMat,
  };

  // === CAVE EXIT BULKHEAD DOOR (South wall at spawn: x=-9.5, z=9.95) ===
  const exitDoorTex = loadTex("/assets/expedition/lidar3d/exit-door.png");
  const exitGroup = new THREE.Group();
  exitGroup.position.set(-9.5, 0, 9.95);
  const exitMat = track(
    new THREE.MeshStandardMaterial({
      map: exitDoorTex,
      roughness: 0.55,
      metalness: 0.6,
    })
  );
  const exitPanel = new THREE.Mesh(track(new THREE.BoxGeometry(3.0, 3.0, 0.18)), exitMat);
  exitPanel.position.set(0, 1.5, 0);
  exitGroup.add(exitPanel);

  boxes.push({
    min: [-11.0, 0, 9.84],
    max: [-8.0, 3.0, 10.05],
    t: 4,
    hits: 0,
    collide: true,
  });

  const exitIndicatorMat = track(new THREE.MeshBasicMaterial({ color: 0x334155 }));
  const exitBar = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.14, 0.24)), exitIndicatorMat);
  exitBar.position.set(0, 2.75, 0);
  exitGroup.add(exitBar);

  const exitLight = new THREE.PointLight(0x4ade80, 0.25, 7.5, 1.5);
  exitLight.position.set(0, 2.4, -0.55);
  exitGroup.add(exitLight);
  scene.add(exitGroup);

  const exitDoor = {
    statusLight: exitLight,
    indicatorMat: exitIndicatorMat,
  };

  // === VIRUS SOURCE LABORATORY (behind Heavy Main Door: x in [6, 11], z in [-11, -9]) ===
  const labWallMat = track(
    new THREE.MeshStandardMaterial({
      map: labWallTex,
      emissiveMap: labWallTex,
      emissive: new THREE.Color(0x94a3b8),
      emissiveIntensity: 0.42,
      roughness: 0.55,
      metalness: 0.35,
    })
  );
  const labFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: labFloorTex,
      roughness: 0.5,
      metalness: 0.45,
    })
  );

  // Lab floor & tiled interior walls lining the containment chamber
  const labFloor = new THREE.Mesh(track(new THREE.BoxGeometry(5.0, 0.04, 2.4)), labFloorMat);
  labFloor.position.set(8.5, 0.02, -9.8);
  assignTriplanarUVs(labFloor, 1.6);
  scene.add(labFloor);

  const labBackWall = new THREE.Mesh(track(new THREE.BoxGeometry(5.0, 3.8, 0.08)), labWallMat);
  labBackWall.position.set(8.5, 1.9, -10.95);
  assignTriplanarUVs(labBackWall, 1.9);
  scene.add(labBackWall);

  const labLeftWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 3.8, 2.4)), labWallMat);
  labLeftWall.position.set(6.05, 1.9, -9.8);
  assignTriplanarUVs(labLeftWall, 1.9);
  scene.add(labLeftWall);

  const labRightWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 3.8, 2.4)), labWallMat);
  labRightWall.position.set(10.95, 1.9, -9.8);
  assignTriplanarUVs(labRightWall, 1.9);
  scene.add(labRightWall);

  // Bio-Containment Specimen Tube housing the Virus Source Core
  const vatBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.85, 0.95, 0.45, 12)), frameMat);
  vatBase.position.set(8.4, 0.225, -9.9);
  scene.add(vatBase);

  const vatCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.92, 0.85, 0.35, 12)), frameMat);
  vatCap.position.set(8.4, 2.55, -9.9);
  scene.add(vatCap);

  const vatGlass = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.78, 0.78, 2.0, 14, 1, true)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  vatGlass.position.set(8.4, 1.4, -9.9);
  scene.add(vatGlass);

  // Lab Research Console Desk next to the containment vat
  const labDesk = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.9, 0.6)), frameMat);
  labDesk.position.set(10.0, 0.45, -10.2);
  scene.add(labDesk);

  const labScreen = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.8, 0.45, 0.06)),
    track(new THREE.MeshBasicMaterial({ color: 0x4ade80 }))
  );
  labScreen.position.set(10.0, 1.18, -10.35);
  labScreen.rotation.x = -0.22;
  scene.add(labScreen);

  const virusCore = new THREE.Mesh(
    track(new THREE.IcosahedronGeometry(0.5, 1)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x84cc16,
        wireframe: false,
      })
    )
  );
  virusCore.position.set(8.4, 1.38, -9.9);
  scene.add(virusCore);

  const virusLight = new THREE.PointLight(0x84cc16, 2.8, 9.5, 1.4);
  virusLight.position.set(8.4, 1.5, -9.9);
  scene.add(virusLight);

  const virusSource: VirusSourceState = {
    x: 8.4,
    z: -9.9,
    core: virusCore,
    light: virusLight,
  };

  // === SURVIVAL LOCKER AT NW CORNER BEFORE MAIN DOOR (x = 3.45, z = -7.62, facing South) ===
  const lockerGroup = new THREE.Group();
  lockerGroup.position.set(3.45, 0, -7.62);
  const lockerBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.75,
    })
  );
  const lockerBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 1.85, 0.7)), lockerBodyMat);
  lockerBody.position.set(0, 0.925, 0);
  lockerGroup.add(lockerBody);

  const lockerDoorMat = track(
    new THREE.MeshStandardMaterial({
      map: lockerTex,
      roughness: 0.48,
      metalness: 0.65,
    })
  );
  const lockerDoorMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 1.72, 0.08)), lockerDoorMat);
  lockerDoorMesh.position.set(0, 0.925, 0.36);
  lockerGroup.add(lockerDoorMesh);

  const lockerIndicatorMat = track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const lockerBeacon = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.09, 0.1)), lockerIndicatorMat);
  lockerBeacon.position.set(0, 1.72, 0.38);
  lockerGroup.add(lockerBeacon);

  const lockerLight = new THREE.PointLight(0x38bdf8, 1.4, 5.0, 1.6);
  lockerLight.position.set(0, 1.65, 0.75);
  lockerGroup.add(lockerLight);
  scene.add(lockerGroup);

  // Add collision box for locker
  boxes.push({
    min: [3.05, 0, -7.95],
    max: [3.85, 1.85, -7.25],
    t: 5,
    hits: 0,
    collide: true,
  });

  const locker: LockerState = {
    x: 3.45,
    z: -7.62,
    opened: false,
    openProgress: 0,
    mesh: lockerGroup,
    doorMesh: lockerDoorMesh,
    light: lockerLight,
    indicatorMat: lockerIndicatorMat,
  };

  // === HORROR MONSTER ROSTER (Crawler, Screamer, Lurker, Brute, Infected Alien) ===
  const aliens: AlienPatrol[] = [
    // 0: Infected Crawler patrolling upper loop
    createInfectedAlienMesh(
      0,
      -8.0,
      -9.0,
      [
        [-8.0, -9.0],
        [-3.0, -9.0],
      ],
      {
        kind: "crawler",
        tex: crawlerTex,
        scaleX: 1.5,
        scaleY: 1.05,
        posY: 0.52,
        eyeColor: 0xf43f5e,
        eyeIntensity: 1.2,
        speed: 1.85,
        chaseSpeed: 3.1,
        sightRange: 8.5,
        hearingRange: 5.5,
        damage: 25,
        hp: 75,
        revealed: true,
      },
      track
    ),
    // 1: Blind Screamer stalking the central-left chamber
    createInfectedAlienMesh(
      1,
      -5.5,
      -0.5,
      [
        [-6.5, -1.5],
        [-2.5, -1.5],
        [-2.5, 1.0],
        [-6.5, 1.0],
      ],
      {
        kind: "screamer",
        tex: screamerTex,
        scaleX: 1.35,
        scaleY: 2.05,
        posY: 1.02,
        eyeColor: 0x94a3b8,
        eyeIntensity: 0.2,
        speed: 1.25,
        chaseSpeed: 2.55,
        sightRange: 2.0,
        hearingRange: 8.5,
        damage: 20,
        hp: 90,
        revealed: true,
      },
      track
    ),
    // 2: Wall Lurker ambushing near the mid-corridor blood corpse
    createInfectedAlienMesh(
      2,
      1.0,
      -1.2,
      [
        [-0.5, -1.2],
        [1.5, -1.2],
        [1.5, 4.0],
      ],
      {
        kind: "lurker",
        tex: lurkerTex,
        scaleX: 1.65,
        scaleY: 1.45,
        posY: 0.78,
        eyeColor: 0xc084fc,
        eyeIntensity: 1.5,
        speed: 0.65,
        chaseSpeed: 3.45,
        sightRange: 6.0,
        hearingRange: 4.0,
        damage: 30,
        hp: 80,
        revealed: false,
      },
      track
    ),
    // 3: Infected Alien patrolling the bottom-right chamber
    createInfectedAlienMesh(
      3,
      4.5,
      7.5,
      [
        [1.5, 7.5],
        [6.5, 7.5],
        [6.5, 9.2],
        [1.5, 9.2],
      ],
      {
        kind: "alien",
        tex: alienTex,
        scaleX: 1.95,
        scaleY: 1.4,
        posY: 0.72,
        eyeColor: 0x38bdf8,
        eyeIntensity: 1.5,
        speed: 1.6,
        chaseSpeed: 2.4,
        sightRange: 7.0,
        hearingRange: 5.0,
        damage: 20,
        hp: 100,
        revealed: true,
      },
      track
    ),
    // 4: Spore Brute guarding the approach to the Locker & Main Door
    createInfectedAlienMesh(
      4,
      4.0,
      -6.5,
      [
        [4.0, -7.5],
        [4.0, -4.0],
      ],
      {
        kind: "brute",
        tex: bruteTex,
        scaleX: 2.2,
        scaleY: 2.15,
        posY: 1.05,
        eyeColor: 0x84cc16,
        eyeIntensity: 1.6,
        speed: 1.05,
        chaseSpeed: 1.85,
        sightRange: 6.5,
        hearingRange: 6.0,
        damage: 35,
        hp: 185,
        revealed: true,
      },
      track
    ),
  ];
  aliens.forEach((a) => scene.add(a.mesh));

  // === LIGHT-PAINTING GUN POINT CLOUD (Glowing White Dots) ===
  const pos = new Float32Array(MAX_LIDAR_POINTS * 3);
  const col = new Float32Array(MAX_LIDAR_POINTS * 3);
  const birth = new Float32Array(MAX_LIDAR_POINTS).fill(-1e9);
  const geo = track(new THREE.BufferGeometry());
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("aBirth", new THREE.BufferAttribute(birth, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setDrawRange(0, 0);

  const pointMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uNow: { value: 0 },
        uLifetime: { value: PAINT_LIFETIME_SEC },
        uScale: { value: 420 },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aBirth;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uNow;
        uniform float uLifetime;
        uniform float uScale;
        void main() {
          float age = (uNow - aBirth) / 1000.0;
          float fade = 1.0 - smoothstep(uLifetime * 0.75, uLifetime, age);
          vAlpha = (aBirth < -1000.0) ? 0.0 : clamp(fade, 0.0, 1.0);
          vColor = aColor;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = max(1.5, (0.028 * uScale) / max(0.25, -mvPosition.z));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.01) discard;
          vec2 c = gl_PointCoord - vec2(0.5);
          if (dot(c, c) > 0.25) discard;
          gl_FragColor = vec4(vColor, vAlpha * 0.95);
        }
      `,
      transparent: true,
      depthWrite: false,
    })
  );

  const pts = new THREE.Points(geo, pointMat);
  pts.frustumCulled = false;
  scene.add(pts);

  // Ambient Airborne Cave Spores
  const spPos = new Float32Array(MAX_AMBIENT_SPORES * 3);
  const spCol = new Float32Array(MAX_AMBIENT_SPORES * 3);
  const spPhase = new Float32Array(MAX_AMBIENT_SPORES);
  const spSize = new Float32Array(MAX_AMBIENT_SPORES);
  for (let i = 0; i < MAX_AMBIENT_SPORES; i++) {
    spPos[i * 3] = Math.random() * 12.0;
    spPos[i * 3 + 1] = 0.25 + Math.random() * 3.45;
    spPos[i * 3 + 2] = Math.random() * 12.0;
    spPhase[i] = Math.random() * Math.PI * 2;
    spSize[i] = 0.7 + Math.random() * 1.1;

    const shade = 0.65 + Math.random() * 0.35;
    spCol[i * 3] = (0.22 + Math.random() * 0.22) * shade;
    spCol[i * 3 + 1] = (0.82 + Math.random() * 0.16) * shade;
    spCol[i * 3 + 2] = (0.24 + Math.random() * 0.22) * shade;
  }

  const ambientSporeGeo = track(new THREE.BufferGeometry());
  ambientSporeGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
  ambientSporeGeo.setAttribute("aColor", new THREE.BufferAttribute(spCol, 3));
  ambientSporeGeo.setAttribute("aPhase", new THREE.BufferAttribute(spPhase, 1));
  ambientSporeGeo.setAttribute("aSize", new THREE.BufferAttribute(spSize, 1));

  const ambientSporeMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uToxicity: { value: 0 },
        uScale: { value: 420 },
        uSporeMap: { value: sporeTex },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aPhase;
        attribute float aSize;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uTime;
        uniform float uToxicity;
        uniform float uScale;
        void main() {
          vec3 drift = vec3(
            sin(uTime * 0.48 + aPhase) * 0.6 + uTime * 0.16,
            sin(uTime * 0.65 + aPhase * 1.7) * 0.28,
            cos(uTime * 0.41 + aPhase * 1.3) * 0.6 + uTime * 0.12
          );
          vec3 p = position + drift;
          p.x = mod(p.x - cameraPosition.x + 6.0, 12.0) + cameraPosition.x - 6.0;
          p.z = mod(p.z - cameraPosition.z + 6.0, 12.0) + cameraPosition.z - 6.0;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          float dist = max(0.35, -mvPosition.z);
          float distFade = 1.0 - smoothstep(4.5, 9.5, dist);
          float nearFade = smoothstep(0.35, 0.75, dist);
          float pulse = 0.78 + 0.22 * sin(uTime * 2.1 + aPhase * 3.0);
          vAlpha = distFade * nearFade * pulse * (0.65 + 0.25 * uToxicity);
          vColor = mix(aColor, vec3(0.45, 1.0, 0.48), uToxicity * 0.35);
          gl_PointSize = clamp((0.15 * aSize * uScale) / dist, 5.0, 42.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uSporeMap;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uSporeMap, gl_PointCoord);
          if (tex.a < 0.15) discard;
          gl_FragColor = vec4(tex.rgb * vColor, tex.a * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
    })
  );

  const ambientSpores = new THREE.Points(ambientSporeGeo, ambientSporeMat);
  ambientSpores.frustumCulled = false;
  ambientSpores.renderOrder = 4;
  scene.add(ambientSpores);

  // Hand-Tool Luminous Paint Beams
  const maxBeams = 48;
  const linePos = new Float32Array(maxBeams * 2 * 3);
  const lineCol = new Float32Array(maxBeams * 2 * 3);
  const lineGeo = track(new THREE.BufferGeometry());
  lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3).setUsage(THREE.DynamicDrawUsage));
  lineGeo.setAttribute("color", new THREE.BufferAttribute(lineCol, 3).setUsage(THREE.DynamicDrawUsage));
  lineGeo.setDrawRange(0, 0);
  const lineMat = track(
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const beamLines = new THREE.LineSegments(lineGeo, lineMat);
  beamLines.frustumCulled = false;
  scene.add(beamLines);

  // === HORROR BLOOD & CORPSE DECALS (lit dynamically by lightMapTex & flashlight) ===
  const bloodRegions: BloodRegion[] = [];
  const makeDecalMat = (tex: THREE.Texture) =>
    track(
      new THREE.MeshStandardMaterial({
        map: tex,
        lightMap: lightMapTex,
        lightMapIntensity: 2.8,
        transparent: true,
        alphaTest: 0.2,
        roughness: 0.35,
        metalness: 0.08,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        side: THREE.DoubleSide,
      })
    );

  const bloodPoolMat = makeDecalMat(bloodPoolTex);
  const bloodWallMat = makeDecalMat(bloodWallTex);
  const bloodTrailMat = makeDecalMat(bloodTrailTex);
  const corpseMat = makeDecalMat(corpseTex);

  const spawnBloodPool = (x: number, z: number, scale = 1.45) => {
    const geo = track(new THREE.PlaneGeometry(scale, scale));
    const mesh = new THREE.Mesh(geo, bloodPoolMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = (x * 1.7 + z * 2.3) % (Math.PI * 2);
    mesh.position.set(x, 0.015, z);
    assignWorldLightMapUV(mesh);
    mesh.renderOrder = 2;
    scene.add(mesh);
    bloodRegions.push({ x, z, radius: scale * 0.55 });
  };

  const addFloorDecal = (x: number, z: number, size: number, rotY: number, mat: THREE.MeshStandardMaterial, registerBlood = true) => {
    const geo = track(new THREE.PlaneGeometry(size, size));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = rotY;
    mesh.position.set(x, 0.018, z);
    assignWorldLightMapUV(mesh);
    mesh.renderOrder = 2;
    scene.add(mesh);
    if (registerBlood) bloodRegions.push({ x, z, radius: size * 0.55 });
  };

  const addWallSplatter = (x: number, y: number, z: number, rotY: number, size = 1.35) => {
    const geo = track(new THREE.PlaneGeometry(size, size));
    const mesh = new THREE.Mesh(geo, bloodWallMat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    assignWorldLightMapUV(mesh);
    mesh.renderOrder = 2;
    scene.add(mesh);
    bloodRegions.push({ x, z, radius: 0.75 });
  };

  // Placed along walkable corridors & alcoves for environmental horror storytelling
  spawnBloodPool(-8.8, 7.2, 1.35);
  addFloorDecal(-8.5, 5.2, 1.6, 0.15, bloodTrailMat);
  addWallSplatter(-10.95, 1.35, 4.5, Math.PI / 2, 1.45);
  addFloorDecal(-5.2, -1.2, 1.8, 0.4, corpseMat);
  addFloorDecal(-4.2, -1.5, 1.5, 1.2, bloodTrailMat);
  addWallSplatter(-2.05, 1.4, -0.5, -Math.PI / 2, 1.5);
  addFloorDecal(1.2, 1.2, 1.75, -0.5, corpseMat);
  spawnBloodPool(1.4, 2.5, 1.4);
  addFloorDecal(4.2, -7.2, 1.85, 0.9, corpseMat);
  addWallSplatter(6.95, 1.35, -7.5, -Math.PI / 2, 1.5);
  spawnBloodPool(7.2, -8.8, 1.6);

  // === DYNAMIC 3D BLOOD PARTICLE BURST POOL ===
  const maxBloodParticles = 240;
  const bPos = new Float32Array(maxBloodParticles * 3);
  const bVel = new Float32Array(maxBloodParticles * 3);
  const bLife = new Float32Array(maxBloodParticles).fill(0);
  const bMaxLife = new Float32Array(maxBloodParticles).fill(1);
  for (let i = 0; i < maxBloodParticles; i++) bPos[i * 3 + 1] = -999;

  const bloodGeo = track(new THREE.BufferGeometry());
  bloodGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3).setUsage(THREE.DynamicDrawUsage));
  const bloodMat = track(
    new THREE.PointsMaterial({
      color: 0xdc2626,
      size: 0.11,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  const bloodPoints = new THREE.Points(bloodGeo, bloodMat);
  bloodPoints.frustumCulled = false;
  bloodPoints.renderOrder = 3;
  scene.add(bloodPoints);

  const bloodFX: BloodFXState = {
    geo: bloodGeo,
    pos: bPos,
    vel: bVel,
    life: bLife,
    maxLife: bMaxLife,
    maxParticles: maxBloodParticles,
    headIdx: 0,
    mat: bloodMat,
  };

  return {
    boxes,
    mapWalls,
    mainDoor,
    exitDoor,
    locker,
    virusSource,
    aliens,
    geo,
    pos,
    col,
    birth,
    pointMat,
    ambientSporeMat,
    beamFX: {
      lineGeo,
      linePos,
      lineCol,
      lineMat,
      maxBeams,
      fadeAlpha: 0,
    },
    bloodFX,
    bloodRegions,
    spawnBloodPool,
    lightMapTex,
    lightMapData,
    lightMapFloat,
    lightMapSize: LIGHTMAP_SIZE,
    lightMapDirty: false,
    headIdx: 0,
    totalCount: 0,
    energy: 100,
    suitHealth: 100,
    visorBlood: 0,
    cameraFlinch: 0,
    screamBlur: 0,
    flashlightFlicker: 1,
    nearestMonsterDist: 99,
    isHiddenInDark: true,
    isSprinting: false,
    cureApplied: false,
    suitFilter: 100,
    toxicityWarnStage: 0,
    now: 0,
    ended: false,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
