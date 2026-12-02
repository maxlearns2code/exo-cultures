"use client";

import React, { useEffect, useRef, useCallback } from "react";
import type { GameEntryProps } from "../types";
import { SignalLegend } from "./components/SignalLegend";
import { SignalAudio } from "./lib/audio";
import { ENDING, INSIDE_X, INTRO, LOGS, MAXP, MH, MW, SEQ_ORDER, TS, VH, VW } from "./lib/constants";
import { renderSignalFrame } from "./lib/renderer";
import { buildForegroundMask, buildScenery, isForegroundSolid, loadSignalAssets } from "./lib/scenery";
import type {
  EndingPlayerState,
  FakeEye,
  ForegroundMask,
  HintState,
  LidarBuffer,
  PlayerState,
  PulseFxState,
  SignalInput,
  SignalPhase,
  SignalWorld,
  SubtitleState,
} from "./lib/types";
import { buildWorld, canStep, chAt, chPx, floorBelow, solid } from "./lib/world";

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const PW = 3;
const PH = 14;

export function SignalGame({ onReturnToHub }: GameEntryProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onReturnToHubRef = useRef(onReturnToHub);
  onReturnToHubRef.current = onReturnToHub;

  const handleFullscreen = useCallback(() => {
    const target = containerRef.current ?? document.documentElement;
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      } else {
        void target.requestFullscreen().catch(() => {});
      }
    } catch {
      // Ignore fullscreen errors
    }
    canvasRef.current?.focus();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const cv = canvasRef.current;
    if (!container || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const sfx = new SignalAudio();
    const scenery = buildScenery(ctx);
    const assets = loadSignalAssets();
    let fgMask: ForegroundMask | null = buildForegroundMask(assets.foreground);

    const ensureFgMask = () => {
      if (!fgMask && assets.foreground.complete && assets.foreground.naturalWidth > 0) {
        fgMask = buildForegroundMask(assets.foreground);
        if (fgMask && world.logs[0] && !world.logs[0].taken) {
          const lx = Math.floor(world.logs[0].x);
          for (let y = 90; y < fgMask.height; y++) {
            if (isForegroundSolid(fgMask, lx, y)) {
              world.logs[0].y = y - 5;
              break;
            }
          }
        }
      }
    };
    const lidar: LidarBuffer = {
      ptX: new Float32Array(MAXP),
      ptY: new Float32Array(MAXP),
      ptT: new Float32Array(MAXP).fill(-999),
      ptC: new Uint8Array(MAXP),
      head: 0,
    };

    let KS = 1;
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
    let watcherGone = false;
    let watcherSpotted = false;
    let isScanningNow = false;
    let isWalkingNow = false;

    const timers: Array<ReturnType<typeof setTimeout>> = [];
    const scheduleTimeout = (fn: () => void, ms: number) => {
      const id = setTimeout(fn, ms);
      timers.push(id);
    };

    const addPoint = (x: number, y: number, c: number) => {
      lidar.ptX[lidar.head] = x;
      lidar.ptY[lidar.head] = y;
      lidar.ptT[lidar.head] = time;
      lidar.ptC[lidar.head] = c;
      lidar.head = (lidar.head + 1) % MAXP;
    };

    const clearPoints = () => {
      lidar.ptT.fill(-999);
    };

    const ray = (ox: number, oy: number, ang: number, range: number) => {
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      for (let d = 3; d < range; d += 1.5) {
        const x = ox + dx * d;
        const y = oy + dy * d;
        const ch = chPx(world.map, x, y);
        if (solid(ch)) {
          addPoint(x, y, ch === "D" ? 1 : 0);
          return;
        }
        if (ch === "w") {
          addPoint(x, y, 2);
          return;
        }
        if (ch === "v" && Math.random() < 0.008) {
          addPoint(x, y, 3);
        }
        for (const e of world.enemies) {
          if (x > e.x - 4 && x < e.x + 4 && y > e.y - 27 && y < e.y) {
            addPoint(x, y, 4);
            return;
          }
        }
        if (
          world.chase.active &&
          x > world.chase.x - 4 &&
          x < world.chase.x + 4 &&
          y > world.chase.y - 27 &&
          y < world.chase.y
        ) {
          addPoint(x, y, 4);
          return;
        }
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
      clearPoints();
      ensureFgMask();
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
      watcherGone = false;
      watcherSpotted = false;
      cam.x = 0;
      cam.y = 80;
    };

    const isSolidAt = (x: number, y: number): boolean => {
      if (fgMask && x < 90 * TS) {
        return isForegroundSolid(fgMask, x, y);
      }
      return solid(chPx(world.map, x, y));
    };

    const hasBodyCollision = (x: number, footY: number): boolean => {
      for (let py = footY - PH + 1; py <= footY - 1; py += 2) {
        if (isSolidAt(x - PW, py) || isSolidAt(x + PW, py)) return true;
      }
      return false;
    };

    const moveX = (nx: number) => {
      if (fgMask && (nx < 90 * TS || P.x < 90 * TS)) {
        const steps = Math.max(1, Math.ceil(Math.abs(nx - P.x)));
        const stepDx = (nx - P.x) / steps;
        for (let s = 0; s < steps; s++) {
          const candX = P.x + stepDx;
          if (!hasBodyCollision(candX, P.y)) {
            P.x = candX;
            if (P.ground) {
              // Follow gentle downward slopes smoothly
              for (let down = 1; down <= 4; down++) {
                if (isSolidAt(P.x - PW + 1, P.y + down) || isSolidAt(P.x + PW - 1, P.y + down)) {
                  P.y += down - 1;
                  break;
                }
              }
            }
          } else {
            // Try stepping up slopes up to 5px per horizontal step
            let climbed = false;
            for (let up = 1; up <= 5; up++) {
              if (!hasBodyCollision(candX, P.y - up)) {
                P.x = candX;
                P.y -= up;
                climbed = true;
                break;
              }
            }
            if (!climbed) {
              P.vx = 0;
              return;
            }
          }
        }
        return;
      }

      const top = P.y - PH;
      const bot = P.y - 0.001;
      const r0 = Math.floor(top / TS);
      const r1 = Math.floor(bot / TS);
      if (nx > P.x) {
        const col = Math.floor((nx + PW) / TS);
        for (let r = r0; r <= r1; r++) {
          if (solid(chAt(world.map, col, r))) {
            P.x = col * TS - PW - 0.001;
            P.vx = 0;
            return;
          }
        }
      } else if (nx < P.x) {
        const col = Math.floor((nx - PW) / TS);
        for (let r = r0; r <= r1; r++) {
          if (solid(chAt(world.map, col, r))) {
            P.x = (col + 1) * TS + PW + 0.001;
            P.vx = 0;
            return;
          }
        }
      }
      P.x = nx;
    };

    const moveY = (ny: number) => {
      if (fgMask && P.x < 90 * TS) {
        P.ground = false;
        const dy = ny - P.y;
        const steps = Math.max(1, Math.ceil(Math.abs(dy)));
        const stepDy = dy / steps;
        for (let s = 0; s < steps; s++) {
          const candY = P.y + stepDy;
          if (dy > 0) {
            if (isSolidAt(P.x - PW + 1, candY) || isSolidAt(P.x + PW - 1, candY)) {
              P.y = Math.floor(candY);
              P.vy = 0;
              P.ground = true;
              return;
            }
          } else if (dy < 0) {
            if (isSolidAt(P.x - PW + 1, candY - PH) || isSolidAt(P.x + PW - 1, candY - PH)) {
              P.vy = 0;
              return;
            }
          }
          P.y = candY;
        }
        return;
      }

      const c0 = Math.floor((P.x - PW) / TS);
      const c1 = Math.floor((P.x + PW - 0.001) / TS);
      P.ground = false;
      if (ny > P.y) {
        const row = Math.floor((ny - 0.001) / TS);
        for (let c = c0; c <= c1; c++) {
          if (solid(chAt(world.map, c, row))) {
            P.y = row * TS;
            P.vy = 0;
            P.ground = true;
            return;
          }
        }
      } else if (ny < P.y) {
        const row = Math.floor((ny - PH) / TS);
        for (let c = c0; c <= c1; c++) {
          if (solid(chAt(world.map, c, row))) {
            P.y = (row + 1) * TS + PH;
            P.vy = 0;
            return;
          }
        }
      }
      P.y = ny;
    };

    const overlapsTile = (ch: string) => {
      const c0 = Math.floor((P.x - PW + 1) / TS);
      const c1 = Math.floor((P.x + PW - 1) / TS);
      const r0 = Math.floor((P.y - PH + 2) / TS);
      const r1 = Math.floor((P.y - 1) / TS);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (chAt(world.map, c, r) === ch) return true;
        }
      }
      return false;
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
        addPoint(d.x * TS + rnd(0, TS), rnd(d.y0 * TS, (d.y1 + 1) * TS), 1);
      }
      sfx.door();
      shake = 0.4;
    };

    const startEnding = () => {
      state = "ending";
      stateT = 0;
      endT = 0;
      clearPoints();
      endP = { x: 20, anim: 0, lock: false, face: 1 };
      fade = 1;
    };

    // Fit canvas inside container maintaining 16:9 (320:180)
    const fit = () => {
      const aw = Math.max(160, container.clientWidth - 16);
      const ah = Math.max(90, container.clientHeight - 44);
      const s = Math.min(aw / VW, ah / VH);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(VW * s);
      const h = Math.round(VH * s);
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      KS = cv.width / VW;
    };

    const ro = new ResizeObserver(fit);
    ro.observe(container);
    fit();
    cv.focus();

    // Input state
    const K: Record<string, boolean> = {};
    const KP = new Set<string>();
    const mouse = { x: 0, y: 0, down: false, last: -99 };
    let lastInput = 0;
    let padPrev: Record<string, boolean> = {};
    let IN: SignalInput = {
      left: false,
      right: false,
      lookDown: false,
      jumpHeld: false,
      jump: false,
      scan: false,
      pulse: false,
      use: false,
      respawn: false,
      anyKey: false,
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.code === "Escape") {
        onReturnToHubRef.current();
        return;
      }
      if (!K[e.code]) KP.add(e.code);
      K[e.code] = true;
      lastInput = time;
      if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
      sfx.init();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      K[e.code] = false;
    };

    const onBlur = () => {
      for (const k in K) K[k] = false;
      mouse.down = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      const r = cv.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * VW;
      mouse.y = ((e.clientY - r.top) / r.height) * VH;
      mouse.last = time;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 2) {
        KP.add("Click2");
      } else {
        mouse.down = true;
        KP.add("Click");
      }
      mouse.last = time;
      lastInput = time;
      sfx.init();
      cv.focus();
      e.preventDefault();
    };

    const onMouseUp = () => {
      mouse.down = false;
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("mouseup", onMouseUp);
    cv.addEventListener("mousemove", onMouseMove);
    cv.addEventListener("mousedown", onMouseDown);
    cv.addEventListener("contextmenu", onContextMenu);

    const anyKeyHeld = (codes: string[]) => codes.some((c) => K[c]);
    const anyKeyPressed = (codes: string[]) => codes.some((c) => KP.has(c));

    const readPad = () => {
      let pad: Gamepad | null = null;
      try {
        const ps = navigator.getGamepads ? navigator.getGamepads() : [];
        for (const p of ps) {
          if (p) {
            pad = p;
            break;
          }
        }
      } catch {
        // Ignore gamepad errors
      }
      const cur: Record<string, boolean> = {};
      if (pad) {
        const b = (j: number) => !!(pad!.buttons[j] && pad!.buttons[j].pressed);
        const ax = pad.axes[0] || 0;
        const ay = pad.axes[1] || 0;
        cur.left = ax < -0.4 || b(14);
        cur.right = ax > 0.4 || b(15);
        cur.down = ay > 0.4 || b(13);
        cur.jump = b(0);
        cur.use = b(1) || b(12);
        cur.scan = b(2) || b(7) || b(5);
        cur.pulse = b(3) || b(4);
        if (Object.values(cur).some(Boolean)) lastInput = time;
      }
      const edge: Record<string, boolean> = {};
      for (const k in cur) edge[k] = cur[k] && !padPrev[k];
      padPrev = cur;
      return { cur, edge };
    };

    const poll = () => {
      const p = readPad();
      IN = {
        left: anyKeyHeld(["KeyA", "ArrowLeft"]) || !!p.cur.left,
        right: anyKeyHeld(["KeyD", "ArrowRight"]) || !!p.cur.right,
        lookDown: anyKeyHeld(["ArrowDown", "KeyS"]) || !!p.cur.down,
        jumpHeld: anyKeyHeld(["KeyW", "ArrowUp", "Space"]) || !!p.cur.jump,
        jump: anyKeyPressed(["KeyW", "ArrowUp", "Space"]) || !!p.edge.jump,
        scan: anyKeyHeld(["KeyF", "KeyJ", "ShiftLeft"]) || mouse.down || !!p.cur.scan,
        pulse: anyKeyPressed(["KeyQ", "KeyK", "Click2"]) || !!p.edge.pulse,
        use: anyKeyPressed(["KeyE", "KeyS", "ArrowDown", "Enter"]) || !!p.edge.use,
        respawn: anyKeyPressed(["KeyR"]),
        anyKey: KP.size > 0 || Object.values(p.edge).some(Boolean),
      };
    };

    const updateEnding = (dt: number) => {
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
            addPoint(rnd(0, VW) + endCamX(), rnd(0, VH), Math.random() < 0.8 ? 3 : 4);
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

    const updatePlay = (dt: number) => {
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
        die("Signal reset");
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
          setHint("hidden", "Hidden. Press E or move to leave", 3);
        }
      }

      if (!P.hidden) {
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
      } else {
        P.vx = 0;
      }

      P.vy = Math.min(420, P.vy + 620 * dt);
      moveX(P.x + P.vx * dt);
      moveY(P.y + P.vy * dt);
      P.anim += dt * Math.abs(P.vx) * 0.14;
      if (P.x < 6) P.x = 6;
      if (P.y > (isIn ? MH * TS + 20 : 285)) {
        die("Lost");
        return;
      }
      if (overlapsTile("w")) {
        die("Contaminated");
        return;
      }

      if (!watcherGone && !watcherSpotted && P.x > 160) {
        watcherSpotted = true;
        sfx.outsideAlien();
      }
      if (!watcherGone && P.x > 380) watcherGone = true;

      inside = clamp(inside + (isIn ? dt : -dt) * 1.4, 0, 1);
      if (P.x > 76 * TS && !isIn) setHint("tower", "The signal came from inside the tower", 5);
      if (isIn) setHint("scan", "Hold F or the mouse to scan     Q to pulse     E to use", 8);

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
          ray(eyeX, eyeY, aim + rnd(-0.65, 0.65), 175);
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
          ray(eyeX, eyeY, (i / 230) * Math.PI * 2 + rnd(-0.01, 0.01), 220);
        }
        sfx.pulse();
      }
      if (pulseFx) {
        pulseFx.t += dt;
        if (pulseFx.t > 0.9) pulseFx = null;
      }

      if (isIn) {
        let rate = 0.7;
        if (overlapsTile("v")) {
          rate = 7;
          setHint("virus", "The air is poisoned. Reach the next filter station", 5);
        }
        cont += rate * dt;
      }

      for (const c of world.checkpoints) {
        if (Math.abs(P.x - c.x) < 14 && Math.abs(P.y - c.y) < 16) {
          if (!c.on) {
            for (const o of world.checkpoints) o.on = false;
            c.on = true;
            respawn = { x: c.x, y: c.y };
            setHint("filter", "Filter station. The air is clean here", 4);
          }
          cont = Math.max(0, cont - 30 * dt);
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

      for (const l of world.logs) {
        if (!l.taken && Math.abs(P.x - l.x) < 10 && Math.abs(P.y - 7 - l.y) < 22) {
          l.taken = true;
          logsTaken++;
          sfx.log();
          const L = LOGS[l.id];
          say(`REC 0${l.id + 1}  ·  ${L.who}  ·  DAY ${L.day}`, L.t, 5.5);
          if (logsTaken === 3) setHint("eyes", "Your vision is getting worse", 4);
        }
      }

      if (IN.use && !P.hidden) {
        let used = false;
        for (const l of world.levers) {
          if (Math.abs(P.x - l.x) < 12 && Math.abs(P.y - l.y) < 16) {
            used = true;
            if (l.on) {
              break;
            }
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
            if (Math.abs(P.x - n.x) < 12 && Math.abs(P.y - n.y) < 16) {
              if (n.on) {
                break;
              }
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
        if (!P.hidden && Math.abs(dx) < 7 && P.y - PH < e.y && P.y > e.y - 26) {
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
          for (let i = 0; i < 60; i++) addPoint(world.chase.gate * TS + rnd(0, TS), rnd(90, 180), 0);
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
          addPoint(world.scare.x + Math.cos(a) * 5 * r, world.scare.y - 14 + Math.sin(a) * 13 * r, 4);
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

      const maxCamY = isIn ? MH * TS - VH : 300 - VH;
      const lookOffset = IN.lookDown ? 42 : 0;
      const tx = clamp(P.x - VW / 2 + P.face * 24, 0, MW * TS - VW);
      const ty = clamp(P.y - (isIn ? 104 : 126) + lookOffset, 0, maxCamY);
      cam.x += (tx - cam.x) * Math.min(1, dt * 5);
      cam.y += (ty - cam.y) * Math.min(1, dt * 4);
    };

    const update = (dt: number) => {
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
        const total = INTRO.length * 2.6 + 1;
        if (stateT > 0.4 && IN.anyKey) {
          if (introT < total) {
            introT = total;
          } else {
            resetGame();
            state = "play";
            stateT = 0;
            sfx.spaceship();
            setHint("move", "A / D to move     W or Space to jump", 6);
          }
        }
        return;
      }

      if (state === "play") {
        updatePlay(dt);
        return;
      }

      if (state === "portal") {
        if (stateT > 2.4) startEnding();
        return;
      }

      if (state === "ending") {
        updateEnding(dt);
        return;
      }

      if (state === "final" && stateT > 9 && IN.anyKey) {
        state = "title";
        stateT = 0;
      }
    };

    let last = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;

      poll();
      update(dt);
      renderSignalFrame({
        ctx,
        cv,
        KS,
        time,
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
        watcherGone,
        distortion: distortion(),
        endCamX: endCamX(),
      });
      KP.clear();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      for (const id of timers) clearTimeout(id);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("mouseup", onMouseUp);
      cv.removeEventListener("mousemove", onMouseMove);
      cv.removeEventListener("mousedown", onMouseDown);
      cv.removeEventListener("contextmenu", onContextMenu);
      sfx.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="flex-1 w-full h-full bg-black text-[#b9bfbc] flex flex-col items-center justify-center p-2 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        aria-label="Signal game screen"
        className="block cursor-crosshair shadow-[0_0_0_1px_#151818] focus:outline-none"
      />
      <SignalLegend onFullscreen={handleFullscreen} />
    </div>
  );
}
