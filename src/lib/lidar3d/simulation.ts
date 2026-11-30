import * as THREE from "three";
import { FLOWER_NAMES, MAX_CAVE_SURVIVAL_SEC, MAX_LIDAR_POINTS, MAX_SPORE_POINTS, VENT_POSITIONS } from "./level";
import { FlowerState, LevelBox, LidarWorld, LoseReason } from "./types";

export interface LidarCallbacks {
  onMessage: (text: string) => void;
  onSelectCue: () => void;
  onPowerupCue: () => void;
  onSporeBurnCue: () => void;
  onHazardCue?: () => void;
  onPromptVisible: (visible: boolean) => void;
  onLureProgress: (progress: number) => void;
  onSuitFilter?: (percent: number, remainingSec: number) => void;
  onBloomProgress?: (progress: number) => void;
  onFinish: (win: boolean, reason?: LoseReason) => void;
}

const rayOrigin = [0, 0, 0];
const rayDir = [0, 0, 0];

function castRay(boxes: LevelBox[]): { t: number; box: LevelBox | null; axis: number } {
  let best = 40;
  let bb: LevelBox | null = null;
  let ba = 0;

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    let t0 = 0;
    let t1 = best;
    let ax = -1;
    let ok = true;

    for (let a = 0; a < 3; a++) {
      const inv = 1 / rayDir[a];
      let ta = (b.min[a] - rayOrigin[a]) * inv;
      let tb = (b.max[a] - rayOrigin[a]) * inv;
      if (ta > tb) {
        const s = ta;
        ta = tb;
        tb = s;
      }
      if (ta > t0) {
        t0 = ta;
        ax = a;
      }
      if (tb < t1) t1 = tb;
      if (t0 > t1) {
        ok = false;
        break;
      }
    }
    if (ok && ax >= 0 && t0 < best) {
      best = t0;
      bb = b;
      ba = ax;
    }
  }
  return { t: best, box: bb, axis: ba };
}

function paintLightMap(
  world: LidarWorld,
  wx: number,
  wz: number,
  r: number,
  g: number,
  b: number,
  radiusTexels: number,
  strength: number
) {
  const size = world.lightMapSize;
  const cx = Math.floor(((wx + 13) / 26) * size);
  const cz = Math.floor(((wz + 13) / 26) * size);
  const fdata = world.lightMapFloat;
  const data = world.lightMapData;
  const radSq = radiusTexels * radiusTexels;

  for (let dz = -radiusTexels; dz <= radiusTexels; dz++) {
    const gz = cz + dz;
    if (gz < 0 || gz >= size) continue;
    for (let dx = -radiusTexels; dx <= radiusTexels; dx++) {
      const gx = cx + dx;
      if (gx < 0 || gx >= size) continue;
      const d2 = dx * dx + dz * dz;
      if (d2 > radSq) continue;

      const falloff = (1 - Math.sqrt(d2) / (radiusTexels + 0.35)) * strength;
      const fIdx = (gz * size + gx) * 3;
      const dIdx = (gz * size + gx) * 4;
      fdata[fIdx] = Math.min(255, fdata[fIdx] + r * falloff);
      fdata[fIdx + 1] = Math.min(255, fdata[fIdx + 1] + g * falloff);
      fdata[fIdx + 2] = Math.min(255, fdata[fIdx + 2] + b * falloff);
      data[dIdx] = Math.round(fdata[fIdx]);
      data[dIdx + 1] = Math.round(fdata[fIdx + 1]);
      data[dIdx + 2] = Math.round(fdata[fIdx + 2]);
    }
  }
  world.lightMapDirty = true;
}

