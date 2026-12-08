export interface NormalizedGamepadState {
  connected: boolean;
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  a: boolean;
  b: boolean;
  x: boolean;
  y: boolean;
  l1: boolean;
  r1: boolean;
  l2: boolean;
  r2: boolean;
  select: boolean;
  start: boolean;
}

const EMPTY_PAD: NormalizedGamepadState = {
  connected: false,
  up: false,
  down: false,
  left: false,
  right: false,
  a: false,
  b: false,
  x: false,
  y: false,
  l1: false,
  r1: false,
  l2: false,
  r2: false,
  select: false,
  start: false,
};

function hasAnyActivity(p: Gamepad): boolean {
  for (let i = 0; i < p.buttons.length; i++) {
    if (p.buttons[i]?.pressed) return true;
  }
  if (Math.abs(p.axes[0] ?? 0) > 0.35 || Math.abs(p.axes[1] ?? 0) > 0.35) return true;
  if (Math.abs(p.axes[2] ?? 0) > 0.35 || Math.abs(p.axes[3] ?? 0) > 0.35) return true;
  if (Math.abs(p.axes[6] ?? 0) > 0.35 || Math.abs(p.axes[7] ?? 0) > 0.35) return true;
  const hat = p.axes[9];
  if (hat !== undefined && hat >= -1.05 && hat <= 1.05) return true;
  return false;
}

function is8BitDoLike(id: string): boolean {
  const lower = id.toLowerCase();
  return lower.includes("8bitdo") || lower.includes("2dc8") || lower.includes("057e");
}

export function readNormalizedGamepad(): NormalizedGamepadState {
  if (typeof navigator === "undefined" || !navigator.getGamepads) {
    return EMPTY_PAD;
  }
  let pads: (Gamepad | null)[] = [];
  try {
    pads = Array.from(navigator.getGamepads() || []);
  } catch {
    return EMPTY_PAD;
  }

  const connected = pads.filter((p): p is Gamepad => Boolean(p && p.connected));
  if (connected.length === 0) return EMPTY_PAD;

  // Prefer a pad with active input, otherwise prefer 8BitDo, otherwise first connected pad
  const pad =
    connected.find((p) => hasAnyActivity(p)) ??
    connected.find((p) => is8BitDoLike(p.id)) ??
    connected[0];

  const b = (i: number) => Boolean(pad.buttons[i]?.pressed);
  const ax0 = pad.axes[0] ?? 0;
  const ax1 = pad.axes[1] ?? 0;
  const ax2 = pad.axes[2] ?? 0;
  const ax3 = pad.axes[3] ?? 0;
  const ax6 = pad.axes[6] ?? 0;
  const ax7 = pad.axes[7] ?? 0;

  // D-Input / Switch POV hat on axes[9]: -1.0=N, -0.71=NE, -0.43=E, -0.14=SE, 0.14=S, 0.43=SW, 0.71=W, 1.0=NW (>1.1 = neutral)
  let hatUp = false;
  let hatDown = false;
  let hatLeft = false;
  let hatRight = false;
  const hat = pad.axes[9];
  if (hat !== undefined && hat >= -1.05 && hat <= 1.05) {
    hatUp = hat < -0.6 || hat > 0.85;
    hatRight = hat > -0.85 && hat < -0.05;
    hatDown = hat > -0.25 && hat < 0.55;
    hatLeft = hat > 0.3 && hat <= 1.05;
  }

  // Bluetooth D-Input / HID mode reports mapping === "" with buttons shifted:
  // 0:A, 1:B, (2:gap), 3:X, 4:Y, (5:gap), 6:L1, 7:R1, 8:L2, 9:R2, 10:Select, 11:Start
  const isNonStandardHid = pad.mapping !== "standard";

  return {
    connected: true,
    up: ax1 < -0.4 || ax3 < -0.4 || ax7 < -0.4 || b(12) || hatUp,
    down: ax1 > 0.4 || ax3 > 0.4 || ax7 > 0.4 || b(13) || hatDown,
    left: ax0 < -0.4 || ax2 < -0.4 || ax6 < -0.4 || b(14) || hatLeft,
    right: ax0 > 0.4 || ax2 > 0.4 || ax6 > 0.4 || b(15) || hatRight,
    a: b(0),
    b: b(1),
    x: isNonStandardHid ? b(3) : b(2),
    y: isNonStandardHid ? b(4) : b(3),
    l1: isNonStandardHid ? b(6) : b(4),
    r1: isNonStandardHid ? b(7) : b(5),
    l2: isNonStandardHid ? b(8) : b(6),
    r2: isNonStandardHid ? b(9) : b(7),
    select: isNonStandardHid ? b(10) : b(8),
    start: isNonStandardHid ? b(11) : b(9),
  };
}
