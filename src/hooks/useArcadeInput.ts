"use client";

import { useEffect, useRef, useState } from "react";
import { readNormalizedGamepad } from "@/utils/gamepad";

export interface ArcadeInputs {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  action1: boolean; // Button A / Space / Z
  action2: boolean; // Button B / X
  action3: boolean; // Button X / Shift / C
  action4: boolean; // Button Y / KeyQ / V
  start: boolean;   // START / Escape / P
  select: boolean;  // SELECT / Tab
  exitCombo: boolean; // SELECT + START held together
}

const DEFAULT_INPUTS: ArcadeInputs = {
  up: false,
  down: false,
  left: false,
  right: false,
  action1: false,
  action2: false,
  action3: false,
  action4: false,
  start: false,
  select: false,
  exitCombo: false,
};

export function useArcadeInput(
  onInputStateChange?: (inputs: ArcadeInputs) => void,
  onExitCombo?: () => void
) {
  const [inputs, setInputs] = useState<ArcadeInputs>(DEFAULT_INPUTS);
  const [hasGamepad, setHasGamepad] = useState<boolean>(false);

  const inputsRef = useRef<ArcadeInputs>(DEFAULT_INPUTS);
  const keysDown = useRef<Set<string>>(new Set());
  const callbackRef = useRef(onInputStateChange);
  const exitCallbackRef = useRef(onExitCombo);

  useEffect(() => {
    callbackRef.current = onInputStateChange;
  }, [onInputStateChange]);

  useEffect(() => {
    exitCallbackRef.current = onExitCombo;
  }, [onExitCombo]);

  useEffect(() => {
    // 1. Keyboard Listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid scrolling on arrow keys or space when playing
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      keysDown.current.add(e.code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysDown.current.delete(e.code);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    // 2. Gamepad Polling Loop (60Hz)
    let animationId: number;
    let wasExitPressed = false;

    const poll = () => {
      const pad = readNormalizedGamepad();
      setHasGamepad(pad.connected);

      const keys = keysDown.current;

      // Stick / D-Pad
      const padUp = pad.up;
      const padDown = pad.down;
      const padLeft = pad.left;
      const padRight = pad.right;

      // Buttons (8BitDo mapping standard)
      const btnA = pad.a;
      const btnB = pad.b;
      const btnX = pad.x;
      const btnY = pad.y;
      const btnSelect = pad.select;
      const btnStart = pad.start;

      // Exit combo detection:
      // Physical arcade stick: SELECT + START pressed together (instant edge trigger)
      const isExitPressed = Boolean(btnSelect && btnStart);

      if (isExitPressed && !wasExitPressed) {
        if (exitCallbackRef.current) {
          exitCallbackRef.current();
        }
      }
      wasExitPressed = isExitPressed;

      const state: ArcadeInputs = {
        up: padUp || keys.has("ArrowUp") || keys.has("KeyW"),
        down: padDown || keys.has("ArrowDown") || keys.has("KeyS"),
        left: padLeft || keys.has("ArrowLeft") || keys.has("KeyA"),
        right: padRight || keys.has("ArrowRight") || keys.has("KeyD"),
        action1: btnA || keys.has("Space") || keys.has("KeyZ"),
        action2: btnB || keys.has("KeyX"),
        action3: btnX || keys.has("ShiftLeft") || keys.has("KeyC"),
        action4: btnY || keys.has("KeyQ") || keys.has("KeyV"),
        start: btnStart || keys.has("Escape") || keys.has("KeyP"),
        select: btnSelect || keys.has("Tab"),
        exitCombo: isExitPressed,
      };

      inputsRef.current = state;
      setInputs(state);

      if (callbackRef.current) {
        callbackRef.current(state);
      }

      animationId = requestAnimationFrame(poll);
    };

    animationId = requestAnimationFrame(poll);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return { inputs, inputsRef, hasGamepad, exitHoldProgress: 0 };
}
