import type { ComponentType } from "react";

export interface GameEntryProps {
  onReturnToHub: () => void;
  onRestart?: () => void;
}

export interface GameDefinition {
  id: string;
  title: string;
  buttonLabel: string;
  subtitle?: string;
  theme?: "phosphor" | "monochrome";
  hidden?: boolean;
  component: ComponentType<GameEntryProps>;
}