function addLidarPoint(world: LidarWorld, t: number, b: LevelBox, ax: number, isFocus: boolean): [number, number, number] {
  const i = world.headIdx * 3;
  // Offset slightly back toward ray origin to prevent z-fighting against solid wall meshes
  const ptT = Math.max(0.05, t - 0.012);
  const px = rayOrigin[0] + rayDir[0] * ptT;
  const py = rayOrigin[1] + rayDir[1] * ptT;
  const pz = rayOrigin[2] + rayDir[2] * ptT;
  world.pos[i] = px;
  world.pos[i + 1] = py;
  world.pos[i + 2] = pz;

  let r: number;
  let g: number;
  let bl: number;
  if (b.t === 1) {
    // Beacon: Gold / Amber
    r = 1;
    g = 0.72;
    bl = 0.18;
  } else if (b.t === 2) {
    // Flower: Magenta
    r = 1;
    g = 0.35;
    bl = 0.72;
  } else if (b.t === 3) {
    // Architectural Trims (arches, ribs, trusses, vents): Luminous Phosphor Mint / Teal
    const f = Math.min(1, t / 24);
    const sh = ax === 1 ? 1.0 : 0.78;
    r = (0.35 - 0.22 * f) * sh;
    g = (1.0 - 0.38 * f) * sh;
    bl = (0.76 - 0.32 * f) * sh;
  } else {
    // Building Walls & Floors: Cyan / Blue depth attenuation with warm tint if painted by focused beam
    const f = Math.min(1, t / 24);
    const sh = ax === 1 ? 1 : 0.68;
    if (isFocus) {
      r = (0.95 - 0.55 * f) * sh;
      g = (0.98 - 0.45 * f) * sh;
      bl = (0.65 - 0.4 * f) * sh;
    } else {
      r = (0.75 - 0.65 * f) * sh;
      g = (1 - 0.65 * f) * sh;
      bl = (1 - 0.1 * f) * sh;
    }
  }

  world.col[i] = r;
  world.col[i + 1] = g;
  world.col[i + 2] = bl;
  world.birth[world.headIdx] = world.now;

  world.headIdx = (world.headIdx + 1) % MAX_LIDAR_POINTS;
  if (world.totalCount < MAX_LIDAR_POINTS) world.totalCount++;
  return [px, py, pz];
}

/** Casts a conical LiDAR paint pulse or focused beam from the camera aim, visually projecting from the tool nozzle. */
export function emitLidarScan(
  world: LidarWorld,
  camera: THREE.PerspectiveCamera,
  rays: number,
  cone: number,
  weight: number,
  callbacks: Pick<LidarCallbacks, "onMessage" | "onSelectCue">,
  muzzlePos?: THREE.Vector3
) {
  camera.updateMatrixWorld();
  const m = camera.matrixWorld.elements;
  const tc = Math.tan(cone);
  rayOrigin[0] = m[12];
  rayOrigin[1] = m[13];
  rayOrigin[2] = m[14];

  const isFocus = weight >= 0.5;
  const beamOriginX = muzzlePos ? muzzlePos.x : rayOrigin[0];
  const beamOriginY = muzzlePos ? muzzlePos.y : rayOrigin[1] - 0.18;
  const beamOriginZ = muzzlePos ? muzzlePos.z : rayOrigin[2];

  const { beamFX } = world;
  const beamStride = Math.max(1, Math.floor(rays / (isFocus ? 14 : 24)));
  const lightStride = isFocus ? 4 : 9;
  let beamCount = 0;

  for (let k = 0; k < rays; k++) {
    const r = Math.sqrt(Math.random()) * tc;
    const th = Math.random() * 6.2832;
    const c = Math.cos(th) * r;
    const s = Math.sin(th) * r;

    const x = -m[8] + m[0] * c + m[4] * s;
    const y = -m[9] + m[1] * c + m[5] * s;
    const z = -m[10] + m[2] * c + m[6] * s;
    const len = Math.hypot(x, y, z);

    rayDir[0] = x / len || 1e-9;
    rayDir[1] = y / len || 1e-9;
    rayDir[2] = z / len || 1e-9;

    const hit = castRay(world.boxes);

    for (let v = 0; v < world.viruses.length; v++) {
      const vi = world.viruses[v];
      const ox = rayOrigin[0] - vi.p[0];
      const oy = rayOrigin[1] - vi.p[1];
      const oz = rayOrigin[2] - vi.p[2];

      const bq = ox * rayDir[0] + oy * rayDir[1] + oz * rayDir[2];
      const disc = bq * bq - (ox * ox + oy * oy + oz * oz - 0.12);
      if (disc > 0) {
        const ts = -bq - Math.sqrt(disc);
        if (ts > 0 && ts < hit.t) {
          const j = world.vh * 3;
          world.vpos[j] = rayOrigin[0] + rayDir[0] * ts;
          world.vpos[j + 1] = rayOrigin[1] + rayDir[1] * ts;
          world.vpos[j + 2] = rayOrigin[2] + rayDir[2] * ts;
          world.vbirth[world.vh] = world.now;
          world.vh = (world.vh + 1) % MAX_SPORE_POINTS;
          vi.hp -= weight;
        }
      }
    }

    if (hit.box) {
      const [hx, hy, hz] = addLidarPoint(world, hit.t, hit.box, hit.axis, isFocus);

      if (k % lightStride === 0) {
        if (isFocus) {
          paintLightMap(world, hx, hz, 255, 205, 115, 3, 0.42);
        } else {
          paintLightMap(world, hx, hz, 75, 205, 175, 4, 0.24);
        }
      }

      if (k % beamStride === 0 && beamCount < beamFX.maxBeams) {
        const bi = beamCount * 6;
        beamFX.linePos[bi] = beamOriginX;
        beamFX.linePos[bi + 1] = beamOriginY;
        beamFX.linePos[bi + 2] = beamOriginZ;
        beamFX.linePos[bi + 3] = hx;
        beamFX.linePos[bi + 4] = hy;
        beamFX.linePos[bi + 5] = hz;

        if (isFocus) {
          beamFX.lineCol[bi] = 1.0;
          beamFX.lineCol[bi + 1] = 0.85;
          beamFX.lineCol[bi + 2] = 0.25;
          beamFX.lineCol[bi + 3] = 1.0;
          beamFX.lineCol[bi + 4] = 0.95;
          beamFX.lineCol[bi + 5] = 0.6;
        } else {
          beamFX.lineCol[bi] = 0.22;
          beamFX.lineCol[bi + 1] = 0.88;
          beamFX.lineCol[bi + 2] = 0.95;
          beamFX.lineCol[bi + 3] = 0.3;
          beamFX.lineCol[bi + 4] = 1.0;
          beamFX.lineCol[bi + 5] = 0.65;
        }
        beamCount++;
      }

      if (hit.box.t === 1 && hit.box.flower !== undefined) {
        const fl = world.flowers[hit.box.flower];
        if (fl.state === 0) {
          hit.box.hits += weight;
          if (hit.box.hits >= 90) {
            fl.state = 1;
            callbacks.onSelectCue();
            callbacks.onMessage(`${FLOWER_NAMES[fl.i]} is charged! Stand near it and hold [E] / [A] to bloom.`);
          }
        }
      }
    }
  }

  if (beamCount > 0) {
    beamFX.fadeAlpha = isFocus ? 0.85 : 0.48;
    beamFX.lineGeo.attributes.position.needsUpdate = true;
    beamFX.lineGeo.attributes.color.needsUpdate = true;
    beamFX.lineGeo.setDrawRange(0, beamCount * 2);
  }

  world.geo.attributes.position.needsUpdate = true;
  world.geo.attributes.aColor.needsUpdate = true;
  world.geo.attributes.aBirth.needsUpdate = true;
  world.geo.setDrawRange(0, world.totalCount);
}

