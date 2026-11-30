import * as THREE from "three";
import { FlowerState, LevelBox, LidarWorld } from "./types";

export const MAX_LIDAR_POINTS = 220000;
export const MAX_SPORE_POINTS = 4000;
export const MAX_AMBIENT_SPORES = 420;
export const MAX_CAVE_SURVIVAL_SEC = 300; // 5 minutes before viral cave atmosphere breaches suit filter
export const LIGHTMAP_SIZE = 128;
export const PAINT_LIFETIME_SEC = 8.0;
export const FLOWER_NAMES = ["Flower A", "Flower B", "Flower C", "Flower D"] as const;
export const VENT_POSITIONS = [
  [-11, 1.4, -11],
  [11, 1.4, -11],
  [-11, 1.4, 11],
  [11, 1.4, 11],
] as const;

const FLOWER_SPOTS = [
  { f: [-6.5, -10], b: [-9.4, -9.4] },
  { f: [6.5, -10.5], b: [9, -9.5] },
  { f: [-10.5, 10], b: [-8, 7] },
  { f: [10.5, 10.5], b: [9.6, 5] },
];

type BoxMaterialKind = "wall" | "floor" | "ceiling" | "rock" | "beacon" | "flower";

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

function createFlowerMesh(x: number, z: number): {
  g: THREE.Group;
  head: THREE.Group;
  pm: THREE.MeshBasicMaterial;
  light: THREE.PointLight;
} {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.visible = false;

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 1.05, 6),
    new THREE.MeshBasicMaterial({ color: 0x2e9a54 })
  );
  stem.position.y = 0.52;
  g.add(stem);

  const head = new THREE.Group();
  head.position.y = 1.08;
  g.add(head);

  const pm = new THREE.MeshBasicMaterial({ color: 0xff5fa8 });
  for (let k = 0; k < 7; k++) {
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), pm);
    petal.scale.set(1, 0.3, 1.9);
    const angle = (k / 7) * 6.283;
    petal.position.set(Math.cos(angle) * 0.17, 0, Math.sin(angle) * 0.17);
    petal.rotation.y = -angle;
    head.add(petal);
  }
  head.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe27a })
    )
  );

  const light = new THREE.PointLight(0xff66b2, 0, 7.5, 1.6);
  light.position.y = 1.15;
  g.add(light);

  return { g, head, pm, light };
}

