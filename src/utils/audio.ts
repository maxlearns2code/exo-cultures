// Web Audio API menu button sound engine

let audioCtx: AudioContext | null = null;
let buttonPressBuf: AudioBuffer | null = null;
let buttonPressLoading = false;
let buttonPressSource: AudioBufferSourceNode | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

export const ArcadeAudio = {
  stopButtonPress() {
    if (buttonPressSource) {
      try {
        buttonPressSource.stop();
      } catch {
        // Ignore if already stopped
      }
      buttonPressSource = null;
    }
  },
  playButtonPress() {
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
};
