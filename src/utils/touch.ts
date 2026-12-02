import React from "react";

/**
 * Returns event handlers for hold-to-activate touch/pointer buttons on mobile and desktop.
 * Calls preventDefault & stopPropagation so button presses never trigger canvas drag or selection.
 */
export function bindHoldButton(onChange: (pressed: boolean) => void) {
  return {
    onTouchStart: (e: React.TouchEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      onChange(true);
    },
    onTouchEnd: (e: React.TouchEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      onChange(false);
    },
    onTouchCancel: (e: React.TouchEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onChange(false);
    },
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "touch") return;
      e.preventDefault();
      e.stopPropagation();
      onChange(true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "touch") return;
      e.preventDefault();
      e.stopPropagation();
      onChange(false);
    },
    onPointerCancel: () => onChange(false),
    onPointerLeave: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType !== "touch" && e.buttons > 0) {
        onChange(false);
      }
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };
}
