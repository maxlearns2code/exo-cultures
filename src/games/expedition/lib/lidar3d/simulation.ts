import * as THREE from "three";
import { MAX_CAVE_SURVIVAL_SEC, MAX_LIDAR_POINTS } from "./level";
import { LevelBox, LidarWorld, LoseReason } from "./types";

export interface LidarCallbacks {
  onMessage: (text: string) => void;
  onDoorLocked?: () => void;
  onExitCave?: () => void;
  onSelectCue: () => void;
  onPowerupCue: () => void;
  onHazardCue?: () => void;
  onScreamCue?: () => void;
  onBloodHitCue?: () => void;
  onPromptText?: (text: string | null) => void;
  onInteractProgress?: (progress: number) => void;
  onTelemetry?: (data: {
    suitFilter: number;
    suitHealth: number;
    visorBlood: number;
    cameraFlinch: number;
    flashlightFlicker: number;
    remainingSec: number;
    blurPx: number;
    energy: number;
    isHiddenInDark: boolean;
    doorLocked: boolean;
    cureApplied: boolean;
    alertedAliens: number;
  }) => void;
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

function hasLineOfSight(boxes: LevelBox[], x0: number, z0: number, x1: number, z1: number): boolean {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.1) return true;
  rayOrigin[0] = x0;
  rayOrigin[1] = 1.25;
  rayOrigin[2] = z0;
  rayDir[0] = dx / dist;
  rayDir[1] = 0;
  rayDir[2] = dz / dist;
  const hit = castRay(boxes);
  return hit.t >= dist - 0.25;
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

function spawnBloodBurst(world: LidarWorld, x: number, y: number, z: number, count: number) {
  const fx = world.bloodFX;
  for (let k = 0; k < count; k++) {
    const idx = fx.headIdx;
    const i3 = idx * 3;
    fx.pos[i3] = x + (Math.random() - 0.5) * 0.25;
    fx.pos[i3 + 1] = y + (Math.random() - 0.5) * 0.25;
    fx.pos[i3 + 2] = z + (Math.random() - 0.5) * 0.25;
    const angle = Math.random() * Math.PI * 2;
    const spd = 0.8 + Math.random() * 2.4;
    fx.vel[i3] = Math.cos(angle) * spd;
    fx.vel[i3 + 1] = 0.8 + Math.random() * 2.1;
    fx.vel[i3 + 2] = Math.sin(angle) * spd;
    const life = 0.65 + Math.random() * 0.75;
    fx.life[idx] = life;
    fx.maxLife[idx] = life;
    fx.headIdx = (idx + 1) % fx.maxParticles;
  }
  fx.geo.attributes.position.needsUpdate = true;
}

function addWhitePaintPoint(world: LidarWorld, t: number, b: LevelBox, ax: number): [number, number, number] {
  const i = world.headIdx * 3;
  const ptT = Math.max(0.05, t - 0.012);
  const px = rayOrigin[0] + rayDir[0] * ptT;
  const py = rayOrigin[1] + rayDir[1] * ptT;
  const pz = rayOrigin[2] + rayDir[2] * ptT;
  world.pos[i] = px;
  world.pos[i + 1] = py;
  world.pos[i + 2] = pz;

  // Glowing white dots onto walls and floor, with subtle depth/angle shading
  const depthFade = 1.0 - Math.min(0.45, t / 32);
  const normalShade = ax === 1 ? 1.0 : 0.86;
  const w = depthFade * normalShade;

  let inBlood = false;
  if (py < 1.8) {
    for (let r = 0; r < world.bloodRegions.length; r++) {
      const reg = world.bloodRegions[r];
      const dx = px - reg.x;
      const dz = pz - reg.z;
      if (dx * dx + dz * dz <= reg.radius * reg.radius) {
        inBlood = true;
        break;
      }
    }
  }

  if (inBlood) {
    // Crimson LiDAR dots reveal blood pools, trails, and fallen explorers in pitch darkness
    world.col[i] = 0.92 * w;
    world.col[i + 1] = 0.12 * w;
    world.col[i + 2] = 0.16 * w;
  } else if (b.t === 4) {
    // Main Door frame highlight
    world.col[i] = 1.0 * w;
    world.col[i + 1] = 0.85 * w;
    world.col[i + 2] = 0.85 * w;
  } else if (b.t === 5) {
    // Locker highlight
    world.col[i] = 0.85 * w;
    world.col[i + 1] = 0.98 * w;
    world.col[i + 2] = 1.0 * w;
  } else {
    // Pure glowing white dots
    world.col[i] = w;
    world.col[i + 1] = w;
    world.col[i + 2] = w;
  }

  world.birth[world.headIdx] = world.now;
  world.headIdx = (world.headIdx + 1) % MAX_LIDAR_POINTS;
  if (world.totalCount < MAX_LIDAR_POINTS) world.totalCount++;
  return [px, py, pz];
}

/** Damages any infected alien caught inside the player's photonic LiDAR beam. */
export function damageAliensInBeam(
  world: LidarWorld,
  camera: THREE.PerspectiveCamera,
  dt: number,
  callbacks: LidarCallbacks
) {
  camera.updateMatrixWorld();
  const m = camera.matrixWorld.elements;
  const ox = m[12];
  const oy = m[13];
  const oz = m[14];
  const dx = -m[8];
  const dy = -m[9];
  const dz = -m[10];
  const dLen = Math.hypot(dx, dy, dz) || 1;
  const fx = dx / dLen;
  const fy = dy / dLen;
  const fz = dz / dLen;

  for (let i = 0; i < world.aliens.length; i++) {
    const alien = world.aliens[i];
    if (!alien.alive) continue;

    const tx = alien.x - ox;
    const ty = 0.85 - oy;
    const tz = alien.z - oz;
    const proj = tx * fx + ty * fy + tz * fz;
    if (proj <= 0.4 || proj > 14) continue;

    const px = ox + fx * proj;
    const py = oy + fy * proj;
    const pz = oz + fz * proj;
    const perpDist = Math.hypot(alien.x - px, 0.85 - py, alien.z - pz);
    if (perpDist > 1.05) continue;
    if (!hasLineOfSight(world.boxes, ox, oz, alien.x, alien.z)) continue;

    alien.hp = Math.max(0, alien.hp - 58 * dt);
    alien.hitFlash = 0.14;
    alien.alerted = true;
    alien.alertTimer = 2.0;
    if (!alien.revealed) {
      alien.revealed = true;
      alien.spriteMat.opacity = 1.0;
      alien.state = "chase";
    }
    if (alien.kind === "crawler" && alien.stunTimer <= 0) {
      alien.stunTimer = 0.26;
      alien.state = "stunned";
    }
    if (Math.random() < dt * 22) {
      spawnBloodBurst(world, alien.x, 0.85, alien.z, 3);
    }

    if (alien.hp <= 0) {
      alien.alive = false;
      alien.state = "dead";
      // Keep mesh/eyeLight in the scene graph (intensity=0) to avoid Three.js PointLight shader recompilation stall
      alien.spriteMat.visible = false;
      alien.eyeLight.intensity = 0;
      spawnBloodBurst(world, alien.x, 0.85, alien.z, 26);
      const isBrute = alien.kind === "brute";
      world.spawnBloodPool(alien.x, alien.z, isBrute ? 2.2 : 1.55);
      if (isBrute && Math.hypot(alien.x - ox, alien.z - oz) < 3.6 && !world.cureApplied) {
        world.suitFilter = Math.max(0, world.suitFilter - 8);
        callbacks.onHazardCue?.();
        callbacks.onMessage("SPORE BRUTE RUPTURED! Toxic cloud damaged your filter!");
      } else {
        callbacks.onMessage("INFECTED ENTITY ELIMINATED!");
      }
      callbacks.onPowerupCue?.();
    }
  }
}

/** Sprays glowing white dots from the light-painting gun onto cave walls and floor. */
export function emitLidarScan(
  world: LidarWorld,
  camera: THREE.PerspectiveCamera,
  rays: number,
  cone: number,
  weight: number,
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

    if (hit.box) {
      const [hx, hy, hz] = addWhitePaintPoint(world, hit.t, hit.box, hit.axis);

      if (k % lightStride === 0) {
        paintLightMap(world, hx, hz, 235, 242, 255, isFocus ? 3 : 4, isFocus ? 0.34 : 0.22);
      }

      if (k % beamStride === 0 && beamCount < beamFX.maxBeams) {
        const bi = beamCount * 6;
        beamFX.linePos[bi] = beamOriginX;
        beamFX.linePos[bi + 1] = beamOriginY;
        beamFX.linePos[bi + 2] = beamOriginZ;
        beamFX.linePos[bi + 3] = hx;
        beamFX.linePos[bi + 4] = hy;
        beamFX.linePos[bi + 5] = hz;

        beamFX.lineCol[bi] = 0.92;
        beamFX.lineCol[bi + 1] = 0.96;
        beamFX.lineCol[bi + 2] = 1.0;
        beamFX.lineCol[bi + 3] = 1.0;
        beamFX.lineCol[bi + 4] = 1.0;
        beamFX.lineCol[bi + 5] = 1.0;
        beamCount++;
      }
    }
  }

