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
import { readNormalizedGamepad } from "@/utils/gamepad";

export default function ArcadeLauncherHub() {
  // Active game ID: null = Welcome Hero screen, otherwise renders the matching game module
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [sessionKey, setSessionKey] = useState<number>(0);
  const [isDossierOpen, setIsDossierOpen] = useState<boolean>(false);

  const [activeFXType, setActiveFXType] = useState<"flash" | "glitch" | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  const lastEyeCatcherRef = useRef<number>(Date.now());
  const prevInputsRef = useRef<ArcadeInputs | null>(null);

  const activeGame = getGameById(activeGameId);

  const returnToWelcome = useCallback(() => {
    ArcadeAudio.playButtonPress();
    setActiveGameId(null);
  }, []);

  const enterDossier = useCallback(() => {
    ArcadeAudio.playButtonPress();
    setIsDossierOpen(true);
  }, []);

  const launchGame = useCallback((gameId: string) => {
    if (gameId === "expedition") {
      ArcadeAudio.stopButtonPress();
    } else {
      ArcadeAudio.playButtonPress();
    }
    setSessionKey((k) => k + 1);
    setActiveGameId(gameId);
  }, []);

  // Keyboard shortcut [Escape] exits game or closes modal immediately
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.code === "Escape") {
        if (isDossierOpen) {
          ArcadeAudio.playButtonPress();
          setIsDossierOpen(false);
        } else if (activeGameId !== null) {
          returnToWelcome();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeGameId, isDossierOpen, returnToWelcome]);

  // Hidden LT (pad.l2) fullscreen toggle from main menu (or anywhere in the hub)
  useEffect(() => {
    let rafId = 0;
    let prevL2 = false;
    const pollFullscreen = () => {
      const pad = readNormalizedGamepad();
      if (pad.connected) {
        if (pad.l2 && !prevL2) {
          try {
            if (document.fullscreenElement) {
              void document.exitFullscreen().catch(() => {});
            } else {
              void document.documentElement.requestFullscreen().catch(() => {});
            }
          } catch {
            // Ignore fullscreen errors
          }
        }
        prevL2 = pad.l2;
      } else {
        prevL2 = false;
      }
      rafId = requestAnimationFrame(pollFullscreen);
    };
    rafId = requestAnimationFrame(pollFullscreen);
    return () => cancelAnimationFrame(rafId);
  }, []);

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

  // Respect OS/browser prefers-reduced-motion setting
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);
    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // Trigger Eye-Catcher Broken Glass Flash
  const triggerFX = useCallback(() => {
    if (prefersReducedMotion) return;
    setActiveFXType("flash");
    setTimeout(() => setActiveFXType(null), 850);
  }, [prefersReducedMotion]);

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

      // In active game: SELECT + START hold (handled by useArcadeInput) or Escape exits to welcome
      if (activeGameId !== null) {
        return;
      }

      // Action 4 [Y Button] opens the Expo Dossier
      if (currentInputs.action4 && (!prev || !prev.action4)) {
        setIsDossierOpen(true);
        return;
      }

      // In Welcome Screen: navigation & selection are handled by useMenuNavigation
      if (activeGameId === null) {
        if (currentInputs.action3 && (!prev || !prev.action3)) {
          triggerFX();
        }
      }
    },
    [activeGameId, isDossierOpen, launchGame, registerActivity, returnToWelcome, triggerFX]
  );

  const { exitHoldProgress } = useArcadeInput(handleInputs, returnToWelcome);

  // Periodic Eye-Catcher
  useEffect(() => {
    if (activeGameId !== null || isDossierOpen || prefersReducedMotion) return;

    const interval = setInterval(() => {
      const idleTime = Date.now() - lastEyeCatcherRef.current;
      if (idleTime >= 10000) {
        triggerFX();
        lastEyeCatcherRef.current = Date.now();
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [activeGameId, isDossierOpen, prefersReducedMotion, triggerFX]);

  const ActiveGameComponent = activeGame?.component;

  return (
    <CRTOverlay
      exitHoldProgress={exitHoldProgress}
      activeFXType={activeFXType}
      theme={activeGame ? (activeGame.theme ?? "phosphor") : "monochrome"}
    >
      {/* Dossier Modal Overlay (Organism) */}
      <ExpoDossierModal
        isOpen={isDossierOpen}
        onClose={() => setIsDossierOpen(false)}
        onLaunchGame={(gameId) => {
          setIsDossierOpen(false);
          launchGame(gameId);
        }}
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
          isActive={!isDossierOpen}
          isFlashing={activeFXType === "flash"}
          games={GAMES.filter((g) => !g.hidden)}
          onSelectGame={launchGame}
          onExplain={enterDossier}
        />
      )}
    </CRTOverlay>
  );
}
