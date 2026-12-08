const rnd = (a: number, b: number) => a + Math.random() * (b - a);

const AUDIO_PATHS = {
  insideScream:
    "/assets/Audio/Audio_Aliens/Inside_Alien_Scream/ES_Metal, Friction, Metal Object, Scrape On Metal, Harsh Shrill 02 - Epidemic Sound.mp3",
  insideAlien1: "/assets/Audio/Audio_Aliens/Inside_Alien_Sound/Version 1.mp3",
  insideAlien2: "/assets/Audio/Audio_Aliens/Inside_Alien_Sound/Version 2.mp3",
  outsideAlien:
    "/assets/Audio/Audio_Aliens/Outside_Alien_Sound/ES_Voices, Alien, Cartoony, High Pitched, Happy Expressions, Variations - Epidemic Sound.mp3",
  insideAmbiance: "/assets/Audio/Audio_Ambiance/Inside.mp3",
  outsideAmbiance: "/assets/Audio/Audio_Ambiance/Outside.mp3",
  recorderText: "/assets/Audio/Audio_Audio_Recorder/Audio_Recorder_Text.mp3",
  static: "/assets/Audio/Audio_Audio_Recorder/Static.mp3",
  door: "/assets/Audio/Audio_Entrance_2nd Stage/ES_Doors, Electric, Automatic, Metal, Open, Close, Creak - Epidemic Sound.mp3",
  longerSong: "/assets/Audio/Audio_Music/Longer Song.mp3",
  shorterSong: "/assets/Audio/Audio_Music/Shorter Song.mp3",
  scanner: "/assets/Audio/Audio_Sounds/Audio_Scanner.mp3",
  buttonPress: "/assets/Audio/Audio_Sounds/Buttons Press.mp3",
  footsteps:
    "/assets/Audio/Audio_Sounds/ES_Footsteps, Human, Sneakers, Rocks, Large, Walk, Distant - Epidemic Sound.mp3",
  spaceship:
    "/assets/Audio/Audio_SpaceShip/ES_Aircraft, Rocket, Huge, Take Off, Close - Epidemic Sound.mp3",
} as const;

type AudioKey = keyof typeof AUDIO_PATHS;

interface LoopState {
  gain: GainNode;
  source: AudioBufferSourceNode | null;
  target: number;
}

export class ExpeditionAudio {
  private ac: AudioContext | null = null;
  private master: GainNode | null = null;
  private buffers = new Map<AudioKey, AudioBuffer>();
  private loadingStarted = false;
  private disposed = false;
  private loops = new Map<AudioKey, LoopState>();
  private lastFootstep = 0;

