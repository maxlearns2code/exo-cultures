import React from "react";

export interface ControlHintItem {
  keys: string;
  label: string;
}

interface ControlHintsProps {
  items: ControlHintItem[];
}

/** Renders a list of arcade/keyboard control hints with highlighted key badges. */
export function ControlHints({ items }: ControlHintsProps) {
  return (
    <>
      {items.map((item) => (
        <span key={`${item.keys}-${item.label}`}>
          <b className="text-[#b9bfbc] font-medium">{item.keys}</b> {item.label}
        </span>
      ))}
    </>
  );
}
