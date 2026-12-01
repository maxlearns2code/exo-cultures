import React, { useEffect, useState } from "react";

export type TouchControlKey = "moveLeft" | "moveRight" | "jump" | "interact";

export interface Intro2DHUDProps {
  distanceMeters: number;
  signalStrength: number;
  statusBanner: string;
  statusLines?: string[];
  nearDoorway: boolean;
  nearShip?: boolean;
  shipDeparting?: boolean;
  transitioning: boolean;
  onSkipTo3D: () => void;
  onTouchControl?: (control: TouchControlKey, pressed: boolean) => void;
}

export function Intro2DHUD({
  distanceMeters,
  signalStrength,
  statusBanner,
  statusLines = [],
  nearDoorway,
  nearShip = false,
  shipDeparting = false,
  transitioning,
  onSkipTo3D,
  onTouchControl,
}: Intro2DHUDProps) {
  const [hasTouch, setHasTouch] = useState(false);

  useEffect(() => {
    const touchSupported =
      typeof window !== "undefined" &&
      ("ontouchstart" in window || navigator.maxTouchPoints > 0);
    setHasTouch(touchSupported);
  }, []);

  const bindTouchButton = (control: TouchControlKey) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      onTouchControl?.(control, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      }
      onTouchControl?.(control, false);
    },
    onPointerCancel: () => onTouchControl?.(control, false),
    onLostPointerCapture: () => onTouchControl?.(control, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  return (
    <>
      {/* TOP HUD: Surface Telemetry & Beacon Distance */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 pt-8 sm:pt-2.5 p-2.5 md:p-3 backdrop-blur-sm bg-[#021207]/85 border-b-2 border-[#22c55e]/60">
        <div className="flex items-center gap-2.5 sm:pl-24">
          <div>
            <h1 className="text-[10px] md:text-xs font-bold tracking-wider uppercase arcade-text phosphor-text-glow">
              PART 1 // PLANET ØRGÄÆ SURFACE
            </h1>
            <p className="text-[9px] tracking-widest hidden sm:block mt-0.5 text-[#22c55e]/80">
              CROSS THE ROCKY SURFACE TO THE MOUNTAIN CAVE ENTRANCE
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:pr-44">
          <div className="flex flex-col items-end gap-1 min-w-[130px] md:min-w-[180px]">
            <div className="flex items-center justify-between w-full text-[9px] font-bold">
              <span className="text-[#4ade80]">CAVE ENTRANCE:</span>
              <span className="text-[#86efac]">{distanceMeters}m</span>
            </div>
            <div className="w-full h-2 rounded border overflow-hidden border-[#22c55e]/60 bg-[#010a04]">
              <div
                className="h-full transition-all duration-150 bg-gradient-to-r from-[#15803d] via-[#22c55e] to-[#86efac] shadow-[0_0_10px_rgba(74,222,128,0.6)]"
                style={{ width: `${signalStrength}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SYSTEM STATUS LINES (appear slowly line-by-line after landing) */}
      {(statusLines.length > 0 || statusBanner) && (
        <div className="absolute top-24 sm:top-24 left-0 right-0 z-20 pointer-events-none flex flex-col items-center gap-1.5 px-4 text-center">
          {(statusLines.length > 0 ? statusLines : [statusBanner]).map((line) => (
            <div
              key={line}
              className="animate-slow-text text-[10px] md:text-xs font-bold tracking-wider text-[#86efac] phosphor-text-glow drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
            >
              {line}
            </div>
          ))}
        </div>
      )}

      {/* NEAR DOORWAY PROMPT */}
      {nearDoorway && !transitioning && !shipDeparting && (
        <div className="absolute bottom-32 sm:bottom-20 left-0 right-0 z-20 pointer-events-none flex justify-center px-4">
          <div className="px-4 py-2 rounded text-xs font-bold animate-bounce bg-[#031d0c]/95 border-2 border-[#4ade80] text-[#86efac] shadow-[0_0_20px_rgba(74,222,128,0.45)]">
            WALK INTO THE CAVE ENTRANCE OR PRESS [E] / [A] TO ENTER
          </div>
        </div>
      )}

      {/* MOBILE / TOUCH CONTROLS OVERLAY */}
      {onTouchControl && !transitioning && (
        <div
          className={`${
            hasTouch ? "flex" : "flex md:hidden"
          } absolute bottom-14 left-3 right-3 z-30 items-end justify-between pointer-events-none select-none touch-none`}
        >
          {/* Left Thumb: Move Left / Right */}
          <div className="flex items-center gap-2.5 pointer-events-auto touch-none">
            <button
              type="button"
              aria-label="Move Left"
              {...bindTouchButton("moveLeft")}
              className="w-14 h-14 rounded-lg border-2 border-[#4ade80]/75 bg-[#021509]/80 active:bg-[#4ade80] active:text-[#021206] text-[#86efac] font-bold text-xl flex items-center justify-center shadow-[0_0_14px_rgba(34,197,94,0.3)] touch-none"
            >
              ◀
            </button>
            <button
              type="button"
              aria-label="Move Right"
              {...bindTouchButton("moveRight")}
              className="w-14 h-14 rounded-lg border-2 border-[#4ade80]/75 bg-[#021509]/80 active:bg-[#4ade80] active:text-[#021206] text-[#86efac] font-bold text-xl flex items-center justify-center shadow-[0_0_14px_rgba(34,197,94,0.3)] touch-none"
            >
              ▶
            </button>
          </div>

          {/* Right Thumb: Enter Portal (when near) + Jump */}
          <div className="flex items-center gap-2.5 pointer-events-auto touch-none">
            {nearDoorway && (
              <button
                type="button"
                aria-label="Enter Building"
                {...bindTouchButton("interact")}
                className="h-14 px-4 rounded-lg border-2 border-[#86efac] bg-[#15803d]/90 active:bg-[#4ade80] active:text-[#021206] text-[#ecfdf5] font-bold text-xs tracking-wider uppercase flex items-center justify-center shadow-[0_0_18px_rgba(74,222,128,0.55)] animate-pulse touch-none"
              >
                ENTER
              </button>
            )}
            <button
              type="button"
              aria-label="Jump"
              {...bindTouchButton("jump")}
              className="w-16 h-14 rounded-lg border-2 border-[#4ade80]/75 bg-[#021509]/80 active:bg-[#4ade80] active:text-[#021206] text-[#86efac] font-bold text-xs tracking-wider uppercase flex flex-col items-center justify-center shadow-[0_0_14px_rgba(34,197,94,0.3)] touch-none"
            >
              <span className="text-sm leading-none">▲</span>
              <span>JUMP</span>
            </button>
          </div>
        </div>
      )}

      {/* TRANSITION WASH INTO 3D GAME */}
      {transitioning && (
        <div className="absolute inset-0 z-40 bg-[#4ade80]/25 backdrop-blur-[2px] flex items-center justify-center animate-pulse">
          <div className="px-6 py-4 bg-[#021207]/95 border-2 border-[#86efac] text-center shadow-[0_0_40px_rgba(74,222,128,0.65)]">
            <p className="arcade-text text-xs md:text-sm text-[#86efac] phosphor-text-glow">
              ENTERING SUBTERRANEAN STRUCTURE
            </p>
            <p className="text-[10px] text-[#4ade80] mt-2 tracking-widest">
              CALIBRATING 3D PHOTONIC LIDAR...
            </p>
          </div>
        </div>
      )}

      {/* BOTTOM HUD */}
      <div className="relative z-20 p-2.5 backdrop-blur-sm flex flex-wrap items-center justify-between gap-2 text-[9px] md:text-[10px] bg-[#021207]/85 border-t border-[#22c55e]/50">
        <span className="hidden sm:inline font-bold text-[#86efac]/90">
          [A/D / ←→]: RUN • [SPACE / W]: JUMP • [SHIFT]: SPRINT • [B / ESC]: MENU
        </span>
        <span className="sm:hidden font-bold text-[#86efac]/90">
          TOUCH PAD TO MOVE &amp; JUMP
        </span>

        <button
          onClick={onSkipTo3D}
          className="px-2.5 py-1 border border-[#22c55e]/70 bg-[#031d0c] hover:bg-[#4ade80] hover:text-[#021206] text-[#86efac] font-bold transition-colors cursor-pointer"
        >
          [SKIP TO 3D LIDAR →]
        </button>
      </div>
    </>
  );
}