  init(): void {
    try {
      this.disposed = false;
      if (!this.ac) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ac = new AudioCtx();
        this.master = this.ac.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(this.ac.destination);

        const loopKeys: AudioKey[] = [
          "outsideAmbiance",
          "insideAmbiance",
          "longerSong",
          "shorterSong",
        ];
        for (const key of loopKeys) {
          const gain = this.ac.createGain();
          gain.gain.value = 0;
          gain.connect(this.master);
          this.loops.set(key, { gain, source: null, target: 0 });
        }

        if (!this.loadingStarted) {
          this.loadingStarted = true;
          void this.preloadAll();
        }
      }
      if (this.ac.state === "suspended") {
        void this.ac.resume();
      }
    } catch {
      this.ac = null;
    }
  }

  private async preloadAll(): Promise<void> {
    const entries = Object.entries(AUDIO_PATHS) as Array<[AudioKey, string]>;
    await Promise.all(
      entries.map(async ([key, path]) => {
        try {
          const res = await fetch(encodeURI(path));
          if (!res.ok || this.disposed || !this.ac) return;
          const arr = await res.arrayBuffer();
          if (this.disposed || !this.ac) return;
          const buf = await this.ac.decodeAudioData(arr);
          if (this.disposed || !this.ac) return;
          this.buffers.set(key, buf);
          const loop = this.loops.get(key);
          if (loop && !loop.source) {
            this.startLoopSource(loop, buf);
          }
        } catch {
          // Ignore individual asset load failures
        }
      })
    );
  }

  private startLoopSource(loop: LoopState, buf: AudioBuffer): void {
    if (!this.ac || this.disposed) return;
    const src = this.ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(loop.gain);
    src.start(0);
    if (loop.target > 0) {
      loop.gain.gain.setTargetAtTime(loop.target, this.ac.currentTime, 0.35);
    }
    loop.source = src;
  }

  dispose(): void {
    this.disposed = true;
    for (const loop of this.loops.values()) {
      try {
        loop.source?.stop();
      } catch {
        // Ignore stop errors
      }
      loop.source = null;
    }
    this.loops.clear();
    this.buffers.clear();
    this.loadingStarted = false;
    if (this.ac) {
      void this.ac.close().catch(() => {});
      this.ac = null;
      this.master = null;
    }
  }

  private live(): boolean {
    return !!this.ac && this.ac.state === "running";
  }

  private playBuffer(
    key: AudioKey,
    vol = 0.5,
    opts?: { rate?: number; offset?: number; dur?: number }
  ): void {
    this.init();
    if (!this.ac || !this.master || !this.live()) return;
    const buf = this.buffers.get(key);
    if (!buf) return;
    const t0 = this.ac.currentTime;
    const src = this.ac.createBufferSource();
    const gn = this.ac.createGain();
    src.buffer = buf;
    if (opts?.rate) src.playbackRate.value = opts.rate;
    gn.gain.setValueAtTime(vol, t0);
    src.connect(gn);
    gn.connect(this.master);
    const offset = opts?.offset ?? 0;
    if (opts?.dur) {
      gn.gain.setValueAtTime(vol, t0 + Math.max(0.01, opts.dur - 0.08));
      gn.gain.exponentialRampToValueAtTime(0.001, t0 + opts.dur);
      src.start(t0, offset, opts.dur + 0.02);
    } else {
      src.start(t0, offset);
    }
  }

  setLoop(key: "outsideAmbiance" | "insideAmbiance" | "longerSong" | "shorterSong", target: number): void {
    const loop = this.loops.get(key);
    if (!loop) return;
    loop.target = target;
    if (!this.ac || !this.live()) return;
    loop.gain.gain.setTargetAtTime(target, this.ac.currentTime, 0.45);
  }

  playSpaceship(): void {
    this.playBuffer("spaceship", 0.4, { dur: 5.5 });
  }

  playDoor(): void {
    this.playBuffer("door", 0.55);
  }

  playFootstep(): void {
    const now = performance.now();
    if (now - this.lastFootstep < 260) return;
    this.lastFootstep = now;
    this.playBuffer("footsteps", 0.35, { offset: rnd(0, 1), dur: 0.28, rate: rnd(0.95, 1.08) });
  }

  playScanner(): void {
    this.playBuffer("scanner", 0.42, { dur: 0.45, rate: rnd(0.98, 1.05) });
  }

  playRecorder(): void {
    this.playBuffer("recorderText", 0.5);
  }

  playHazard(): void {
    const key: AudioKey = Math.random() < 0.5 ? "insideAlien1" : "insideAlien2";
    this.playBuffer(key, 0.45, { rate: rnd(0.92, 1.08) });
  }

  playScream(): void {
    this.playBuffer("insideScream", 0.55);
  }

  playOutsideAlien(): void {
    this.playBuffer("outsideAlien", 0.35, { dur: 3.0 });
  }

  playButton(): void {
    this.playBuffer("buttonPress", 0.45);
  }

  private lastHeartbeat = 0;

  playBloodHit(): void {
    if (!this.ac || !this.master || !this.live()) return;
    const t = this.ac.currentTime;
    // Low visceral thud
    const osc = this.ac.createOscillator();
    const g = this.ac.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.18);
    g.gain.setValueAtTime(0.42, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.21);

    // Wet splatter burst
    const len = Math.floor(this.ac.sampleRate * 0.14);
    const buf = this.ac.createBuffer(1, len, this.ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    const src = this.ac.createBufferSource();
    src.buffer = buf;
    const filter = this.ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 680;
    filter.Q.value = 1.4;
    const ng = this.ac.createGain();
    ng.gain.setValueAtTime(0.32, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(this.master);
    src.start(t);
  }

  playHeartbeat(urgency: number): void {
    if (!this.ac || !this.master || !this.live()) return;
    const now = performance.now();
    const intervalMs = Math.max(420, 1050 - urgency * 560);
    if (now - this.lastHeartbeat < intervalMs) return;
    this.lastHeartbeat = now;

    const vol = Math.min(0.45, 0.14 + urgency * 0.3);
    const beat = (delay: number, freq: number, gainVal: number) => {
      if (!this.ac || !this.master) return;
      const t = this.ac.currentTime + delay;
      const osc = this.ac.createOscillator();
      const g = this.ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.11);
      g.gain.setValueAtTime(gainVal, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.13);
    };
    beat(0, 62, vol);
    beat(0.14, 52, vol * 0.72);
  }
}
