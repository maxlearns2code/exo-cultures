"use client";

import React, { useState, useCallback } from "react";
import type { GameEntryProps } from "../types";
import { Intro2DGame } from "./components/Intro2DGame";
import { Game as Lidar3DGame } from "./components/Lidar3DGame";
import { MAX_CAVE_SURVIVAL_SEC } from "./lib/lidar3d/level";

export function ExpeditionGame({ onReturnToHub, onRestart }: GameEntryProps) {
  const [stage, setStage] = useState<"intro2d" | "lidar3d" | "return2d">("intro2d");
  const [localSessionKey, setLocalSessionKey] = useState<number>(0);
  const [remainingSec, setRemainingSec] = useState<number>(MAX_CAVE_SURVIVAL_SEC);

  const handleEnterBuilding = useCallback(() => {
    setRemainingSec(MAX_CAVE_SURVIVAL_SEC);
    setStage("lidar3d");
  }, []);

  const handleExitToSurface = useCallback((sec: number) => {
    setRemainingSec(sec);
    setStage("return2d");
  }, []);

  const handleRestart = useCallback(() => {
    setRemainingSec(MAX_CAVE_SURVIVAL_SEC);
    setStage("intro2d");
    setLocalSessionKey((k) => k + 1);
    onRestart?.();
  }, [onRestart]);

  if (stage === "intro2d" || stage === "return2d") {
    return (
      <>
        <h1 className="sr-only">EXPEDITION — Lost Signal Archive</h1>
        <Intro2DGame
          key={`expedition-${stage}-${localSessionKey}`}
          mode={stage === "return2d" ? "return" : "intro"}
          initialRemainingSec={stage === "return2d" ? remainingSec : undefined}
          onEnterBuilding={handleEnterBuilding}
          onReturnToHub={onReturnToHub}
          onRestart={handleRestart}
        />
      </>
    );
  }

  return (
    <>
      <h1 className="sr-only">EXPEDITION — Lost Signal Archive</h1>
      <Lidar3DGame
        key={`expedition-3d-${localSessionKey}`}
        onReturnToHub={onReturnToHub}
        onRestart={handleRestart}
        onExitToSurface={handleExitToSurface}
      />
    </>
  );
}