/** Resolves circle-vs-AABB horizontal player collision against solid level geometry. */
export function resolvePlayerCollision(boxes: LevelBox[], px: number, pz: number): [number, number] {
  const radius = 0.35;
  let nx = px;
  let nz = pz;

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.collide === false || b.t || b.max[1] < 0.5 || b.min[1] > 1.2) continue;
    const cx = Math.max(b.min[0], Math.min(nx, b.max[0]));
    const cz = Math.max(b.min[2], Math.min(nz, b.max[2]));
    const dx = nx - cx;
    const dz = nz - cz;
    const q = dx * dx + dz * dz;
    if (q < radius * radius && q > 1e-8) {
      const l = Math.sqrt(q);
      nx = cx + (dx / l) * radius;
      nz = cz + (dz / l) * radius;
    }
  }
  return [nx, nz];
}

/** Advances flower blooming, viral spore attacks, mate summon meter, and win/loss checks. */
export function updateLidarSimulation(
  world: LidarWorld,
  px: number,
  pz: number,
  dt: number,
  isHoldingBloom: boolean,
  callbacks: LidarCallbacks
) {
  let bloom = 0;
  let near: FlowerState | null = null;

  for (const f of world.flowers) {
    if (f.state === 2 && f.hp > 0) bloom++;
    const dx = px - f.x;
    const dz = pz - f.z;
    if (f.state === 1 && dx * dx + dz * dz < 2.6) {
      near = f;
    }
  }

  if (near) {
    callbacks.onPromptVisible(true);
    if (isHoldingBloom) {
      near.bloomT += dt;
      callbacks.onBloomProgress?.(Math.min(1, near.bloomT / 2));
      if (near.bloomT >= 2) {
        near.state = 2;
        near.g.visible = true;
        near.bloomT = 0;
        world.spawnT = Math.min(world.spawnT, 4);
        paintLightMap(world, near.x, near.z, 255, 110, 185, 8, 0.72);
        callbacks.onBloomProgress?.(0);
        callbacks.onPowerupCue();
        callbacks.onMessage(`${FLOWER_NAMES[near.i]} blooms! The scent calls your mate, but attracts viral spores.`);
      }
    } else {
      near.bloomT = 0;
      callbacks.onBloomProgress?.(0);
    }
  } else {
    callbacks.onPromptVisible(false);
    callbacks.onBloomProgress?.(0);
  }

  // Spore Spawning
  if (bloom > 0) {
    world.spawnT -= dt;
    if (world.spawnT <= 0 && world.viruses.length < 5) {
      world.spawnT = Math.max(6, 15 - 2.5 * bloom);
      const vt = VENT_POSITIONS[Math.floor(Math.random() * 4)];
      world.viruses.push({ p: [vt[0], vt[1], vt[2]], hp: 70, ph: Math.random() * 6 });
      callbacks.onMessage(
        `A viral spore drifts in from the ${vt[2] < 0 ? "north" : "south"}-${vt[0] > 0 ? "east" : "west"} vent!`
      );
    }
  }

  // Spores Movement, Infection & Direct Explorer Proximity Exposure
  let closeSporeExposure = 0;
  for (let i = world.viruses.length - 1; i >= 0; i--) {
    const v = world.viruses[i];
    if (v.hp <= 0) {
      world.viruses.splice(i, 1);
      world.suitFilter = Math.min(100, world.suitFilter + 2.5);
      callbacks.onSporeBurnCue();
      callbacks.onMessage("Spore burned away! (+Filter relief)");
      continue;
    }

    const pdx = px - v.p[0];
    const pdz = pz - v.p[2];
    if (pdx * pdx + pdz * pdz < 5.76) {
      closeSporeExposure += 2.2;
    }

    let tg: FlowerState | null = null;
    let bd = 1e9;
    for (const f of world.flowers) {
      if (f.state === 2 && f.hp > 0) {
        const q = (f.x - v.p[0]) * (f.x - v.p[0]) + (f.z - v.p[2]) * (f.z - v.p[2]);
        if (q < bd) {
          bd = q;
          tg = f;
        }
      }
    }

    if (tg) {
      const dx = tg.x - v.p[0];
      const dy = 1.1 - v.p[1];
      const dz = tg.z - v.p[2];
      const len = Math.hypot(dx, dy, dz);
      if (len > 0.6) {
        const sp = (0.9 * dt) / len;
        v.p[0] += dx * sp;
        v.p[1] += dy * sp;
        v.p[2] += dz * sp;
      } else {
        tg.hp -= 9 * dt;
        if (!tg.warned) {
          tg.warned = true;
          callbacks.onMessage(`${FLOWER_NAMES[tg.i]} is being infected! Burn the spore!`);
        }
        if (tg.hp <= 0) {
          tg.state = 3;
          callbacks.onMessage(`${FLOWER_NAMES[tg.i]} has withered.`);
        }
      }
    }
  }

  // Airborne Cave Virus Contamination (5:00 baseline survival inside the cave)
  const baseDrainPerSec = 100 / MAX_CAVE_SURVIVAL_SEC;
  const activeColonyDrain = world.viruses.length * 0.06;
  world.suitFilter = Math.max(0, world.suitFilter - (baseDrainPerSec + activeColonyDrain + closeSporeExposure) * dt);
  const remainingSec = Math.max(0, Math.ceil((world.suitFilter / 100) * MAX_CAVE_SURVIVAL_SEC));
  callbacks.onSuitFilter?.(Math.max(0, Math.round(world.suitFilter)), remainingSec);

  if (world.suitFilter <= 10 && world.toxicityWarnStage < 3) {
    world.toxicityWarnStage = 3;
    callbacks.onHazardCue?.();
    callbacks.onMessage("CRITICAL: Helmet filter failing! Viral spores entering suit!");
  } else if (world.suitFilter <= 25 && world.toxicityWarnStage < 2) {
    world.toxicityWarnStage = 2;
    callbacks.onHazardCue?.();
    callbacks.onMessage("WARNING: Toxic cave atmosphere! 25% helmet filter left.");
  } else if (world.suitFilter <= 50 && world.toxicityWarnStage < 1) {
    world.toxicityWarnStage = 1;
    callbacks.onHazardCue?.();
    callbacks.onMessage("Spore buildup detected — 50% helmet filter remaining.");
  }

  // Lure Meter Progress
  world.lure = Math.min(100, world.lure + bloom * 1.2 * dt);
  callbacks.onLureProgress(Math.round(world.lure));

  const p = world.lure / 100;
  world.mate.position.set(-32 + 32 * p, 2 - 0.4 * p, -32 + 34 * p);
  world.mate.scale.setScalar(1 + 0.25 * Math.sin(world.now * 0.004));

  if (world.lure >= 100) {
    world.ended = true;
    callbacks.onFinish(true);
  } else if (world.suitFilter <= 0) {
    world.ended = true;
    callbacks.onFinish(false, "virus");
  } else if (world.flowers.every((f) => f.state === 3)) {
    world.ended = true;
    callbacks.onFinish(false, "flowers");
  }
}

