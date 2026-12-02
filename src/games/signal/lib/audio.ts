import { ArcadeAudio } from "@/utils/audio";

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
  footsteps:
    "/assets/Audio/Audio_Sounds/ES_Footsteps, Human, Sneakers, Rocks, Large, Walk, Distant - Epidemic Sound.mp3",
  spaceship:
    "/assets/Audio/Audio_SpaceShip/ES_Aircraft, Rocket, Huge, Take Off, Close - Epidemic Sound.mp3",
} as const;

type AudioKey = keyof typeof AUDIO_PATHS;

interface LoopState {
  gain: GainNode;
  source: AudioBufferSourceNode | null;
}

export interface SignalMixState {
  outsideAmbiance: number;
  insideAmbiance: number;
  longerSong: number;
  shorterSong: number;
  staticLoop: number;
  scanner: number;
  footsteps: number;
}

export class SignalAudio {
  private ac: AudioContext | null = null;
  private master: GainNode | null = null;
  private buffers = new Map<AudioKey, AudioBuffer>();
  private loadingStarted = false;
  private disposed = false;
  private loops = new Map<AudioKey, LoopState>();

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
          "static",
          "scanner",
          "footsteps",
        ];
        for (const key of loopKeys) {
          const gain = this.ac.createGain();
          gain.gain.value = 0;
          gain.connect(this.master);
          this.loops.set(key, { gain, source: null });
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
    if (!this.ac || !this.master || !this.live()) return;
    if (ArcadeAudio.isMuted()) return;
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

  private setLoopGain(key: AudioKey, target: number, tau: number): void {
    if (!this.ac || !this.live()) return;
    const loop = this.loops.get(key);
    if (!loop) return;
    loop.gain.gain.setTargetAtTime(target, this.ac.currentTime, tau);
  }

  updateMix(mix: SignalMixState): void {
    if (!this.ac || !this.master || !this.live()) return;
    this.master.gain.setTargetAtTime(ArcadeAudio.isMuted() ? 0 : 0.55, this.ac.currentTime, 0.05);
    this.setLoopGain("outsideAmbiance", mix.outsideAmbiance, 0.45);
    this.setLoopGain("insideAmbiance", mix.insideAmbiance, 0.45);
    this.setLoopGain("longerSong", mix.longerSong, 0.8);
    this.setLoopGain("shorterSong", mix.shorterSong, 0.8);
    this.setLoopGain("static", mix.staticLoop, 0.25);
    this.setLoopGain("scanner", mix.scanner, 0.05);
    this.setLoopGain("footsteps", mix.footsteps, 0.06);
  }

  pulse(): void {
    this.playBuffer("scanner", 0.45, { rate: 1.15, dur: 0.7 });
  }

  log(): void {
    this.playBuffer("recorderText", 0.5);
  }

  growl(): void {
    const key: AudioKey = Math.random() < 0.5 ? "insideAlien1" : "insideAlien2";
    this.playBuffer(key, 0.45, { rate: rnd(0.92, 1.08) });
  }

  scream(): void {
    this.playBuffer("insideScream", 0.55);
  }

  sting(): void {
    this.playBuffer("insideScream", 0.48, { rate: 1.15, dur: 1.6 });
  }

  outsideAlien(): void {
    this.playBuffer("outsideAlien", 0.35, { dur: 3.5 });
  }

  spaceship(): void {
    this.playBuffer("spaceship", 0.38, { dur: 6.0 });
  }

  staticBurst(vol = 0.25, dur = 0.5): void {
    this.playBuffer("static", vol, { dur });
  }

  die(): void {
    this.playBuffer("static", 0.35, { dur: 0.9 });
  }

  door(): void {
    this.playBuffer("door", 0.55);
  }

  slam(): void {
    this.playBuffer("door", 0.65, { rate: 1.25, dur: 1.4 });
  }
}
