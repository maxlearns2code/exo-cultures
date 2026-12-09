import React from "react";

export type ButtonVariant = "mono-primary" | "mono-secondary";

interface ArcadeButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  "mono-primary":
    "bg-[#e9ecea] hover:bg-white text-[#050606] border-2 border-[#e9ecea] shadow-[0_0_20px_rgba(233,236,234,0.28)] font-bold active:translate-x-0.5 active:translate-y-0.5 focus-visible:ring-[#e9ecea]",
  "mono-secondary":
    "bg-[#050606]/90 hover:bg-[#e9ecea]/15 text-[#e9ecea] hover:text-white border-2 border-[#e9ecea]/60 hover:border-[#e9ecea] shadow-[0_0_14px_rgba(233,236,234,0.12)] font-bold active:translate-x-0.5 active:translate-y-0.5 focus-visible:ring-[#b9bfbc]",
};

const SIZE_CLASSES = {
  sm: "px-2 py-1 text-[10px]",
  md: "px-3.5 py-1.5 text-xs",
  lg: "px-6 py-3 text-xs md:text-sm tracking-wider",
};

export function PlayArrowIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 9 10"
      className={`w-[9px] h-[10px] shrink-0 -translate-y-[1px] ${className}`}
      fill="currentColor"
      aria-hidden="true"
    >
      <polygon points="0,0 9,5 0,10" />
    </svg>
  );
}

export function ArcadeButton({
  variant = "mono-primary",
  size = "md",
  className = "",
  children,
  ...props
}: ArcadeButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-mono uppercase tracking-wider transition-all cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050606] disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
