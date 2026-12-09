"use client";

import React, { useState, useCallback } from "react";
import type { GameEntryProps } from "../types";
import { Intro2DGame } from "./components/Intro2DGame";
import { Game as Lidar3DGame } from "./components/Lidar3DGame";

export function ExpeditionGame({ onReturnToHub, onRestart }: GameEntryProps) {
  const [stage, setStage] = useState<"intro2d" | "lidar3d" | "return2d">("intro2d");
  const [localSessionKey, setLocalSessionKey] = useState<number>(0);
  const [remainingSec, setRemainingSec] = useState<number>(180);

  const handleEnterBuilding = useCallback(() => {
    setRemainingSec(180);
    setStage("lidar3d");
  }, []);

  const handleExitToSurface = useCallback((sec: number) => {
    setRemainingSec(sec);
    setStage("return2d");
  }, []);

  const handleRestart = useCallback(() => {
    setRemainingSec(180);
    setStage("intro2d");
    setLocalSessionKey((k) => k + 1);
    onRestart?.();
  }, [onRestart]);

  if (stage === "intro2d" || stage === "return2d") {
    return (
      <Intro2DGame
        key={`expedition-${stage}-${localSessionKey}`}
        mode={stage === "return2d" ? "return" : "intro"}
        initialRemainingSec={stage === "return2d" ? remainingSec : undefined}
        onEnterBuilding={handleEnterBuilding}
        onReturnToHub={onReturnToHub}
        onRestart={handleRestart}
      />
    );
  }

  return (
    <Lidar3DGame
      key={`expedition-3d-${localSessionKey}`}
      onReturnToHub={onReturnToHub}
      onRestart={handleRestart}
      onExitToSurface={handleExitToSurface}
    />
  );
}
