import React, { useEffect, useRef } from "react";
import { ArcadeButton, PlayArrowIcon } from "@/components/atoms/Button";
import { useMenuNavigation } from "@/hooks/useMenuNavigation";
import { LoseReason } from "../lib/lidar3d/types";
import lidar3dContent from "../data/lidar3dContent.json";

export interface DoorLockedModalProps {
  isOpen: boolean;
  onContinue: () => void;
}

interface MilestoneModalProps extends DoorLockedModalProps {
  title: string;
  continueLabel: string;
  children: React.ReactNode;
}

function MilestoneModal({ isOpen, onContinue, title, continueLabel, children }: MilestoneModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.focus();
    }
  }, [isOpen]);

  useMenuNavigation({
    enabled: isOpen,
    count: 1,
    initialIndex: 0,
    silent: true,
    onSelect: () => onContinue(),
  });

  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-50 backdrop-blur-md flex flex-col items-center justify-center p-4 md:p-6 text-center select-none font-mono bg-black/88">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="milestone-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg p-6 text-center overflow-hidden bg-[#050606] border-2 border-[#e9ecea]/80 shadow-[0_0_32px_rgba(233,236,234,0.18)] focus:outline-none"
      >
        <div className="relative z-10">
          <h2
            id="milestone-modal-title"
            className="text-base md:text-lg font-bold mb-3 uppercase tracking-wider leading-relaxed arcade-text text-[#e9ecea]"
          >
            {title}
          </h2>
          {children}
          <ArcadeButton
            variant="mono-primary"
            size="md"
            onClick={onContinue}
            className="w-full sm:w-auto px-8 py-2.5 arcade-text text-[10px] ring-2 ring-[#e9ecea] ring-offset-2 ring-offset-[#050606]"
          >
            <span className="inline-flex items-center justify-center gap-2">
              <span>{continueLabel}</span>
              <PlayArrowIcon />
            </span>
          </ArcadeButton>
        </div>
      </div>
    </div>
  );
}

export function DoorLockedModal({ isOpen, onContinue }: DoorLockedModalProps) {
  return (
    <MilestoneModal
      isOpen={isOpen}
      onContinue={onContinue}
      title={lidar3dContent.modals.doorLocked.title}
      continueLabel={lidar3dContent.modals.doorLocked.continueButton}
    >
      <p className="text-xs leading-relaxed mb-5 text-[#d4d8d6]/90">
        {lidar3dContent.modals.doorLocked.body}
      </p>
    </MilestoneModal>
  );
}

export function LockerOpenedModal({ isOpen, onContinue }: DoorLockedModalProps) {
  return (
    <MilestoneModal
      isOpen={isOpen}
      onContinue={onContinue}
      title={lidar3dContent.modals.lockerOpened.title}
      continueLabel={lidar3dContent.modals.lockerOpened.continueButton}
    >
      <p className="text-xs leading-relaxed mb-3 text-[#d4d8d6]/90">
        {lidar3dContent.modals.lockerOpened.body}
      </p>
      <div className="text-left p-3 mb-5 border border-[#e9ecea]/40 bg-[#0a0c0c] text-[11px] leading-relaxed text-[#e9ecea]">
        <p className="italic text-[#d4d8d6]">
          &ldquo;{lidar3dContent.modals.lockerOpened.letterQuote}&rdquo;
        </p>
      </div>
    </MilestoneModal>
  );
}

interface GameModalProps {
  gameOver: "win" | "lose" | null;
  loseReason?: LoseReason;
  onReturnToHub: () => void;
  onRestart: () => void;
}

export function GameModal({
  gameOver,
  loseReason = "virus",
  onReturnToHub,
  onRestart,
}: GameModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (gameOver) {
      dialogRef.current?.focus();
    }
  }, [gameOver]);

  const { selectedIndex, setSelectedIndex } = useMenuNavigation({
    enabled: Boolean(gameOver),
    count: 2,
    initialIndex: 1,
    silent: true,
    onSelect: (idx) => {
      if (idx === 0) onReturnToHub();
      else onRestart();
    },
  });

  if (!gameOver) return null;

  return (
    <div className="absolute inset-0 z-50 backdrop-blur-md flex flex-col items-center justify-center p-4 md:p-6 text-center select-none font-mono bg-black/92">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg p-6 text-center overflow-hidden bg-[#050606] border-2 border-[#e9ecea]/80 shadow-[0_0_32px_rgba(233,236,234,0.18)] focus:outline-none"
      >
        <div className="relative z-10">
          {gameOver === "win" ? (
            <>
              <h2
                id="game-modal-title"
                className="text-base md:text-lg font-bold mb-2 uppercase tracking-wider leading-relaxed arcade-text text-[#e9ecea]"
              >
                {lidar3dContent.modals.win.title}
              </h2>
              <p className="text-xs leading-relaxed mb-4 text-[#d4d8d6]/90">
                {lidar3dContent.modals.win.subtitle}
              </p>

              <div className="text-left p-3.5 mb-5 rounded border border-[#e9ecea]/40 bg-[#0a0c0c] text-[11px] leading-relaxed text-[#e9ecea]">
                <p className="font-bold text-white mb-1">
                  {lidar3dContent.modals.win.letterGreeting}
                </p>
                <p className="mb-1.5">
                  {lidar3dContent.modals.win.letterBody}
                </p>
                <p className="text-right font-bold text-white">
                  {lidar3dContent.modals.win.letterSignOff}
                </p>
              </div>
            </>
          ) : (
            <h2
              id="game-modal-title"
              className="text-sm md:text-base font-bold mb-6 uppercase tracking-wider leading-loose arcade-text text-[#fda4af] flex flex-col gap-1"
            >
              {(loseReason === "alien"
                ? lidar3dContent.modals.lose.alien
                : lidar3dContent.modals.lose.virus
              ).map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h2>
          )}

          <div className="flex flex-col sm:flex-row gap-3 w-full mt-2">
            <ArcadeButton
              variant="mono-secondary"
              size="md"
              onClick={onReturnToHub}
              onMouseEnter={() => setSelectedIndex(0)}
              className={`flex-1 py-2.5 arcade-text text-[10px] ${
                selectedIndex === 0 ? "ring-2 ring-[#b9bfbc] ring-offset-2 ring-offset-[#050606]" : ""
              }`}
            >
              <span>{lidar3dContent.modals.actions.close}</span>
            </ArcadeButton>
            <ArcadeButton
              variant="mono-primary"
              size="md"
              onClick={onRestart}
              onMouseEnter={() => setSelectedIndex(1)}
              className={`flex-1 py-2.5 arcade-text text-[10px] ${
                selectedIndex === 1 ? "ring-2 ring-[#e9ecea] ring-offset-2 ring-offset-[#050606]" : ""
              }`}
            >
              <span className="inline-flex items-center justify-center gap-2">
                <span>{lidar3dContent.modals.actions.playAgain}</span>
                <PlayArrowIcon />
              </span>
            </ArcadeButton>
          </div>
        </div>
      </div>
    </div>
  );
}
