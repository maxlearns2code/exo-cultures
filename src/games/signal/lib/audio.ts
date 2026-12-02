const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class SignalAudio {
  private ac: AudioContext | null = null;
  private master: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private lastTick = 0;

  init(): void {
    try {
      if (!this.ac) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ac = new AudioCtx();
        this.master = this.ac.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(this.ac.destination);

        this.noiseBuf = this.ac.createBuffer(1, this.ac.sampleRate * 2, this.ac.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

        this.droneFilter = this.ac.createBiquadFilter();
        this.droneFilter.type = "lowpass";
        this.droneFilter.frequency.value = 400;
        this.droneGain = this.ac.createGain();
        this.droneGain.gain.value = 0;
        this.droneFilter.connect(this.droneGain);
        this.droneGain.connect(this.master);

        for (const f of [41.2, 41.6, 61.7]) {
          const o = this.ac.createOscillator();
          o.type = f > 60 ? "sine" : "sawtooth";
          o.frequency.value = f;
          const gn = this.ac.createGain();
          gn.gain.value = f > 60 ? 0.12 : 0.07;
          o.connect(gn);
          gn.connect(this.droneFilter);
          o.start();
        }

        const wn = this.ac.createBufferSource();
        wn.buffer = this.noiseBuf;
        wn.loop = true;
        const bp = this.ac.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 420;
        bp.Q.value = 0.6;
        const wg = this.ac.createGain();
        wg.gain.value = 0.07;
        wn.connect(bp);
        bp.connect(wg);
        wg.connect(this.droneFilter);
        wn.start();
      }
      if (this.ac.state === "suspended") {
        void this.ac.resume();
      }
    } catch {
      this.ac = null;
    }
  }

  dispose(): void {
    if (this.ac) {
      void this.ac.close().catch(() => {});
      this.ac = null;
      this.master = null;
      this.droneGain = null;
      this.droneFilter = null;
      this.noiseBuf = null;
    }
  }

  private live(): boolean {
    return !!this.ac && this.ac.state === "running";
  }

  updateDrone(targetGain: number, targetFreq: number): void {
    if (!this.ac || !this.droneGain || !this.droneFilter || !this.live()) return;
    this.droneGain.gain.setTargetAtTime(targetGain, this.ac.currentTime, 0.5);
    this.droneFilter.frequency.setTargetAtTime(targetFreq, this.ac.currentTime, 0.6);
  }

  tone(
    f: number,
    dur: number,
    type: OscillatorType = "sine",
    vol = 0.2,
    when = 0,
    slide = 0
  ): void {
    if (!this.ac || !this.master || !this.live()) return;
    const t0 = this.ac.currentTime + when;
    const o = this.ac.createOscillator();
    const gn = this.ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (slide) {
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t0 + dur);
    }
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    gn.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(gn);
    gn.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  noise(
    dur: number,
    vol = 0.2,
    freq = 2000,
    q = 1,
    when = 0,
    sweepTo = 0
  ): void {
    if (!this.ac || !this.master || !this.noiseBuf || !this.live()) return;
    const t0 = this.ac.currentTime + when;
    const s = this.ac.createBufferSource();
    const f = this.ac.createBiquadFilter();
    const gn = this.ac.createGain();
    s.buffer = this.noiseBuf;
    f.type = "bandpass";
    f.frequency.setValueAtTime(freq, t0);
    f.Q.value = q;
    if (sweepTo) {
      f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    }
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.15, dur / 3));
    gn.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    s.connect(f);
    f.connect(gn);
    gn.connect(this.master);
    s.start(t0, Math.random());
    s.stop(t0 + dur + 0.05);
  }

  tick(time: number): void {
    if (time - this.lastTick > 0.05) {
      this.lastTick = time;
      this.noise(0.025, 0.04, 4200, 5);
    }
  }

  pulse(): void {
    this.tone(700, 0.7, "sine", 0.12, 0, 0.15);
    this.noise(0.5, 0.08, 1500, 1, 0, 300);
  }

  log(): void {
    this.noise(0.5, 0.14, 1800, 0.6);
    this.tone(520, 0.09, "sine", 0.06, 0.5);
    this.tone(780, 0.12, "sine", 0.05, 0.62);
  }

  growl(): void {
    this.tone(62, 1.1, "sawtooth", 0.16, 0, 0.55);
    this.noise(0.8, 0.14, 260, 2);
  }

  scream(): void {
    this.noise(1.4, 0.32, 900, 3, 0, 2600);
    this.tone(330, 1.3, "sawtooth", 0.1, 0, 0.5);
    this.tone(347, 1.3, "sawtooth", 0.1, 0, 0.48);
  }

  sting(): void {
    for (const f of [233, 247, 370, 392]) {
      this.tone(f, 1.6, "sawtooth", 0.07);
    }
    this.noise(0.9, 0.3, 3000, 0.8, 0, 400);
  }

  die(): void {
    this.noise(1.4, 0.3, 500, 0.5, 0, 120);
    this.tone(98, 1.4, "sawtooth", 0.18, 0, 0.3);
  }

  click(): void {
    this.tone(1200, 0.04, "square", 0.05);
    this.tone(420, 0.07, "square", 0.05, 0.03);
  }

  wrong(): void {
    this.tone(140, 0.35, "square", 0.09);
    this.tone(133, 0.35, "square", 0.09);
  }

  door(): void {
    this.noise(1.6, 0.25, 130, 1);
    this.tone(46, 1.6, "sawtooth", 0.1);
  }

  slam(): void {
    this.noise(0.5, 0.5, 180, 0.7);
    this.tone(40, 0.9, "square", 0.25, 0, 0.6);
  }

  heart(): void {
    this.tone(55, 0.14, "sine", 0.4);
    this.tone(50, 0.16, "sine", 0.32, 0.2);
  }

  save(): void {
    this.tone(392, 0.5, "sine", 0.07);
    this.tone(523, 0.7, "sine", 0.05, 0.15);
  }

  node(): void {
    this.tone(294, 0.9, "sine", 0.1);
    this.tone(440, 1.1, "sine", 0.08, 0.2);
  }

  portal(): void {
    [196, 247, 294, 392, 494].forEach((f, i) => {
      this.tone(f, 2.2, "sine", 0.06, i * 0.22);
    });
  }

  whisper(): void {
    for (let i = 0; i < 3; i++) {
      this.noise(rnd(0.5, 1), 0.05, rnd(900, 1600), 8, i * rnd(0.3, 0.6), rnd(2000, 3200));
    }
  }

  knock(): void {
    for (let i = 0; i < 3; i++) {
      this.tone(70, 0.18, "sine", 0.25, i * 0.32);
    }
  }

  hide(): void {
    this.noise(0.3, 0.06, 500, 1);
  }

  nope(): void {
    this.tone(180, 0.1, "sine", 0.05);
  }
}
