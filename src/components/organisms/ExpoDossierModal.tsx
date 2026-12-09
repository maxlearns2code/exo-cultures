"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  DOSSIER_TAB_ITEMS,
  DOSSIER_TABS,
  DossierFocusZone,
  DossierTab,
  DossierTabContent,
} from "./ExpoDossierTabs";
import { ArcadeAudio } from "@/utils/audio";
import { readNormalizedGamepad } from "@/utils/gamepad";
import dossierData from "@/data/expoDossierData.json";

const { modal: MODAL_DATA } = dossierData;

interface ExpoDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchGame?: (gameId: string) => void;
}

const HEADER_BUTTON_BASE_CLASS =
  "h-10 flex items-center justify-center rounded border border-[#e9ecea]/30 bg-[#050606] hover:border-[#e9ecea]/85 hover:bg-[#151818] transition-colors cursor-pointer opacity-80 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e9ecea] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0c0c] focus-visible:opacity-100";

function getHeaderButtonClass(isFocused: boolean, extraClass: string) {
  return `${extraClass} ${HEADER_BUTTON_BASE_CLASS} ${
    isFocused ? "ring-2 ring-[#e9ecea] ring-offset-2 ring-offset-[#0a0c0c] opacity-100" : ""
  }`;
}

export function ExpoDossierModal({
  isOpen,
  onClose,
  onLaunchGame,
}: ExpoDossierModalProps) {
  const [activeTab, setActiveTab] = useState<DossierTab>("signal");
  const [focusZone, setFocusZone] = useState<DossierFocusZone>("tabs");
  const [headerIndex, setHeaderIndex] = useState<number>(0);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef<boolean>(false);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({ activeTab, focusZone, headerIndex, onClose, onLaunchGame });
  stateRef.current = { activeTab, focusZone, headerIndex, onClose, onLaunchGame };

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialogRef.current?.focus();
    } else if (!isOpen && wasOpenRef.current) {
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev !== document.body && prev.isConnected) {
        prev.focus();
      } else {
        document.getElementById("concept-dossier-trigger")?.focus();
      }
      setFocusZone("tabs");
      setHeaderIndex(0);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (focusZone === "prototype-cta" && ctaRef.current) {
      ctaRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [focusZone]);

  useEffect(() => {
    if (!isOpen) return;

    const moveHorizontal = (delta: number) => {
      const { focusZone: zone, onLaunchGame: launch } = stateRef.current;
      ArcadeAudio.playButtonPress();
      if (zone === "header") {
        const headerCount = launch ? 2 : 1;
        setHeaderIndex((prev) => (prev + delta + headerCount) % headerCount);
      } else if (zone === "tabs") {
        setActiveTab((prev) => {
          const idx = DOSSIER_TABS.indexOf(prev);
          return DOSSIER_TABS[(idx + delta + DOSSIER_TABS.length) % DOSSIER_TABS.length];
        });
      }
    };

    const moveUp = () => {
      const { focusZone: zone } = stateRef.current;
      if (zone === "prototype-cta") {
        ArcadeAudio.playButtonPress();
        setFocusZone("tabs");
      } else if (zone === "tabs") {
        if (contentRef.current && contentRef.current.scrollTop > 4) {
          contentRef.current.scrollBy({ top: -120, behavior: "smooth" });
        } else {
          ArcadeAudio.playButtonPress();
          setFocusZone("header");
        }
      }
    };

    const moveDown = () => {
      const { focusZone: zone, activeTab: tab, onLaunchGame: launch } = stateRef.current;
      if (zone === "header") {
        ArcadeAudio.playButtonPress();
        setFocusZone("tabs");
      } else if (zone === "tabs") {
        if (tab === "chapters" && launch) {
          ArcadeAudio.playButtonPress();
          setFocusZone("prototype-cta");
        } else if (contentRef.current) {
          contentRef.current.scrollBy({ top: 120, behavior: "smooth" });
        }
      } else if (zone === "prototype-cta" && contentRef.current) {
        contentRef.current.scrollBy({ top: 120, behavior: "smooth" });
      }
    };

    const activate = () => {
      const { focusZone: zone, headerIndex: hIdx, onClose: close, onLaunchGame: launch } = stateRef.current;
      if (zone === "header") {
        if (launch && hIdx === 0) {
          launch("expedition");
        } else {
          ArcadeAudio.playButtonPress();
          close();
        }
      } else if (zone === "prototype-cta" && launch) {
        launch("expedition");
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft") {
        e.preventDefault();
        moveHorizontal(-1);
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        moveHorizontal(1);
      } else if (e.code === "ArrowUp") {
        e.preventDefault();
        moveUp();
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        moveDown();
      } else if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          e.preventDefault();
          dialogRef.current.focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (e.shiftKey) {
          if (active === first || active === dialogRef.current) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          e.preventDefault();
          first.focus();
        }
      } else if (!e.repeat && (e.code === "Enter" || e.code === "Space")) {
        if (stateRef.current.focusZone !== "tabs") {
          e.preventDefault();
          e.stopPropagation();
          activate();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    let rafId = 0;
    let prevPad = { left: false, right: false, up: false, down: false, a: false };
    const pollPad = () => {
      const pad = readNormalizedGamepad();
      if (pad.connected) {
        if (pad.left && !prevPad.left) moveHorizontal(-1);
        else if (pad.right && !prevPad.right) moveHorizontal(1);
        if (pad.up && !prevPad.up) moveUp();
        else if (pad.down && !prevPad.down) moveDown();
        if (pad.a && !prevPad.a) activate();
        prevPad = { left: pad.left, right: pad.right, up: pad.up, down: pad.down, a: pad.a };
      } else {
        prevPad = { left: false, right: false, up: false, down: false, a: false };
      }
      rafId = requestAnimationFrame(pollPad);
    };
    rafId = requestAnimationFrame(pollPad);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[250] bg-black/95 flex items-center justify-center pt-10 px-0 pb-0 md:absolute md:inset-0 md:bg-black/92 md:pt-12 md:pb-7 md:px-8 font-mono text-[#e9ecea] select-none backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="expo-dossier-title"
        className="relative w-full h-full bg-[#050606] border-0 md:border-2 border-[#e9ecea]/80 md:shadow-[0_0_36px_rgba(233,236,234,0.14)] flex flex-col overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="relative z-10 p-3 md:p-4 border-b-2 border-[#e9ecea]/35 bg-[#0a0c0c] flex items-start justify-between gap-3">
          <div>
            <h2
              id="expo-dossier-title"
              className="arcade-text text-[#e9ecea] text-[11px] md:text-xs font-bold uppercase tracking-wider leading-relaxed"
            >
              {MODAL_DATA.title}
            </h2>
            <p className="text-[10px] text-[#b9bfbc]/80 mt-1">
              {MODAL_DATA.subtitle}
            </p>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            {onLaunchGame && (
              <button
                type="button"
                onClick={() => onLaunchGame("expedition")}
                title={MODAL_DATA.archiveTitle}
                aria-label={MODAL_DATA.archiveAriaLabel}
                className={getHeaderButtonClass(
                  focusZone === "header" && headerIndex === 0,
                  "w-10"
                )}
              >
                <img
                  src="/assets/egg.png"
                  alt=""
                  draggable={false}
                  className="w-7 h-7 object-contain"
                  style={{ imageRendering: "pixelated" }}
                />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              title={MODAL_DATA.closeAriaLabel}
              aria-label={MODAL_DATA.closeAriaLabel}
              className={getHeaderButtonClass(
                focusZone === "header" && headerIndex === (onLaunchGame ? 1 : 0),
                "px-3 text-[#e9ecea] arcade-text text-[10px] font-bold whitespace-nowrap"
              )}
            >
              {MODAL_DATA.closeLabel}
            </button>
          </div>
        </div>

        {/* Tab Navigation: 5 Distinct Focused Tabs */}
        <div
          role="tablist"
          aria-label={MODAL_DATA.tablistAriaLabel}
          className="relative z-10 flex flex-wrap text-[10px] md:text-xs border-b-2 border-[#e9ecea]/25 bg-[#050606]"
        >
          {DOSSIER_TAB_ITEMS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              id={`dossier-tab-${tab.id}`}
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`dossier-tabpanel-${tab.id}`}
              onClick={() => {
                ArcadeAudio.playButtonPress();
                setFocusZone("tabs");
                setActiveTab(tab.id);
              }}
              className={`flex-auto text-center whitespace-nowrap px-3 py-2 font-bold uppercase transition-colors cursor-pointer border-r border-[#e9ecea]/15 last:border-r-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#e9ecea] ${
                activeTab === tab.id
                  ? focusZone === "tabs"
                    ? "bg-[#e9ecea] text-[#050606] font-bold shadow-[0_0_12px_rgba(233,236,234,0.25)]"
                    : "bg-[#e9ecea]/55 text-[#050606] font-bold"
                  : "text-[#b9bfbc]/75 hover:text-[#e9ecea] hover:bg-[#111414]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content Body (Scrollable, hidden scrollbar) */}
        <div
          ref={contentRef}
          id={`dossier-tabpanel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`dossier-tab-${activeTab}`}
          tabIndex={0}
          className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar p-4 md:p-6 space-y-6 text-xs md:text-sm leading-relaxed text-[#d4d8d6] focus:outline-none"
        >
          <DossierTabContent
            activeTab={activeTab}
            focusZone={focusZone}
            ctaRef={ctaRef}
            onLaunchGame={onLaunchGame}
          />
        </div>

        {/* Modal Footer */}
        <div className="relative z-10 p-3 flex items-center justify-between text-[10px] border-t-2 border-[#e9ecea]/25 bg-[#050606] text-[#b9bfbc]/75">
          <span>{MODAL_DATA.footerLeft}</span>
          <span className="opacity-80">{MODAL_DATA.footerRight}</span>
        </div>
      </div>
    </div>
  );
}
