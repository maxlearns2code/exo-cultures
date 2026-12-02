import { useEffect, useRef, useState } from "react";
import { ArcadeAudio } from "@/utils/audio";

interface UseMenuNavigationOptions {
  enabled: boolean;
  count: number;
  initialIndex?: number;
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
        ArcadeAudio.playButtonPress();
        setSelectedIndex((prev) => (prev - 1 + count) % count);
      } else if (e.code === "ArrowDown" || e.code === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        ArcadeAudio.playButtonPress();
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
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [enabled, count]);

  return { selectedIndex, setSelectedIndex };
}
