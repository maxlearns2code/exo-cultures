import { useEffect, useRef, useState } from "react";
import { ArcadeAudio } from "@/utils/audio";
import { readNormalizedGamepad } from "@/utils/gamepad";

interface UseMenuNavigationOptions {
  enabled: boolean;
  count: number;
  initialIndex?: number;
  silent?: boolean;
  onSelect: (index: number) => void;
}

/**
 * Enables Arrow-key navigation (Up/Down/Left/Right) and Enter/Space activation
 * across arcade menu buttons.
 */
export function useMenuNavigation({
  enabled,
  count,
  initialIndex = 0,
  silent = false,
  onSelect,
}: UseMenuNavigationOptions) {
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);
  const selectedRef = useRef(selectedIndex);
  selectedRef.current = selectedIndex;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!enabled) {
      setSelectedIndex(initialIndex);
    }
  }, [enabled, initialIndex]);

  useEffect(() => {
    if (!enabled || count <= 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowUp" || e.code === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        if (!silent) ArcadeAudio.playButtonPress();
        setSelectedIndex((prev) => (prev - 1 + count) % count);
      } else if (e.code === "ArrowDown" || e.code === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        if (!silent) ArcadeAudio.playButtonPress();
        setSelectedIndex((prev) => (prev + 1) % count);
      } else if (
        !e.repeat &&
        (e.key === "Enter" || e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space")
      ) {
        e.preventDefault();
        e.stopPropagation();
        onSelectRef.current(selectedRef.current);
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);

    let rafId = 0;
    const initialPad = readNormalizedGamepad();
    let prevPad = {
      up: initialPad.connected ? initialPad.up || initialPad.left : false,
      down: initialPad.connected ? initialPad.down || initialPad.right : false,
      select: initialPad.connected ? initialPad.a : false,
    };
    const pollPad = () => {
      const pad = readNormalizedGamepad();
      if (pad.connected) {
        const upNow = pad.up || pad.left;
        const downNow = pad.down || pad.right;
        const selNow = pad.a;
        if (upNow && !prevPad.up) {
          if (!silent) ArcadeAudio.playButtonPress();
          setSelectedIndex((prev) => (prev - 1 + count) % count);
        } else if (downNow && !prevPad.down) {
          if (!silent) ArcadeAudio.playButtonPress();
          setSelectedIndex((prev) => (prev + 1) % count);
        } else if (selNow && !prevPad.select) {
          onSelectRef.current(selectedRef.current);
        }
        prevPad = { up: upNow, down: downNow, select: selNow };
      } else {
        prevPad = { up: false, down: false, select: false };
      }
      rafId = requestAnimationFrame(pollPad);
    };
    rafId = requestAnimationFrame(pollPad);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [enabled, count, silent]);

  return { selectedIndex, setSelectedIndex };
}
