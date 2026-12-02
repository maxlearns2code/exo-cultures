import { VH, VW } from "./constants";
import type { SignalInput } from "./types";

export interface SignalMouseState {
  x: number;
  y: number;
  down: boolean;
  last: number;
}

export interface SignalInputController {
  poll: (time: number) => SignalInput;
  clearPressed: () => void;
  getMouse: () => SignalMouseState;
  getLastInput: () => number;
  dispose: () => void;
}

export function createSignalInputController(
  cv: HTMLCanvasElement,
  onAudioInit: () => void,
  onEscape: () => void
): SignalInputController {
  const K: Record<string, boolean> = {};
  const KP = new Set<string>();
  const mouse: SignalMouseState = { x: 0, y: 0, down: false, last: -99 };
  let currentTime = 0;
  let lastInput = 0;
  let padPrev: Record<string, boolean> = {};

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" || e.code === "Escape") {
      onEscape();
      return;
    }
    if (!K[e.code]) KP.add(e.code);
    K[e.code] = true;
    lastInput = currentTime;
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    onAudioInit();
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
    mouse.last = currentTime;
  };

  const onMouseDown = (e: MouseEvent) => {
    if (e.button === 2) {
      KP.add("Click2");
    } else {
      mouse.down = true;
      KP.add("Click");
    }
    mouse.last = currentTime;
    lastInput = currentTime;
    onAudioInit();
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
      if (Object.values(cur).some(Boolean)) lastInput = currentTime;
    }
    const edge: Record<string, boolean> = {};
    for (const k in cur) edge[k] = cur[k] && !padPrev[k];
    padPrev = cur;
    return { cur, edge };
  };

  return {
    poll: (time: number): SignalInput => {
      currentTime = time;
      const p = readPad();
      return {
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
    },
    clearPressed: () => KP.clear(),
    getMouse: () => mouse,
    getLastInput: () => lastInput,
    dispose: () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("mouseup", onMouseUp);
      cv.removeEventListener("mousemove", onMouseMove);
      cv.removeEventListener("mousedown", onMouseDown);
      cv.removeEventListener("contextmenu", onContextMenu);
    },
  };
}