  if (beamCount > 0) {
    beamFX.fadeAlpha = isFocus ? 0.78 : 0.48;
    beamFX.lineGeo.attributes.position.needsUpdate = true;
    beamFX.lineGeo.attributes.color.needsUpdate = true;
    beamFX.lineGeo.setDrawRange(0, beamCount * 2);
  }

  world.geo.attributes.position.needsUpdate = true;
  world.geo.attributes.aColor.needsUpdate = true;
  world.geo.attributes.aBirth.needsUpdate = true;
  world.geo.setDrawRange(0, world.totalCount);
}

/** Resolves circle-vs-AABB horizontal player collision against solid cave geometry. */
export function resolvePlayerCollision(boxes: LevelBox[], px: number, pz: number): [number, number] {
  const radius = 0.35;
  let nx = px;
  let nz = pz;

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.collide === false || (b.t !== 0 && b.t !== 4 && b.t !== 5) || b.max[1] < 0.5 || b.min[1] > 1.2) continue;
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

/** Advances alien patrols, stealth-in-the-dark detection, 5-minute virus blur, Main Door, and Locker. */
export function updateLidarSimulation(
  world: LidarWorld,
  px: number,
  pz: number,
  dt: number,
  isHoldingInteract: boolean,
  isPainting: boolean,
  isSprinting: boolean,
  callbacks: LidarCallbacks
) {
  // Decay visor blood, camera flinch, and scream blur
  world.visorBlood = Math.max(0, world.visorBlood - dt * 0.22);
  world.cameraFlinch = Math.max(0, world.cameraFlinch - dt * 3.8);
  world.screamBlur = Math.max(0, world.screamBlur - dt * 1.4);

  // Stealth: Hidden in the dark when not spraying light and not sprinting
  world.isHiddenInDark = !isPainting && !isSprinting;
  world.isSprinting = isSprinting;

  // === MAIN DOOR & LOCKER INTERACTION ===
  const distToDoor = Math.hypot(px - world.mainDoor.x, pz - world.mainDoor.z);
  const distToLocker = Math.hypot(px - world.locker.x, pz - world.locker.z);

  let promptText: string | null = null;
  let interactProgress = 0;

  if (!world.mainDoor.locked && distToDoor < 2.65) {
    promptText = "PRESS [B] / [E] TO CLOSE & LOCK HEAVY MAIN DOOR";
    if (isHoldingInteract) {
      world.mainDoor.lockProgress = 1;
      interactProgress = 1;
      world.mainDoor.locked = true;
      world.mainDoor.doorPanel.position.x = 0;
      world.mainDoor.indicatorMat.color.setHex(0x22c55e);
      world.mainDoor.statusLight.color.setHex(0x22c55e);
      // Add solid door collision so virus is sealed inside
      world.boxes.push({
        min: [world.mainDoor.x - 1.05, 0, world.mainDoor.z - 0.2],
        max: [world.mainDoor.x + 1.05, 3.0, world.mainDoor.z + 0.2],
        t: 4,
        hits: 0,
        collide: true,
      });
      callbacks.onPowerupCue();
      callbacks.onMessage("MAIN DOOR LOCKED! Virus trapped inside — now it's time to open the LOCKER!");
      callbacks.onDoorLocked?.();
    }
  } else if (!world.locker.opened && distToLocker < 2.5) {
    if (!world.mainDoor.locked) {
      promptText = "LOCK THE MAIN DOOR FIRST TO TRAP THE VIRUS";
    } else {
      promptText = "PRESS [B] / [E] TO OPEN LOCKER";
      if (isHoldingInteract) {
        world.locker.openProgress = 1;
        interactProgress = 1;
        world.locker.opened = true;
        world.locker.doorMesh.rotation.y = -1.35;
        world.locker.doorMesh.position.set(-0.38, 0.925, 0.72);
        world.locker.indicatorMat.color.setHex(0x4ade80);
        world.locker.light.color.setHex(0x4ade80);
        world.exitDoor.indicatorMat.color.setHex(0x4ade80);
        world.exitDoor.statusLight.intensity = 2.6;
        callbacks.onPowerupCue();
        callbacks.onMessage("CURE RECOVERED! The cave is still infected — escape before 5:00 runs out!");
      }
    }
  } else if (world.locker.opened && !world.ended) {
    const distToExit = Math.hypot(px - -9.5, pz - 9.85);
    if (distToExit < 1.8) {
      callbacks.onExitCave?.();
    } else if (distToExit < 4.5) {
      promptText = "CAVE EXIT AHEAD — ESCAPE TO SURFACE";
    }
  } else {
    world.mainDoor.lockProgress = 0;
    world.locker.openProgress = 0;
  }

  callbacks.onPromptText?.(promptText);
  callbacks.onInteractProgress?.(interactProgress);

  // === HORROR MONSTER AI & PROXIMITY HAZARD ===
  let alertedCount = 0;
  let nearestDist = 99;
  const makingNoise = isSprinting || (isHoldingInteract && (distToDoor < 2.65 || distToLocker < 2.5));

  for (let i = 0; i < world.aliens.length; i++) {
    const alien = world.aliens[i];
    if (!alien.alive) continue;
    if (alien.hitFlash > 0) alien.hitFlash = Math.max(0, alien.hitFlash - dt);
    alien.spriteMat.color.setHex(alien.hitFlash > 0 ? 0xf43f5e : 0xe2e8f0);
    if (alien.attackCooldown > 0) alien.attackCooldown = Math.max(0, alien.attackCooldown - dt);
    if (alien.screamCooldown > 0) alien.screamCooldown = Math.max(0, alien.screamCooldown - dt);
    if (alien.lungeCooldown > 0) alien.lungeCooldown = Math.max(0, alien.lungeCooldown - dt);

    const dxP = px - alien.x;
    const dzP = pz - alien.z;
    const distToPlayer = Math.hypot(dxP, dzP);
    if (distToPlayer < nearestDist) nearestDist = distToPlayer;

    const los = distToPlayer < Math.max(alien.sightRange, 3.0) && hasLineOfSight(world.boxes, alien.x, alien.z, px, pz);
    const visualDetect = los && ((!world.isHiddenInDark && distToPlayer < alien.sightRange) || distToPlayer < 1.85);
    const acousticDetect = makingNoise && distToPlayer < alien.hearingRange;

    // Wall Lurker ambush reveal
    if (alien.kind === "lurker" && !alien.revealed) {
      if ((los && !world.isHiddenInDark && distToPlayer < 6.0) || distToPlayer < 2.3) {
        alien.revealed = true;
        alien.spriteMat.opacity = 1.0;
        alien.lungeCooldown = 1.1;
        alien.state = "chase";
        alien.alerted = true;
        alien.alertTimer = 4.5;
        callbacks.onHazardCue?.();
        callbacks.onMessage("WALL LURKER AMBUSH! It spotted your light!");
      }
    } else if (visualDetect) {
      if (!alien.alerted) {
        callbacks.onHazardCue?.();
        const label =
          alien.kind === "crawler"
            ? "INFECTED CRAWLER"
            : alien.kind === "screamer"
            ? "BLIND SCREAMER"
            : alien.kind === "lurker"
            ? "WALL LURKER"
            : alien.kind === "brute"
            ? "SPORE BRUTE"
            : "INFECTED ALIEN";
        callbacks.onMessage(`${label} SPOTTED YOU! Break line of sight and hide in the dark!`);
      }
      alien.alerted = true;
      alien.alertTimer = 3.5;
      alien.investigateX = px;
      alien.investigateZ = pz;
      if (alien.stunTimer <= 0) alien.state = "chase";

      // Blind Screamer shriek alerts nearby monsters & blurs vision
      if (alien.kind === "screamer" && alien.screamCooldown <= 0) {
        alien.screamCooldown = 8.0;
        world.screamBlur = 1.0;
        callbacks.onScreamCue?.();
        callbacks.onMessage("BLIND SCREAMER SHRIEKED! Nearby horrors heard you!");
        for (let j = 0; j < world.aliens.length; j++) {
          const other = world.aliens[j];
          if (other.alive && other.id !== alien.id && Math.hypot(other.x - alien.x, other.z - alien.z) < 11.5) {
            other.investigateX = px;
            other.investigateZ = pz;
            if (other.state === "patrol") other.state = "investigate";
            other.alertTimer = Math.max(other.alertTimer, 3.0);
          }
        }
      }
    } else if (acousticDetect) {
      alien.investigateX = px;
      alien.investigateZ = pz;
      if (alien.state === "patrol") alien.state = "investigate";
      if (!alien.alerted && alien.kind === "screamer") {
        callbacks.onHazardCue?.();
        callbacks.onMessage("BLIND SCREAMER HEARD YOUR FOOTSTEPS!");
      }
      alien.alerted = true;
      alien.alertTimer = 3.0;
    } else if (alien.alerted) {
      alien.alertTimer -= dt;
      if (alien.alertTimer <= 0) {
        alien.alerted = false;
        if (alien.state === "chase") alien.state = "investigate";
      }
    }

    if (alien.alerted) alertedCount++;

    // Movement by AI state
    if (alien.stunTimer > 0) {
      alien.stunTimer = Math.max(0, alien.stunTimer - dt);
      if (alien.stunTimer <= 0) alien.state = alien.alerted ? "chase" : "patrol";
    } else {
      let targetX = alien.x;
      let targetZ = alien.z;
      let moveSpeed = alien.speed;

      if (alien.state === "chase") {
        targetX = px;
        targetZ = pz;
        moveSpeed = alien.kind === "lurker" && alien.lungeCooldown > 0 ? alien.chaseSpeed * 1.3 : alien.chaseSpeed;
      } else if (alien.state === "investigate") {
        targetX = alien.investigateX;
        targetZ = alien.investigateZ;
        moveSpeed = alien.speed * 1.25;
        if (Math.hypot(targetX - alien.x, targetZ - alien.z) < 0.5) {
          alien.state = "patrol";
        }
      } else {
        const wp = alien.waypoints[alien.wpIndex];
        targetX = wp[0];
        targetZ = wp[1];
        if (Math.hypot(targetX - alien.x, targetZ - alien.z) < 0.45) {
          alien.wpIndex = (alien.wpIndex + 1) % alien.waypoints.length;
        }
      }

      const mdx = targetX - alien.x;
      const mdz = targetZ - alien.z;
      const mlen = Math.hypot(mdx, mdz);
      if (mlen > 0.05) {
        const step = Math.min(mlen, moveSpeed * dt);
        const nx = alien.x + (mdx / mlen) * step;
        const nz = alien.z + (mdz / mlen) * step;
        const [rx, rz] = resolvePlayerCollision(world.boxes, nx, nz);
        alien.x = rx;
        alien.z = rz;
        alien.yaw = Math.atan2(mdx, mdz);
      }
    }

    alien.mesh.position.set(alien.x, 0, alien.z);
    alien.mesh.rotation.y = alien.yaw;
    if (!alien.revealed) {
      alien.eyeLight.intensity = 0;
    } else {
      alien.eyeLight.intensity = alien.alerted ? 2.4 : alien.kind === "screamer" ? 0.2 : 1.1;
    }

    // Attack if monster reaches player
    if (distToPlayer < 1.25 && alien.attackCooldown <= 0 && !world.cureApplied) {
      alien.attackCooldown = 2.6;
      world.suitHealth = Math.max(0, world.suitHealth - alien.damage);
      world.energy = Math.max(0, world.energy - 25);
      world.visorBlood = 1.0;
      world.cameraFlinch = 1.0;
      spawnBloodBurst(world, px, 1.2, pz, 12);
      callbacks.onBloodHitCue?.();
      callbacks.onHazardCue?.();
      if (world.suitHealth <= 0 && !world.ended) {
        world.ended = true;
        callbacks.onFinish(false, alien.kind);
        return;
      }
      const touchesLeft = Math.max(1, Math.ceil(world.suitHealth / alien.damage));
      callbacks.onMessage(`STRUCK BY HORROR! Suit integrity ${world.suitHealth}% (~${touchesLeft} hits left)`);
    }
  }

  world.nearestMonsterDist = nearestDist;
  // Flashlight flicker when a monster is within 5m
  if (nearestDist < 5.0) {
    const proximity = 1 - nearestDist / 5.0;
    const jitter = Math.sin(world.now * 0.045) * Math.cos(world.now * 0.11);
    world.flashlightFlicker = jitter > 0.35 - proximity * 0.3 ? 0.25 + Math.random() * 0.45 : 1.0;
  } else {
    world.flashlightFlicker = 1.0;
  }

  // === 5-MINUTE VIRUS TIMER & PROGRESSIVE VISION BLUR ===
  if (!world.cureApplied) {
    const baseDrainPerSec = 100 / MAX_CAVE_SURVIVAL_SEC;
    world.suitFilter = Math.max(0, world.suitFilter - baseDrainPerSec * dt);
  }
  const remainingSec = Math.max(0, Math.ceil((world.suitFilter / 100) * MAX_CAVE_SURVIVAL_SEC));
  const virusProgress = world.cureApplied ? 0 : (100 - world.suitFilter) / 100;
  // Progressive blur: subtle early on, up to 8.5px as 5:00 runs out (+ scream blur)
  const virusBlur = world.cureApplied ? 0 : Math.pow(virusProgress, 1.35) * 8.5;
  const blurPx = Number(Math.min(12, virusBlur + world.screamBlur * 6.5).toFixed(2));

  callbacks.onTelemetry?.({
    suitFilter: Math.max(0, Math.round(world.suitFilter)),
    suitHealth: Math.max(0, Math.round(world.suitHealth)),
    visorBlood: world.visorBlood,
    cameraFlinch: world.cameraFlinch,
    flashlightFlicker: world.flashlightFlicker,
    remainingSec,
    blurPx,
    energy: Math.round(world.energy),
    isHiddenInDark: world.isHiddenInDark,
    doorLocked: world.mainDoor.locked,
    cureApplied: world.cureApplied,
    alertedAliens: alertedCount,
  });

  if (!world.cureApplied) {
    if (world.suitFilter <= 15 && world.toxicityWarnStage < 3) {
      world.toxicityWarnStage = 3;
      callbacks.onHazardCue?.();
      callbacks.onMessage("CRITICAL: Vision failing! Lock the Main Door & grab the Cure!");
    } else if (world.suitFilter <= 35 && world.toxicityWarnStage < 2) {
      world.toxicityWarnStage = 2;
      callbacks.onHazardCue?.();
      callbacks.onMessage("WARNING: Virus blurring your vision — check the Map [M]!");
    } else if (world.suitFilter <= 60 && world.toxicityWarnStage < 1) {
      world.toxicityWarnStage = 1;
      callbacks.onHazardCue?.();
      callbacks.onMessage("The breathed-in virus is spreading — 3 minutes left.");
    }
  }

  if (world.suitFilter <= 0 && !world.ended) {
    world.ended = true;
    callbacks.onFinish(false, "virus");
  }
}