/** Updates flower swaying/withering animations, dynamic lights, paint beams, and fades expired spore flashes. */
export function animateLidarWorld(world: LidarWorld, dt = 0.016) {
  const t = world.now / 1000;
  world.flowers.forEach((f) => {
    const g = f.g;
    if (f.state === 2) {
      const sick = 1 - f.hp / 100;
      g.rotation.z = 0.14 * Math.sin(t * 1.3 + f.i) + sick * 0.25;
      g.rotation.x = 0.09 * Math.cos(t * 1.1 + f.i);
      const pu = 1 + 0.2 * Math.sin(t * 3.2 + f.i * 1.3);
      f.head.scale.setScalar(pu);
      f.pm.color.setHSL(
        0.92 - 0.62 * sick,
        0.9 - 0.3 * sick,
        0.5 + 0.12 * Math.sin(t * 3.2 + f.i * 1.3) - 0.15 * sick
      );
      f.head.rotation.x = sick * 0.9;
      f.light.intensity = (1.6 + 0.55 * Math.sin(t * 3.2 + f.i * 1.3)) * (1 - 0.7 * sick);
    } else if (f.state === 3) {
      g.visible = true;
      g.rotation.z = 0.5;
      f.head.scale.setScalar(0.7);
      f.pm.color.setHex(0x3a2f33);
      f.light.intensity = 0;
    } else {
      f.light.intensity = 0;
    }
  });

  if (world.beamFX.fadeAlpha > 0) {
    world.beamFX.fadeAlpha = Math.max(0, world.beamFX.fadeAlpha - dt * 5.5);
    world.beamFX.lineMat.opacity = world.beamFX.fadeAlpha;
    if (world.beamFX.fadeAlpha <= 0.001) {
      world.beamFX.lineGeo.setDrawRange(0, 0);
    }
  }

  world.pointMat.uniforms.uNow.value = world.now;
  world.ambientSporeMat.uniforms.uTime.value = t;
  world.ambientSporeMat.uniforms.uToxicity.value = Math.min(
    1,
    (100 - world.suitFilter) / 100 + world.viruses.length * 0.08
  );

  // Subtle airborne spore wisps drifting off active viral colonies
  for (let i = 0; i < world.viruses.length; i++) {
    const v = world.viruses[i];
    const j = world.vh * 3;
    world.vpos[j] = v.p[0] + (Math.random() - 0.5) * 0.45;
    world.vpos[j + 1] = v.p[1] + (Math.random() - 0.5) * 0.45;
    world.vpos[j + 2] = v.p[2] + (Math.random() - 0.5) * 0.45;
    world.vbirth[world.vh] = world.now - 350;
    world.vh = (world.vh + 1) % MAX_SPORE_POINTS;
  }

  // Fade painted lightmap back down to pitch darkness over time
  const fdata = world.lightMapFloat;
  const data = world.lightMapData;
  const texelCount = world.lightMapSize * world.lightMapSize;
  const expDecay = Math.exp(-0.24 * dt);
  const linDecay = 8.5 * dt;
  let anyChanged = world.lightMapDirty;

  for (let tIdx = 0; tIdx < texelCount; tIdx++) {
    const fBase = tIdx * 3;
    const fr = fdata[fBase];
    const fg = fdata[fBase + 1];
    const fb = fdata[fBase + 2];
    if (fr > 0 || fg > 0 || fb > 0) {
      const nr = Math.max(0, fr * expDecay - linDecay);
      const ng = Math.max(0, fg * expDecay - linDecay);
      const nb = Math.max(0, fb * expDecay - linDecay);
      fdata[fBase] = nr;
      fdata[fBase + 1] = ng;
      fdata[fBase + 2] = nb;
      const dBase = tIdx * 4;
      data[dBase] = Math.round(nr);
      data[dBase + 1] = Math.round(ng);
      data[dBase + 2] = Math.round(nb);
      anyChanged = true;
    }
  }

  if (anyChanged) {
    world.lightMapTex.needsUpdate = true;
    world.lightMapDirty = false;
  }

  for (let i = 0; i < MAX_SPORE_POINTS; i++) {
    const a = (world.now - world.vbirth[i]) / 1000;
    const k = a > 1.2 ? 0 : 1 - a / 1.2;
    const j = i * 3;
    world.vcol[j] = k;
    world.vcol[j + 1] = 0.12 * k;
    world.vcol[j + 2] = 0.25 * k;
  }
  world.vgeo.attributes.position.needsUpdate = true;
  world.vgeo.attributes.color.needsUpdate = true;
}
