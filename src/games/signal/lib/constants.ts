import type { LogData } from "./types";

export const VW = 320;
export const VH = 180;
export const TS = 10;
export const MW = 420;
export const MH = 26;
export const INSIDE_X = 85.5 * TS;
export const OS = 3;
export const MAXP = 9000;

export const SERIF = 'Georgia, "Times New Roman", serif';
export const TITLE_FONT = '"BytePoliceBlackItal", Georgia, "Times New Roman", serif';
export const SUB_FONT = '"BytePoliceExpand", "Chakra Petch", sans-serif';
export const MONO = 'ui-monospace, Menlo, Monaco, "Cascadia Mono", monospace';

export const SIGNAL_ASSET_PATHS = {
  background: "/assets/signal/background.png",
  foregroundWalking: "/assets/signal/Foreground_walking.png",
  foregroundGrass: "/assets/signal/Foreground_grass.png",
  caveGround: "/assets/signal/Cave_ground.png",
  caveRoof: "/assets/signal/Cave_roof.png",
  caveWall: "/assets/signal/Cave_wall.png",
  caveDoor: "/assets/signal/Cave_Door.png",
  box: "/assets/signal/Box.png",
  boxOpen: "/assets/signal/Box_open.png",
  virus: "/assets/signal/Virus.png",
  caveVirus: "/assets/signal/Cave_virus.png",
  building: "/assets/signal/Building.png",
  spaceship: "/assets/signal/Spaceship.png",
  flower: "/assets/signal/Flower_1.png",
  endingBackground: "/assets/signal/Ending scene/Ending_Scene_Background.png",
  endingForeground: "/assets/signal/Ending scene/Ending scene_foreground.png",
  endingGrass: "/assets/signal/Ending scene/Ending_scene_Grass.png",
  alienRun: [
    "/assets/signal/alien/alien-run-1.png",
    "/assets/signal/alien/alien-run-2.png",
    "/assets/signal/alien/alien-run-3.png",
    "/assets/signal/alien/alien-run-4.png",
  ],
  alienWalk: [
    "/assets/signal/alien/alien-walk-1.png",
    "/assets/signal/alien/alien-walk-2.png",
    "/assets/signal/alien/alien-walk-3.png",
    "/assets/signal/alien/alien-walk-4.png",
  ],
  portalFrames: Array.from(
    { length: 24 },
    (_, i) => `/assets/signal/Portal/portal-${String(i + 1).padStart(2, "0")}.png`
  ),
} as const;

export const SEQ_ORDER = ["x", "y", "z"] as const;

export const LOGS: LogData[] = [
  {
    who: "KAI",
    day: 3,
    t: "Day three. The whole forest hums, like it's breathing. Leo wants to see the tower that pulses at night. We'll be back before dark.",
  },
  {
    who: "LEO",
    day: 19,
    t: "Dad, if this ever reaches you: it's pitch black inside. Use the scanner. Don't stay in the green air. And don't let them hear you.",
  },
  {
    who: "KAI",
    day: 34,
    t: "The tall ones used to follow us around like curious animals. Today one screamed at Leo. Hide in the dark alcoves when they come. They can't see you there.",
  },
  {
    who: "LEO",
    day: 48,
    t: "The big door wants the old order. Lowest lever first, then the highest, then the one in the middle. Like climbing the tree at home.",
  },
  {
    who: "KAI",
    day: 57,
    t: "My eyes go grey at the edges now. Leo hears whispering in the walls. It knows our names. Last night it said yours.",
  },
  {
    who: "LEO",
    day: 61,
    t: "We folded the light into a door. Wake the three nodes and step through. It's safe on the other side, Dad. We're waiting. We'll always be waiting.",
  },
];

export interface IntroLine {
  prefix?: string;
  text: string;
  kind: "system" | "quote" | "end";
  delay: number;
}

export const INTRO_LINES: IntroLine[] = [
  { prefix: "> ", text: "Incoming transmission...", kind: "system", delay: 0 },
  { prefix: "> ", text: "Opening Voice Recording...", kind: "system", delay: 1.5 },
  { prefix: "> ", text: "DAD? DAD, IF YOU CAN HEAR THIS,", kind: "quote", delay: 3.0 },
  { text: "PLEASE COME FIND US. WE DON'T KNOW", kind: "quote", delay: 4.3 },
  { text: "HOW MUCH LONGER WE CAN STAY HERE.", kind: "quote", delay: 5.6 },
  { text: "EVERYTHING IS FALLING APART, AND WE", kind: "quote", delay: 6.9 },
  { text: "DON'T KNOW WHO ELSE TO TRUST.", kind: "quote", delay: 8.2 },
  { prefix: "> ", text: "Transmission LOst...", kind: "end", delay: 9.7 },
];

export const INTRO_TOTAL_SEC = 11.2;

export const ENDING: Array<[number, string]> = [
  [1.5, "Dad."],
  [4.0, "You found us."],
  [6.8, "We missed you so much."],
  [9.6, "We called and called."],
  [12.6, "And you came."],
];

export const PCOL = [
  "#e8ecea",
  "#d8c6a4",
  "#b8c4a0",
  "#9cb39a",
  "#e59a95",
  "#d9d2f0",
  "#ffffff",
];

export const PCA: string[][] = PCOL.map((h) => {
  const r = parseInt(h.slice(1, 3), 16);
  const g = parseInt(h.slice(3, 5), 16);
  const b = parseInt(h.slice(5, 7), 16);
  return Array.from({ length: 10 }, (_, i) => `rgba(${r},${g},${b},${((i + 1) / 10).toFixed(2)})`);
});