/** Updates virus source pulse, alien bobbing, lightmap decay, and paint beam fade. */
export function animateLidarWorld(world: LidarWorld, dt = 0.016) {
  const t = world.now / 1000;

  // Pulse Virus Source Core
  const vPulse = 1 + 0.16 * Math.sin(t * 3.4);
  world.virusSource.core.scale.setScalar(vPulse);
  world.virusSource.core.rotation.y += dt * 0.9;
  world.virusSource.core.rotation.x += dt * 0.5;
  world.virusSource.light.intensity = world.mainDoor.locked ? 0.5 : 2.2 + 0.8 * Math.sin(t * 3.4);

  // Subtle Alien bobbing
  for (let i = 0; i < world.aliens.length; i++) {
    const a = world.aliens[i];
    if (!a.alive) continue;
    a.mesh.position.y = Math.abs(Math.sin(t * (a.alerted ? 9 : 4.5) + a.id)) * 0.08;
  }

  if (world.beamFX.fadeAlpha > 0) {
    world.beamFX.fadeAlpha = Math.max(0, world.beamFX.fadeAlpha - dt * 5.5);
    world.beamFX.lineMat.opacity = world.beamFX.fadeAlpha;
    if (world.beamFX.fadeAlpha <= 0.001) {
      world.beamFX.lineGeo.setDrawRange(0, 0);
    }
  }

  // Update 3D Blood Particles
  const bfx = world.bloodFX;
  let bloodUpdated = false;
  for (let i = 0; i < bfx.maxParticles; i++) {
    if (bfx.life[i] > 0) {
      bfx.life[i] -= dt;
      const i3 = i * 3;
      if (bfx.life[i] <= 0) {
        bfx.pos[i3 + 1] = -999;
      } else {
        bfx.vel[i3 + 1] -= 9.2 * dt;
        bfx.pos[i3] += bfx.vel[i3] * dt;
        bfx.pos[i3 + 1] = Math.max(0.03, bfx.pos[i3 + 1] + bfx.vel[i3 + 1] * dt);
        bfx.pos[i3 + 2] += bfx.vel[i3 + 2] * dt;
        if (bfx.pos[i3 + 1] <= 0.035) {
          bfx.vel[i3] *= 0.6;
          bfx.vel[i3 + 1] = 0;
          bfx.vel[i3 + 2] *= 0.6;
        }
      }
      bloodUpdated = true;
    }
  }
  if (bloodUpdated) {
    bfx.geo.attributes.position.needsUpdate = true;
  }

  world.pointMat.uniforms.uNow.value = world.now;
  world.ambientSporeMat.uniforms.uTime.value = t;
  world.ambientSporeMat.uniforms.uToxicity.value = Math.min(1, (100 - world.suitFilter) / 100);

  // Gently fade painted lightmap back down to pitch darkness (white dots remain visible!)
  const fdata = world.lightMapFloat;
  const data = world.lightMapData;
  const texelCount = world.lightMapSize * world.lightMapSize;
  const expDecay = Math.exp(-0.22 * dt);
  const linDecay = 7.5 * dt;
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
}
