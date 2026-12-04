"use client";

import { useEffect, useState } from "react";
import { readNormalizedGamepad } from "@/utils/gamepad";

/** Tracks whether a physical gamepad / arcade stick is currently connected. */
export function useGamepadConnected(): boolean {
  const [hasGamepad, setHasGamepad] = useState(false);

  useEffect(() => {
    const checkGamepad = () => {
      setHasGamepad(readNormalizedGamepad().connected);
    };

    checkGamepad();
    window.addEventListener("gamepadconnected", checkGamepad);
    window.addEventListener("gamepaddisconnected", checkGamepad);
    const intervalId = window.setInterval(checkGamepad, 500);

    return () => {
      window.removeEventListener("gamepadconnected", checkGamepad);
      window.removeEventListener("gamepaddisconnected", checkGamepad);
      window.clearInterval(intervalId);
    };
  }, []);

  return hasGamepad;
}