/** Builds the carved mountain-cave labyrinth, stone ribs, lightmap, and timed LiDAR point cloud. */
export function buildLidarWorld(scene: THREE.Scene): LidarWorld {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Pitch-dark subterranean mountain atmosphere
  scene.background = new THREE.Color(0x010202);
  scene.fog = new THREE.FogExp2(0x010202, 0.088);

  const hemi = new THREE.HemisphereLight(0x121614, 0x020303, 0.075);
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

  // Load seamless 64x64 pixel-art cave textures matching Part 1's style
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

  const wallTex = loadTex("/assets/lidar3d/cave-wall.png");
  const floorTex = loadTex("/assets/lidar3d/cave-floor.png");
  const ceilTex = loadTex("/assets/lidar3d/cave-ceiling.png");
  const ribTex = loadTex("/assets/lidar3d/rock-rib.png");
  const sporeTex = track(loader.load("/assets/lidar3d/cave-spore.png"));
  sporeTex.colorSpace = THREE.SRGBColorSpace;
  sporeTex.magFilter = THREE.NearestFilter;
  sporeTex.minFilter = THREE.NearestFilter;
  sporeTex.generateMipmaps = false;

  const wallMat = track(
    new THREE.MeshStandardMaterial({
      map: wallTex,
      lightMap: lightMapTex,
      lightMapIntensity: 3.3,
      roughness: 0.96,
      metalness: 0.02,
    })
  );
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      lightMap: lightMapTex,
      lightMapIntensity: 3.1,
      roughness: 0.94,
      metalness: 0.03,
    })
  );
  const ceilMat = track(
    new THREE.MeshStandardMaterial({
      map: ceilTex,
      lightMap: lightMapTex,
      lightMapIntensity: 3.2,
      roughness: 0.96,
      metalness: 0.02,
    })
  );
  const rockMat = track(
    new THREE.MeshStandardMaterial({
      map: ribTex,
      lightMap: lightMapTex,
      lightMapIntensity: 3.3,
      roughness: 0.95,
      metalness: 0.02,
    })
  );
  const beaconMat = track(
    new THREE.MeshStandardMaterial({
      map: ribTex,
      color: 0x7a6850,
      emissive: 0x3a2508,
      emissiveIntensity: 0.35,
      lightMap: lightMapTex,
      lightMapIntensity: 3.0,
      roughness: 0.85,
      metalness: 0.1,
    })
  );
  const beaconRuneMat = track(
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );

  const boxes: LevelBox[] = [];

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

    if (matKind === "flower") {
      return b;
    }

    const w = x1 - x0;
    const h = y1 - y0;
    const d = z1 - z0;

    // Subdivide carved rock walls/ceilings/ribs so vertex displacement creates jagged stone strata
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
        : matKind === "beacon"
        ? beaconMat
        : wallMat;

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);

    if (displaceAmp > 0 && isSubdividable) {
      displaceRockGeometry(mesh, displaceAmp, displaceAmp * 0.65, matKind !== "ceiling");
    }

    assignTriplanarUVs(mesh, 2.2);
    assignWorldLightMapUV(mesh);
    scene.add(mesh);

    if (matKind === "beacon") {
      const strip = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.72, 0.05, d * 0.72)), beaconRuneMat);
      strip.position.set((x0 + x1) * 0.5, y1 + 0.025, (z0 + z1) * 0.5);
      scene.add(strip);
    }

    return b;
  };

  /** Adds a jagged rock rib arch framing a cave tunnel corridor (matches mountain labyrinth look). */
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
      // Left & right protruding stone buttresses + craggy overhead lintel
      addBox(cx - halfSpan - sideWidth, 0, cz - ribDepth * 0.5, cx - halfSpan, 4.0, cz + ribDepth * 0.5, 3, false, "rock", 0.14);
      addBox(cx + halfSpan, 0, cz - ribDepth * 0.5, cx + halfSpan + sideWidth, 4.0, cz + ribDepth * 0.5, 3, false, "rock", 0.14);
      addBox(cx - halfSpan - sideWidth, archClearHeight, cz - ribDepth * 0.55, cx + halfSpan + sideWidth, 4.0, cz + ribDepth * 0.55, 3, false, "rock", 0.16);
      // Angled shoulder bevels inside upper corners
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

  // Floor and Craggy Mountain Ceiling
  addBox(-12, -1, -12, 12, 0, 12, 0, true, "floor", 0);
  addBox(-12, 4, -12, 12, 5, 12, 0, true, "ceiling", 0.12);

  // Outer Mountain Cavern Perimeter
  addBox(-13, 0, -13, 13, 4, -12, 0, true, "wall", 0.12);
  addBox(-13, 0, 12, 13, 4, 13, 0, true, "wall", 0.12);
  addBox(-13, 0, -13, -12, 4, 13, 0, true, "wall", 0.12);
  addBox(12, 0, -13, 13, 4, 13, 0, true, "wall", 0.12);

  // Interior Carved Mountain Labyrinth Walls
  addBox(-12, 0, -3, -4, 4, -2.55, 0, true, "wall", 0.12);
  addBox(0, 0, -3, 12, 4, -2.55, 0, true, "wall", 0.12);
  addBox(3, 0, -12, 3.45, 4, -6, 0, true, "wall", 0.12);
  addBox(-4, 0, 3, -3.55, 4, 12, 0, true, "wall", 0.12);

  // Additional Subterranean Labyrinth Partition (creates deeper twisty mountain passages)
  addBox(3.45, 0, 2.2, 12, 4, 2.65, 0, true, "wall", 0.12);
  addBox(-8.2, 0, -8.5, -7.75, 4, -3, 0, true, "wall", 0.12);

  // Jagged Cave Stalagmite Pillars & Fallen Boulder Outcrops
  addBox(-1, 0, -8, 0.2, 4, -6.8, 0, true, "rock", 0.18);
  addBox(5.2, 0, -0.5, 6.4, 4, 0.7, 0, true, "rock", 0.18);
  addBox(-2.2, 0, 4.6, -1.1, 4, 5.7, 0, true, "rock", 0.17);
  addBox(7, 0, -1, 8.5, 1.25, 0.3, 0, true, "rock", 0.15);
  addBox(-9, 0, -1, -7.6, 0.95, 0.2, 0, true, "rock", 0.14);
  addBox(8, 0, 8, 9.4, 1.7, 9.4, 0, true, "rock", 0.16);
  addBox(-12, 0, -8, -10, 2.2, -6.4, 0, true, "rock", 0.16);

  // Hypnotic Receding Cave Tunnel Ribs (cleanly framing spawn view and labyrinth passages)
  for (const cz of [10.4, 8.2, 6.0, 3.8]) {
    addCaveRibArch(0, cz, 2.45, 0.36, "z", 2.7);
  }
  for (const cz of [1.5, -0.7, -2.8]) {
    addCaveRibArch(-1.9, cz, 1.85, 0.36, "z", 2.7);
  }
  for (const cz of [-5.0, -7.2, -9.4]) {
    addCaveRibArch(-3.6, cz, 1.95, 0.36, "z", 2.7);
  }
  // Cross-corridor rock ribs (East & West cavern tunnels)
  for (const cx of [1.6, 4.1, 9.8]) {
    addCaveRibArch(cx, 0.0, 1.75, 0.36, "x", 2.65);
  }
  for (const cx of [-5.8, -8.8]) {
    addCaveRibArch(cx, 6.8, 1.85, 0.38, "x", 2.75);
  }
  for (const cz of [-5.4, -8.2]) {
    addCaveRibArch(7.6, cz, 2.1, 0.38, "z", 2.75);
  }

  // Carved Stone Threshold Pad at Cave Entrance Spawn (0, 9)
  addBox(-1.5, 0, 7.8, 1.5, 0.08, 10.2, 3, false, "rock", 0.04);

  // Jagged Corner Spore Fissure Outcrops matching VENT_POSITIONS
  for (const [vx, vy, vz] of VENT_POSITIONS) {
    const sx = vx < 0 ? -11.95 : 11.15;
    const sz = vz < 0 ? -11.95 : 11.15;
    addBox(sx, vy - 0.55, sz, sx + 0.8, vy + 0.55, sz + 0.8, 3, false, "rock", 0.18);
  }

  const flowers: FlowerState[] = FLOWER_SPOTS.map((s, i) => {
    addBox(s.f[0] - 0.8, 0, s.f[1] - 0.8, s.f[0] + 0.8, 0.14, s.f[1] + 0.8, 3, false, "rock", 0.06);
    const box = addBox(s.f[0] - 0.25, 0, s.f[1] - 0.25, s.f[0] + 0.25, 1.1, s.f[1] + 0.25, 2, true, "flower", 0);
    const beacon = addBox(s.b[0], 0, s.b[1], s.b[0] + 0.8, 0.85, s.b[1] + 0.8, 1, true, "beacon", 0.06);
    beacon.flower = i;

    const { g, head, pm, light } = createFlowerMesh(s.f[0], s.f[1]);
    scene.add(g);

    return {
      x: s.f[0],
      z: s.f[1],
      i,
      state: 0,
      hp: 100,
      bloomT: 0,
      charge: 0,
      g,
      head,
      pm,
      light,
      warned: false,
      box,
    };
  });

  // Timed LiDAR Light-Painted Point Cloud (fades back into darkness after PAINT_LIFETIME_SEC)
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
          float fade = 1.0 - smoothstep(uLifetime * 0.4, uLifetime, age);
          vAlpha = (aBirth < -1000.0) ? 0.0 : clamp(fade, 0.0, 1.0);
          vColor = aColor;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = max(1.0, (0.026 * uScale) / max(0.25, -mvPosition.z));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.01) discard;
          gl_FragColor = vec4(vColor, vAlpha * 0.9);
        }
      `,
      transparent: true,
      depthWrite: false,
    })
  );

  const pts = new THREE.Points(geo, pointMat);
  pts.frustumCulled = false;
  scene.add(pts);

  // Ambient Airborne Cave Spores (concentrated in a 12x4x12m volume around the explorer)
  const spPos = new Float32Array(MAX_AMBIENT_SPORES * 3);
  const spCol = new Float32Array(MAX_AMBIENT_SPORES * 3);
  const spPhase = new Float32Array(MAX_AMBIENT_SPORES);
  const spSize = new Float32Array(MAX_AMBIENT_SPORES);
  for (let i = 0; i < MAX_AMBIENT_SPORES; i++) {
    spPos[i * 3] = Math.random() * 12.0;
    spPos[i * 3 + 1] = 0.25 + Math.random() * 3.45;
    spPos[i * 3 + 2] = Math.random() * 12.0;
    spPhase[i] = Math.random() * Math.PI * 2;
    spSize[i] = 0.75 + Math.random() * 1.15;

    // Toxic green spore palette (phosphor emerald & mossy lime shades)
    const shade = 0.7 + Math.random() * 0.3;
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
          // Wrap XZ seamlessly in a 12x12m volume around the explorer's camera
          p.x = mod(p.x - cameraPosition.x + 6.0, 12.0) + cameraPosition.x - 6.0;
          p.z = mod(p.z - cameraPosition.z + 6.0, 12.0) + cameraPosition.z - 6.0;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          float dist = max(0.35, -mvPosition.z);
          float distFade = 1.0 - smoothstep(4.5, 9.5, dist);
          float nearFade = smoothstep(0.35, 0.75, dist);
          float pulse = 0.78 + 0.22 * sin(uTime * 2.1 + aPhase * 3.0);
          vAlpha = distFade * nearFade * pulse * (0.72 + 0.24 * uToxicity);
          vColor = mix(aColor, vec3(0.45, 1.0, 0.48), uToxicity * 0.35);
          gl_PointSize = clamp((0.16 * aSize * uScale) / dist, 5.0, 44.0);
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

  // Spore Points (Short-lived viral particles & drifting viral colony wisps)
  const vpos = new Float32Array(MAX_SPORE_POINTS * 3);
  const vcol = new Float32Array(MAX_SPORE_POINTS * 3);
  const vbirth = new Float32Array(MAX_SPORE_POINTS).fill(-1e9);
  const vgeo = track(new THREE.BufferGeometry());
  vgeo.setAttribute("position", new THREE.BufferAttribute(vpos, 3));
  vgeo.setAttribute("color", new THREE.BufferAttribute(vcol, 3));

  const vpts = new THREE.Points(
    vgeo,
    track(
      new THREE.PointsMaterial({
        size: 0.18,
        map: sporeTex,
        vertexColors: true,
        sizeAttenuation: true,
        transparent: true,
        alphaTest: 0.15,
        depthWrite: false,
      })
    )
  );
  vpts.frustumCulled = false;
  scene.add(vpts);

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

  // Mate: Pale ethereal sphere floating in from the outer abyss
  const mate = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.22, 12, 10)),
    track(new THREE.MeshBasicMaterial({ color: 0xfff2c8 }))
  );
  scene.add(mate);
  const mateLight = new THREE.PointLight(0xfff2c8, 1.2, 10, 1.5);
  mate.add(mateLight);

  return {
    boxes,
    flowers,
    viruses: [],
    mate,
    mateLight,
    geo,
    pos,
    col,
    birth,
    pointMat,
    ambientSporeMat,
    vgeo,
    vpos,
    vcol,
    vbirth,
    beamFX: {
      lineGeo,
      linePos,
      lineCol,
      lineMat,
      maxBeams,
      fadeAlpha: 0,
    },
    lightMapTex,
    lightMapData,
    lightMapFloat,
    lightMapSize: LIGHTMAP_SIZE,
    lightMapDirty: false,
    headIdx: 0,
    totalCount: 0,
    vh: 0,
    lure: 0,
    suitFilter: 100,
    toxicityWarnStage: 0,
    spawnT: 0,
    now: 0,
    ended: false,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
