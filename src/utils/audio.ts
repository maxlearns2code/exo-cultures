// Web Audio API procedural sound engine for 8-bit / Arcade Exhibition
// Zero external audio asset dependencies - guaranteed offline resilience!

let audioCtx: AudioContext | null = null;
let isMutedState = false;
let buttonPressBuf: AudioBuffer | null = null;
let buttonPressLoading = false;
let buttonPressSource: AudioBufferSourceNode | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

export const ArcadeAudio = {
  isMuted(): boolean {
    return isMutedState;
  },

  toggleMute(): boolean {
    isMutedState = !isMutedState;
    return isMutedState;
  },

  playButtonPress() {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const play = (buf: AudioBuffer) => {
      if (buttonPressSource) {
        try {
          buttonPressSource.stop();
        } catch {
          // Ignore if already stopped
        }
        buttonPressSource = null;
      }
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buf;
      gain.gain.value = 0.45;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.onended = () => {
        if (buttonPressSource === src) buttonPressSource = null;
      };
      buttonPressSource = src;
      src.start();
    };

    if (buttonPressBuf) {
      play(buttonPressBuf);
      return;
    }

    if (!buttonPressLoading) {
      buttonPressLoading = true;
      void fetch(encodeURI("/assets/Audio/Audio_Sounds/Buttons Press.mp3"))
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
        .then((buf) => {
          if (buf) {
            buttonPressBuf = buf;
            play(buf);
          }
        })
        .catch(() => {});
    }
  },

  playSelect() {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "square";
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.06);

    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.16);
  },

  playCancel() {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(300, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  },

  playPhosphorFlash() {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    // Dual pulse capacitor discharge snap
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1800, ctx.currentTime + 0.05);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.18);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  },

  playAlienGlitch() {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    // Fast frequency-modulated carrier sweep
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(700, ctx.currentTime);
    osc.frequency.setValueAtTime(1350, ctx.currentTime + 0.04);
    osc.frequency.setValueAtTime(320, ctx.currentTime + 0.09);
    osc.frequency.setValueAtTime(950, ctx.currentTime + 0.14);
    osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.22);

    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  },

  playPowerup() {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    [330, 392, 523, 659, 784].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.04);
      gain.gain.setValueAtTime(0.09, ctx.currentTime + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2 + idx * 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.04);
      osc.stop(ctx.currentTime + 0.25 + idx * 0.04);
    });
  },

  playEnemyDefeat() {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(450, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  },

  playFootstep() {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(115 + Math.random() * 25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(48, ctx.currentTime + 0.055);
    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  },

  playFlowerChime(seed: number = 0) {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const notes = [392, 440, 523.25, 587.33];
    const freq = notes[seed % notes.length];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.38);
  },

  playLandingDescent() {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const duration = 2.0;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(72, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(48, ctx.currentTime + duration);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(14, ctx.currentTime);
    lfoGain.gain.setValueAtTime(10, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(240, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + duration * 0.8);

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.25);
    gain.gain.setValueAtTime(0.045, ctx.currentTime + duration - 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    lfo.start();
    osc.stop(ctx.currentTime + duration);
    lfo.stop(ctx.currentTime + duration);
  },

  playLandingTouchdown() {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    // Mechanical landing strut thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(110, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(34, ctx.currentTime + 0.26);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.28);

    // Hydraulic hatch chime
    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = "sine";
    chime.frequency.setValueAtTime(320, ctx.currentTime + 0.28);
    chime.frequency.exponentialRampToValueAtTime(520, ctx.currentTime + 0.52);
    cGain.gain.setValueAtTime(0.001, ctx.currentTime + 0.28);
    cGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.32);
    cGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.54);
    chime.connect(cGain);
    cGain.connect(ctx.destination);
    chime.start(ctx.currentTime + 0.28);
    chime.stop(ctx.currentTime + 0.54);
  },

  playSporeHazard() {
    if (isMutedState) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    [0, 0.16].forEach((delay) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(520, ctx.currentTime + delay);
      osc.frequency.exponentialRampToValueAtTime(340, ctx.currentTime + delay + 0.11);
      gain.gain.setValueAtTime(0.08, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.12);
    });
  },
};
