import { SignalAudio } from "./audio";
import { ENDING, INSIDE_X, INTRO_TOTAL_SEC, LOGS, MAXP, MH, MW, SEQ_ORDER, TS, VH, VW } from "./constants";
import type { SignalMouseState } from "./input";
import {
  addLidarPoint,
  castLidarRay,
  clearLidarPoints,
  movePlayerX,
  movePlayerY,
  overlapsTile,
  PLAYER_HEIGHT,
} from "./physics";
import type { RenderContext } from "./renderer";
import {
  buildCaveGroundMask,
  buildCaveRoofMask,
  buildForegroundMask,
  isCaveGroundSolid,
  isForegroundSolid,
} from "./scenery";
import type {
  EndingPlayerState,
  FakeEye,
  ForegroundMask,
  HintState,
  LidarBuffer,
  PlayerState,
  PulseFxState,
  SignalAssets,
  SignalInput,
  SignalPhase,
  SignalScenery,
  SignalWorld,
  SubtitleState,
} from "./types";
import { buildWorld, canStep, floorBelow } from "./world";

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface SignalEngine {
  update: (
    dt: number,
    time: number,
    IN: SignalInput,
    mouse: SignalMouseState,
    lastInput: number
  ) => void;
  getRenderContext: (
    ctx: CanvasRenderingContext2D,
    cv: HTMLCanvasElement,
    KS: number,
    time: number
  ) => RenderContext;
  dispose: () => void;
}

