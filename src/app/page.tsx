"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  CRTOverlay,
  ExpoDossierModal,
  WelcomeHero,
} from "@/components";
import { GAMES, getGameById } from "@/games/registry";
import { useArcadeInput, ArcadeInputs } from "@/hooks/useArcadeInput";
import { useIdleTimeout } from "@/hooks/useIdleTimeout";
import { ArcadeAudio } from "@/utils/audio";

const ALIEN_GLYPHS = ["⍙", "⟒", "⌰", "☊", "⍜", "⋔", "⎎", "⏁", "⊑", "⌇", "▲", "◈", "⬡", "☵", "☲", "0x45", "0x58", "0x4F"];

export default function ArcadeLauncherHub() {
  // Active game ID: null = Welcome Hero screen, otherwise renders the matching game module
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [sessionKey, setSessionKey] = useState<number>(0);
  const [isDossierOpen, setIsDossierOpen] = useState<boolean>(false);

  const [activeFXType, setActiveFXType] = useState<"glitch" | null>(null);
  const [displayTitle, setDisplayTitle] = useState<string>("EXO-CULTURES");

  const lastEyeCatcherRef = useRef<number>(Date.now());
  const prevInputsRef = useRef<ArcadeInputs | null>(null);

  const activeGame = getGameById(activeGameId);

  const returnToWelcome = useCallback(() => {
    setActiveGameId(null);
  }, []);

  const enterDossier = useCallback(() => {
    setIsDossierOpen(true);
  }, []);

  const launchGame = useCallback((gameId: string) => {
    setSessionKey((k) => k + 1);
    setActiveGameId(gameId);
  }, []);

  // Keyboard shortcut [Escape] exits game or closes modal immediately
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.code === "Escape") {
        if (isDossierOpen) {
          setIsDossierOpen(false);
        } else if (activeGameId !== null) {
          returnToWelcome();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeGameId, isDossierOpen, returnToWelcome]);

  const handleIdleTimeout = useCallback(() => {
    if (typeof document !== "undefined" && document.exitPointerLock) {
      document.exitPointerLock();
    }
    setActiveGameId(null);
    setIsDossierOpen(false);
  }, []);

  const handleUserActivity = useCallback(() => {
    lastEyeCatcherRef.current = Date.now();
  }, []);

  const { registerActivity } = useIdleTimeout({
    enabled: activeGameId !== null || isDossierOpen,
    onTimeout: handleIdleTimeout,
    onActivity: handleUserActivity,
  });

  // Trigger Eye-Catcher Glitch Animation
  const triggerFX = useCallback(() => {
    setActiveFXType("glitch");

    let count = 0;
    const interval = setInterval(() => {
      count++;
      const scrambled = "EXO-CULTURES"
        .split("")
        .map((char) => (char === "-" ? "-" : ALIEN_GLYPHS[Math.floor(Math.random() * ALIEN_GLYPHS.length)]))
        .join("");
      setDisplayTitle(scrambled);

      if (count >= 10) {
        clearInterval(interval);
        setDisplayTitle("EXO-CULTURES");
        setActiveFXType(null);
      }
    }, 75);
  }, []);

  const handleInputs = useCallback(
    (currentInputs: ArcadeInputs) => {
      const prev = prevInputsRef.current;
      prevInputsRef.current = currentInputs;

      const hasAnyInput =
        currentInputs.up ||
        currentInputs.down ||
        currentInputs.left ||
        currentInputs.right ||
        currentInputs.action1 ||
        currentInputs.action2 ||
        currentInputs.action3 ||
        currentInputs.action4 ||
        currentInputs.start ||
        currentInputs.select;

      if (hasAnyInput) {
        registerActivity();
      }

      // If Dossier Modal is open: [B] or Start/Select closes it
      if (isDossierOpen) {
        if (
          (currentInputs.action2 && (!prev || !prev.action2)) ||
          (currentInputs.start && (!prev || !prev.start)) ||
          (currentInputs.select && (!prev || !prev.select))
        ) {
          setIsDossierOpen(false);
        }
        return;
      }

      // In active game: allow pressing Action 2 [B Button] or select to exit to welcome
      if (activeGameId !== null) {
        if (
          (currentInputs.action2 && (!prev || !prev.action2)) ||
          (currentInputs.select && (!prev || !prev.select))
        ) {
          returnToWelcome();
        }
        return;
      }

      // Action 4 [Y Button] opens the Expo Dossier
      if (currentInputs.action4 && (!prev || !prev.action4)) {
        setIsDossierOpen(true);
        return;
      }

      // In Welcome Screen: gamepad A/Start launches first game
      if (activeGameId === null) {
        if ((currentInputs.action1 && (!prev || !prev.action1)) || (currentInputs.start && (!prev || !prev.start))) {
          if (GAMES.length > 0) {
            launchGame(GAMES[0].id);
          }
        }
        if (currentInputs.action3 && (!prev || !prev.action3)) {
          triggerFX();
        }
      }
    },
    [activeGameId, isDossierOpen, launchGame, registerActivity, returnToWelcome, triggerFX]
  );

  const { exitHoldProgress, hasGamepad } = useArcadeInput(handleInputs, returnToWelcome);

  // Periodic Eye-Catcher
  useEffect(() => {
    if (activeGameId !== null || isDossierOpen) return;

    const interval = setInterval(() => {
      const idleTime = Date.now() - lastEyeCatcherRef.current;
      if (idleTime >= 18000) {
        triggerFX();
        lastEyeCatcherRef.current = Date.now();
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [activeGameId, isDossierOpen, triggerFX]);

  const ActiveGameComponent = activeGame?.component;

  return (
    <CRTOverlay
      exitHoldProgress={exitHoldProgress}
      hasGamepad={hasGamepad}
      activeFXType={activeFXType}
      theme={activeGame?.theme ?? "phosphor"}
      onClose={isDossierOpen ? () => setIsDossierOpen(false) : activeGameId !== null ? returnToWelcome : undefined}
    >
      {/* Dossier Modal Overlay (Organism) */}
      <ExpoDossierModal
        isOpen={isDossierOpen}
        onClose={() => setIsDossierOpen(false)}
      />

      {/* Active Game Module */}
      {ActiveGameComponent ? (
        <ActiveGameComponent
          key={`${activeGame.id}-${sessionKey}`}
          onReturnToHub={returnToWelcome}
          onRestart={() => setSessionKey((k) => k + 1)}
        />
      ) : (
        /* Exhibition Presentation Welcome Hero (Organism) */
        <WelcomeHero
          displayTitle={displayTitle}
          isActive={!isDossierOpen}
          games={GAMES}
          onSelectGame={launchGame}
          onExplain={enterDossier}
        />
      )}
    </CRTOverlay>
  );
}