export function createSignalEngine(
  sfx: SignalAudio,
  scenery: SignalScenery,
  assets: SignalAssets
): SignalEngine {
  let fgMask: ForegroundMask | null = buildForegroundMask(assets.foregroundWalking);
  let caveMask: ForegroundMask | null = buildCaveGroundMask(assets.caveGround);
  let caveRoofMask: ForegroundMask | null = buildCaveRoofMask(assets.caveRoof);

  const lidar: LidarBuffer = {
    ptX: new Float32Array(MAXP),
    ptY: new Float32Array(MAXP),
    ptT: new Float32Array(MAXP).fill(-999),
    ptC: new Uint8Array(MAXP),
    head: 0,
  };

  let time = 0;
  let state: SignalPhase = "title";
  let stateT = 0;
  let playTime = 0;
  let introT = 0;
  let endT = 0;

  let world: SignalWorld = buildWorld();
  let P: PlayerState = {
    x: 200,
    y: 200,
    vx: 0,
    vy: 0,
    face: 1,
    ground: false,
    coyote: 0,
    buf: 0,
    anim: 0,
    dead: false,
    deadT: 0,
    hidden: null,
  };
  let endP: EndingPlayerState | null = null;
  const cam = { x: 0, y: 80 };
  let respawn = { x: 30, y: 200 };
  let inside = 0;
  let cont = 0;
  let logsTaken = 0;
  let seqIdx = 0;
  let pulseCd = 0;
  let pulseFx: PulseFxState | null = null;
  let sub: SubtitleState | null = null;
  let hint: HintState | null = null;
  let hintsShown: Record<string, boolean> = {};
  let deathMsg = "";
  let heartT = 0;
  let fade = 0;
  let shake = 0;
  let flash = 0;
  let whisperT = 14;
  let fakeEyes: FakeEye[] = [];
  let isScanningNow = false;
  let isWalkingNow = false;

  const timers: Array<ReturnType<typeof setTimeout>> = [];
  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
  };

  const snapSurfaceToFgMask = () => {
    if (!fgMask) return;
    if (world.logs[0] && !world.logs[0].taken) {
      const lx = Math.floor(world.logs[0].x);
      for (let y = 90; y < fgMask.height; y++) {
        if (isForegroundSolid(fgMask, lx, y)) {
          world.logs[0].y = y - 5;
          break;
        }
      }
    }
    for (const c of world.checkpoints) {
      if (c.x < 90 * TS) {
        const cx = Math.floor(c.x);
        for (let y = 90; y < fgMask.height; y++) {
          if (isForegroundSolid(fgMask, cx, y)) {
            c.y = y;
            break;
          }
        }
      }
    }
  };

  const snapCaveToMask = () => {
    if (!caveMask) return;
    const findSurfaceY = (x: number, approxY: number) => {
      const startY = Math.max(40, Math.floor(approxY) - 10);
      const endY = Math.min(caveMask!.height - 1, Math.floor(approxY) + 12);
      for (let y = startY; y <= endY; y++) {
        if (isCaveGroundSolid(caveMask!, x, y)) return y;
      }
      return null;
    };

    for (let i = 1; i < world.logs.length; i++) {
      const l = world.logs[i];
      if (l && !l.taken && l.x >= 90 * TS) {
        const y = findSurfaceY(l.x, l.y + 5);
        if (y !== null) l.y = y - 5;
      }
    }
    const caveEntityLists: Array<Array<{ x: number; y: number }>> = [
      world.checkpoints,
      world.levers,
      world.hides,
      world.nodes,
      world.enemies,
    ];
    for (const list of caveEntityLists) {
      for (const entity of list) {
        if (entity.x >= 90 * TS) {
          const y = findSurfaceY(entity.x, entity.y);
          if (y !== null) entity.y = y;
        }
      }
    }
  };

  const ensureFgMask = () => {
    if (!fgMask && assets.foregroundWalking.complete && assets.foregroundWalking.naturalWidth > 0) {
      fgMask = buildForegroundMask(assets.foregroundWalking);
      snapSurfaceToFgMask();
    }
    if (!caveMask && assets.caveGround.complete && assets.caveGround.naturalWidth > 0) {
      caveMask = buildCaveGroundMask(assets.caveGround);
      snapCaveToMask();
    }
    if (!caveRoofMask && assets.caveRoof.complete && assets.caveRoof.naturalWidth > 0) {
      caveRoofMask = buildCaveRoofMask(assets.caveRoof);
    }
  };

  const setHint = (id: string, text: string, dur = 5) => {
    if (hintsShown[id]) return;
    hintsShown[id] = true;
    hint = { text, t: dur };
  };

  const say = (header: string, text: string, hold = 4.5) => {
    sub = { header, text, shown: 0, hold };
  };

  const distortion = () => (state === "ending" ? 3 : logsTaken >= 5 ? 2 : logsTaken >= 3 ? 1 : 0);
  const endCamX = () => (endP ? clamp(endP.x - 120, 0, 640 - VW) : 0);

  const resetGame = () => {
    world = buildWorld();
    clearLidarPoints(lidar);
    ensureFgMask();
    snapSurfaceToFgMask();
    snapCaveToMask();
    P = {
      x: 50,
      y: 170,
      vx: 0,
      vy: 0,
      face: 1,
      ground: false,
      coyote: 0,
      buf: 0,
      anim: 0,
      dead: false,
      deadT: 0,
      hidden: null,
    };
    respawn = { x: 50, y: 170 };
    cont = 0;
    logsTaken = 0;
    seqIdx = 0;
    pulseCd = 0;
    pulseFx = null;
    inside = 0;
    sub = null;
    hint = null;
    hintsShown = {};
    playTime = 0;
    fade = 1;
    shake = 0;
    flash = 0;
    fakeEyes = [];
    cam.x = 0;
    cam.y = 80;
  };

  const die = (msg: string) => {
    if (P.dead) return;
    P.dead = true;
    P.deadT = 0;
    P.hidden = null;
    deathMsg = msg;
    sfx.die();
    shake = 0.5;
  };

  const doRespawn = () => {
    P.x = respawn.x;
    P.y = respawn.y;
    P.vx = P.vy = 0;
    P.dead = false;
    cont = 0;
    for (const e of world.enemies) {
      e.x = e.sx;
      e.alert = 0;
      e.dir = 1;
    }
    if (seqIdx < 3) {
      seqIdx = 0;
      for (const l of world.levers) {
        if (l.key !== "a") l.on = false;
      }
    }
    if (!world.chase.done) world.chase.active = false;
    fade = 1;
  };

  const openDoor = (id: number) => {
    const d = world.doors.find((item) => item.id === id);
    if (!d || d.open) return;
    d.open = true;
    for (let y = d.y0; y <= d.y1; y++) world.map[y][d.x] = ".";
    for (let i = 0; i < 40; i++) {
      addLidarPoint(lidar, d.x * TS + rnd(0, TS), rnd(d.y0 * TS, (d.y1 + 1) * TS), 1, time);
    }
    sfx.door();
    shake = 0.4;
  };

  const startEnding = () => {
    state = "ending";
    stateT = 0;
    endT = 0;
    clearLidarPoints(lidar);
    endP = { x: 20, anim: 0, lock: false, face: 1 };
    fade = 1;
  };

  const updateEnding = (dt: number, IN: SignalInput) => {
    if (!endP) return;
    playTime += dt;
    const dir = endP.lock ? 0 : (IN.right ? 1 : 0) - (IN.left ? 1 : 0);
    endP.x = clamp(endP.x + dir * 44 * dt, 10, 560);
    if (dir) endP.face = dir;
    endP.anim += dt * Math.abs(dir) * 44 * 0.14;
    if (stateT > 3) setHint("end", "Keep walking", 4);
    if (!endP.lock && endP.x > 540) {
      endP.lock = true;
      endT = 0;
      endP.face = 1;
    }
    if (endP.lock) {
      endT += dt;
      for (const [t, line] of ENDING) {
        if (endT >= t && endT - dt < t) {
          say("", line, 1.6);
          sfx.staticBurst(0.14, 0.35);
        }
      }
      if (endT > 13) {
        const n = Math.floor((endT - 13) * 500);
        for (let i = 0; i < Math.min(n, 320); i++) {
          addLidarPoint(
            lidar,
            rnd(0, VW) + endCamX(),
            rnd(0, VH),
            Math.random() < 0.8 ? 3 : 4,
            time
          );
        }
        if (Math.random() < 0.25) sfx.staticBurst(0.18, 0.25);
      }
      if (endT > 17.5) {
        state = "final";
        stateT = 0;
        sub = null;
        hint = null;
      }
    }
  };

  const updatePlay = (dt: number, IN: SignalInput, mouse: SignalMouseState, lastInput: number) => {
    ensureFgMask();
    playTime += dt;
    if (time - lastInput > 150) {
      state = "title";
      stateT = 0;
      return;
    }
    if (P.dead) {
      P.deadT += dt;
      if (P.deadT > 2) doRespawn();
      return;
    }
    if (IN.respawn) {
      die("Lost Signal reset");
      return;
    }

    const isIn = P.x > INSIDE_X;

    if (P.hidden) {
      if (IN.use || IN.jump || IN.left || IN.right) {
        P.hidden = null;
      }
    } else if (IN.use) {
      const h = world.hides.find((item) => Math.abs(P.x - item.x) < 10 && Math.abs(P.y - item.y) < 14);
      if (h) {
        P.hidden = h;
        P.x = h.x;
        P.vx = 0;
        IN.use = false;
        setHint("hidden", "Hidden. Press B or move to leave", 3);
      }
    }

    if (!P.hidden) {
      if (playTime < 1.8) {
        P.x = 124;
        P.y = 194;
        P.vx = 0;
        P.vy = 0;
        P.face = 1;
      } else if (playTime < 3.1) {
        P.vx = 30;
        P.face = 1;
      } else {
        const dir = (IN.right ? 1 : 0) - (IN.left ? 1 : 0);
        P.vx += clamp(dir * 72 - P.vx, -600 * dt, 600 * dt);
        if (dir) P.face = dir;
        P.coyote = P.ground ? 0.1 : P.coyote - dt;
        P.buf = IN.jump ? 0.12 : P.buf - dt;
        if (P.buf > 0 && P.coyote > 0) {
          P.vy = -235;
          P.buf = 0;
          P.coyote = 0;
        }
        if (!IN.jumpHeld && P.vy < -80) P.vy += 900 * dt;
      }
    } else {
      P.vx = 0;
    }

    P.vy = Math.min(420, P.vy + 620 * dt);
    movePlayerX(P, world, fgMask, P.x + P.vx * dt, caveMask, caveRoofMask);
    movePlayerY(P, world, fgMask, P.y + P.vy * dt, caveMask, caveRoofMask);
    P.anim += dt * Math.abs(P.vx) * 0.14;
    if (P.x < 6) P.x = 6;
    if (P.y > (isIn ? MH * TS + 20 : 285)) {
      die("Lost");
      return;
    }
    if (overlapsTile(P, world, "w")) {
      die("Contaminated");
      return;
    }

    inside = clamp(inside + (isIn ? dt : -dt) * 5, 0, 1);
    if (P.x > 76 * TS && !isIn) setHint("tower", "The signal came from inside the tower", 5);
    if (isIn) setHint("scan", "Hold X to scan     Y to pulse     B to interact", 8);

    pulseCd -= dt;
    const eyeX = P.x;
    const eyeY = P.y - 11;
    const dl = distortion();
    let scanning = false;

    if (IN.scan && !P.hidden) {
      scanning = true;
      let aim = P.face > 0 ? 0 : Math.PI;
      if (time - mouse.last < 3) {
        aim = Math.atan2(mouse.y + cam.y - eyeY, mouse.x + cam.x - eyeX);
        P.face = Math.cos(aim) >= 0 ? 1 : -1;
      }
      for (let i = 0; i < 11; i++) {
        if (dl && Math.random() < dl * 0.14) continue;
        castLidarRay(world, lidar, eyeX, eyeY, aim + rnd(-0.65, 0.65), 175, time, caveMask, caveRoofMask);
      }
    }
    isScanningNow = scanning;
    isWalkingNow = !P.hidden && P.ground && Math.abs(P.vx) > 15;

    let pulsed = false;
    if (IN.pulse && pulseCd <= 0 && !P.hidden) {
      pulseCd = 3;
      pulsed = true;
      pulseFx = { x: eyeX, y: eyeY, t: 0 };
      for (let i = 0; i < 230; i++) {
        castLidarRay(
          world,
          lidar,
          eyeX,
          eyeY,
          (i / 230) * Math.PI * 2 + rnd(-0.01, 0.01),
          220,
          time,
          caveMask,
          caveRoofMask
        );
      }
      sfx.pulse();
    }
    if (pulseFx) {
      pulseFx.t += dt;
      if (pulseFx.t > 0.9) pulseFx = null;
    }

    if (isIn) {
      let rate = 0.7;
      if (overlapsTile(P, world, "v")) {
        rate = 7;
        setHint("virus", "The air is poisoned. Find a flower to survive", 5);
      }
      cont += rate * dt;
    }

    for (const c of world.checkpoints) {
      if (!c.on && Math.abs(P.x - c.x) < 14 && Math.abs(P.y - c.y) < 16) {
        c.on = true;
        respawn = { x: c.x, y: c.y };
        cont = 0;
        setHint("filter", "Flower eaten. Checkpoint saved and air cleansed", 4);
      }
    }

    if (cont >= 100) {
      die("Contaminated");
      return;
    }
    if (cont > 60) {
      heartT -= dt;
      if (heartT <= 0) {
        heartT = 1.4 - (cont - 60) / 60;
      }
    }

    const collectLog = (l: (typeof world.logs)[number]) => {
      l.taken = true;
      logsTaken++;
      sfx.log();
      const L = LOGS[l.id];
      say(`REC 0${l.id + 1}  ·  ${L.who}  ·  DAY ${L.day}`, L.t, 5.5);
      if (logsTaken === 3) setHint("eyes", "Your vision is getting worse", 4);
    };

    for (const l of world.logs) {
      if (l.taken) continue;
      if (l.x <= INSIDE_X) {
        if (Math.abs(P.x - l.x) < 18 && Math.abs(P.y - 7 - l.y) < 24) {
          setHint("box", "Press B to open", 3);
        }
      } else if (Math.abs(P.x - l.x) < 10 && Math.abs(P.y - 7 - l.y) < 22) {
        collectLog(l);
      }
    }

    if (IN.use && !P.hidden) {
      let used = false;
      for (const l of world.logs) {
        if (!l.taken && l.x <= INSIDE_X && Math.abs(P.x - l.x) < 18 && Math.abs(P.y - 7 - l.y) < 24) {
          used = true;
          collectLog(l);
          break;
        }
      }
      for (const l of world.levers) {
        if (used) break;
        if (Math.abs(P.x - l.x) < 12 && Math.abs(P.y - l.y) < 16) {
          used = true;
          if (l.on) break;
          sfx.click();
          if (l.key === "a") {
            l.on = true;
            openDoor(1);
          } else if (l.key === SEQ_ORDER[seqIdx]) {
            l.on = true;
            seqIdx++;
            if (seqIdx === 3) openDoor(4);
          } else {
            seqIdx = 0;
            for (const o of world.levers) if (o.key !== "a") o.on = false;
            cont = Math.min(99, cont + 10);
            hint = { text: "Wrong order. The levers reset", t: 3 };
          }
          break;
        }
      }
      if (!used) {
        for (const n of world.nodes) {
          if (Math.abs(P.x - n.x) < 18 && Math.abs(P.y - n.y) < 18) {
            if (n.on) break;
            sfx.click();
            if (logsTaken < LOGS.length) {
              hint = {
                text: `The node is dead. Something is missing  (${logsTaken}/${LOGS.length} recordings)`,
                t: 4,
              };
              break;
            }
            n.on = true;
            if (world.nodes.every((o) => o.on)) {
              world.portal.open = true;
              hint = { text: "The light folds open", t: 4 };
            }
            break;
          }
        }
      }
    }

    for (const e of world.enemies) {
      e.t += dt;
      const dx = P.x - e.x;
      const d = Math.hypot(dx, P.y - e.y);
      const wasAlert = e.alert > 0;
      if (!P.hidden && (d < 38 || (scanning && d < 120) || (pulsed && d < 220))) e.alert = 3.2;
      if (P.hidden) e.alert = Math.min(e.alert, 0.01);
      if (e.alert > 0 && !wasAlert) {
        sfx.growl();
        setHint("tall", "They hear your scanner", 4);
      }
      if (e.alert > 0) {
        e.alert -= dt;
        const dir = Math.sign(dx) || 1;
        e.dir = dir;
        if (Math.abs(dx) > 2 && canStep(world.map, e, dir) && e.x + dir > e.x0 - 40 && e.x + dir < e.x1 + 40) {
          e.x += dir * 46 * dt;
        }
      } else {
        if (!canStep(world.map, e, e.dir) || (e.dir > 0 && e.x > e.x1) || (e.dir < 0 && e.x < e.x0)) {
          e.dir *= -1;
        }
        e.x += e.dir * 16 * dt;
      }
      if (!P.hidden && Math.abs(dx) < 7 && P.y - PLAYER_HEIGHT < e.y && P.y > e.y - 26) {
        die("Taken");
        return;
      }
    }

    if (!world.chase.done && !world.chase.active && P.x > world.chase.trigger) {
      world.chase.active = true;
      world.chase.t = 0;
      world.chase.x = P.x - 110;
      world.chase.y = floorBelow(world.map, world.chase.x, 100);
      sfx.scream();
      shake = 0.8;
      flash = 0.6;
      hint = { text: "RUN", t: 2.5 };
    }

    if (world.chase.active) {
      world.chase.t += dt;
      const sp = world.chase.t < 0.7 ? 0 : 86 + Math.min(4, world.chase.t);
      world.chase.x += sp * dt;
      world.chase.y = floorBelow(world.map, world.chase.x, 9 * TS);
      if (Math.random() < dt * 1.5) sfx.growl();
      if (Math.abs(P.x - world.chase.x) < 7 && P.y > world.chase.y - 26) {
        die("Taken");
        return;
      }
      if (P.x > 337 * TS) {
        for (let r = 9; r <= 17; r++) world.map[r][world.chase.gate] = "#";
        world.chase.done = true;
        world.chase.active = false;
        sfx.slam();
        scheduleTimeout(() => sfx.growl(), 250);
        shake = 0.9;
        for (let i = 0; i < 60; i++) {
          addLidarPoint(lidar, world.chase.gate * TS + rnd(0, TS), rnd(90, 180), 0, time);
        }
        hint = { text: "...", t: 2 };
      }
    }

    if (!world.scare.done && P.x > 140 * TS && isIn) {
      world.scare.done = true;
      world.scare.t = 0;
      world.scare.x = P.x + 34;
      world.scare.y = P.y;
      sfx.sting();
      flash = 1;
      shake = 0.6;
      for (let i = 0; i < 160; i++) {
        const a = rnd(0, Math.PI * 2);
        const r = rnd(0, 1);
        addLidarPoint(
          lidar,
          world.scare.x + Math.cos(a) * 5 * r,
          world.scare.y - 14 + Math.sin(a) * 13 * r,
          4,
          time
        );
      }
    }
    if (world.scare.t >= 0) {
      world.scare.t += dt;
      if (world.scare.t > 0.55) world.scare.t = -1;
    }

    if (isIn) {
      whisperT -= dt;
      if (whisperT <= 0) {
        whisperT = rnd(12, 24);
      }
      if (Math.random() < dt * 0.25 && fakeEyes.length < 2) {
        fakeEyes.push({
          x: P.x + rnd(-140, 140),
          y: P.y - rnd(10, 60),
          t: 0,
          life: rnd(1.5, 3),
        });
      }
    }
    for (const f of fakeEyes) f.t += dt;
    fakeEyes = fakeEyes.filter((f) => f.t < f.life && !(scanning && Math.abs(f.x - P.x) < 90));

    if (world.portal.open) {
      world.portal.t += dt;
      if (Math.abs(P.x - world.portal.x) < 10 && Math.abs(P.y - world.portal.y) < 20) {
        state = "portal";
        stateT = 0;
      }
    }

    const maxCamX = isIn ? MW * TS - VW : 90 * TS - VW;
    const maxCamY = isIn ? MH * TS - VH : 300 - VH;
    const lookOffset = IN.lookDown ? 42 : 0;
    const tx = clamp(P.x - VW / 2 + P.face * 24, 0, maxCamX);
    const ty = clamp(P.y - (isIn ? 104 : 126) + lookOffset, 0, maxCamY);
    cam.x += (tx - cam.x) * Math.min(1, dt * 5);
    cam.y += (ty - cam.y) * Math.min(1, dt * 4);
  };

  return {
    update: (
      dt: number,
      nowTime: number,
      IN: SignalInput,
      mouse: SignalMouseState,
      lastInput: number
    ) => {
      time = nowTime;
      stateT += dt;
      if (sub) {
        sub.shown = Math.min(sub.text.length, sub.shown + dt * 36);
        if (sub.shown >= sub.text.length) {
          sub.hold -= dt;
          if (sub.hold <= 0) sub = null;
        }
      }
      if (hint) {
        hint.t -= dt;
        if (hint.t <= 0) hint = null;
      }
      fade = Math.max(0, fade - dt * 1.1);
      shake = Math.max(0, shake - dt);
      flash = Math.max(0, flash - dt * 3);

      const endingWalking = state === "ending" && !!endP && !endP.lock && (IN.left || IN.right);
      if (state !== "play") isScanningNow = false;
      if (state !== "play" && state !== "ending") isWalkingNow = false;

      sfx.updateMix({
        outsideAmbiance: state === "play" ? (1 - inside) * 0.45 : 0,
        insideAmbiance: state === "play" ? inside * 0.55 : 0,
        longerSong: state === "play" ? 0.22 : 0,
        shorterSong:
          state === "intro" || state === "portal" || state === "ending" ? 0.24 : 0,
        staticLoop:
          state === "intro"
            ? 0.16
            : state === "ending" && endP?.lock && endT > 13
              ? 0.32
              : 0,
        scanner: state === "play" && isScanningNow && !P.dead && !P.hidden ? 0.38 : 0,
        footsteps:
          (state === "play" && isWalkingNow && !P.dead) || endingWalking ? 0.28 : 0,
      });

      if (state === "title") {
        if (stateT > 0.5 && IN.anyKey) {
          state = "intro";
          stateT = 0;
          introT = 0;
          sfx.staticBurst(0.28, 0.7);
        }
        return;
      }

      if (state === "intro") {
        introT += dt;
        const startLanding = () => {
          resetGame();
          state = "play";
          stateT = 0;
          sfx.spaceship();
          setHint("move", "Joystick to move     A to jump", 6);
        };
        if (introT >= INTRO_TOTAL_SEC + 5) {
          startLanding();
          return;
        }
        if (stateT > 0.4 && IN.anyKey) {
          if (introT < INTRO_TOTAL_SEC) {
            introT = INTRO_TOTAL_SEC;
          } else {
            startLanding();
          }
        }
        return;
      }

      if (state === "play") {
        updatePlay(dt, IN, mouse, lastInput);
        return;
      }

      if (state === "portal") {
        if (stateT > 2.4) startEnding();
        return;
      }

      if (state === "ending") {
        updateEnding(dt, IN);
        return;
      }

      if (state === "final" && stateT > 9 && IN.anyKey) {
        state = "title";
        stateT = 0;
      }
    },
    getRenderContext: (
      ctx: CanvasRenderingContext2D,
      cv: HTMLCanvasElement,
      KS: number,
      nowTime: number
    ): RenderContext => ({
      ctx,
      cv,
      KS,
      time: nowTime,
      state,
      stateT,
      playTime,
      introT,
      endT,
      world,
      scenery,
      assets,
      lidar,
      P,
      endP,
      cam,
      inside,
      cont,
      logsTaken,
      pulseCd,
      pulseFx,
      sub,
      hint,
      deathMsg,
      fade,
      shake,
      flash,
      fakeEyes,
      distortion: distortion(),
      endCamX: endCamX(),
    }),
    dispose: () => {
      for (const id of timers) clearTimeout(id);
    },
  };
}
