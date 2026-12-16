/**
 * Âm thanh thủ tục bằng Web Audio API — không dùng file nhạc bên ngoài (không vấn đề bản quyền).
 * Nhạc: bộ tuần tự đơn giản (pad + gảy dây + bass + trống) theo từng chủ đề.
 * SFX: tổng hợp từ nhiễu/sóng cơ bản.
 * iOS Safari yêu cầu AudioContext được mở trong một thao tác người dùng → gọi unlock() ở pointerdown đầu tiên.
 */
export type MusicTheme = 'title' | 'city' | 'plains' | 'forest' | 'valley' | 'battle' | 'boss' | 'victory' | 'none';

type Theme = { bpm: number; root: number; scale: number[]; chords: number[][]; pad: number; pluck: number; bass: number; drums: 0 | 1 | 2; pluckPattern: number[] };

// Bậc (semitone) so với nốt gốc; root là số MIDI.
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const THEMES: Record<Exclude<MusicTheme, 'none'>, Theme> = {
  title: { bpm: 70, root: 50, scale: DORIAN, chords: [[0, 2, 4], [5, 0, 2], [3, 5, 0], [4, 6, 1]], pad: 0.5, pluck: 0.32, bass: 0.25, drums: 0, pluckPattern: [0, 2, 4, 7, 4, 2, 0, -1] },
  city: { bpm: 92, root: 55, scale: MAJOR, chords: [[0, 2, 4], [3, 5, 0], [4, 6, 1], [0, 2, 4], [5, 0, 2], [3, 5, 0], [1, 3, 5], [4, 6, 1]], pad: 0.32, pluck: 0.42, bass: 0.3, drums: 0, pluckPattern: [0, 4, 2, 4, 7, 4, 2, 4] },
  plains: { bpm: 104, root: 52, scale: DORIAN, chords: [[0, 2, 4], [6, 1, 3], [5, 0, 2], [6, 1, 3]], pad: 0.3, pluck: 0.4, bass: 0.35, drums: 1, pluckPattern: [0, 2, 4, 2, 5, 4, 2, 1] },
  forest: { bpm: 84, root: 57, scale: [0, 2, 4, 6, 7, 9, 11], chords: [[0, 2, 4], [1, 3, 5], [5, 0, 2], [4, 6, 1]], pad: 0.42, pluck: 0.36, bass: 0.22, drums: 0, pluckPattern: [0, 4, 7, 4, 9, 7, 4, 2] },
  valley: { bpm: 76, root: 59, scale: [0, 2, 4, 5, 7, 9, 10], chords: [[0, 2, 4], [6, 1, 3], [3, 5, 0], [4, 6, 1]], pad: 0.46, pluck: 0.3, bass: 0.2, drums: 0, pluckPattern: [0, 4, 2, 7, 4, 9, 7, 4] },
  battle: { bpm: 138, root: 50, scale: MINOR, chords: [[0, 2, 4], [5, 0, 2], [6, 1, 3], [4, 6, 1]], pad: 0.22, pluck: 0.36, bass: 0.45, drums: 2, pluckPattern: [0, 0, 4, 0, 7, 0, 4, 2] },
  boss: { bpm: 150, root: 45, scale: [0, 1, 3, 5, 7, 8, 10], chords: [[0, 2, 4], [1, 3, 5], [5, 0, 2], [4, 6, 1]], pad: 0.3, pluck: 0.36, bass: 0.55, drums: 2, pluckPattern: [0, 1, 0, 4, 0, 1, 7, 4] },
  victory: { bpm: 120, root: 60, scale: MAJOR, chords: [[0, 2, 4], [3, 5, 0], [4, 6, 1], [0, 2, 4]], pad: 0.35, pluck: 0.45, bass: 0.3, drums: 1, pluckPattern: [0, 2, 4, 7, 4, 7, 9, 7] },
};

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class AudioManager {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private noiseBuf!: AudioBuffer;
  private reverb!: ConvolverNode;
  private musicVol = 0.5;
  private sfxVol = 0.7;
  private theme: MusicTheme = 'none';
  private wanted: MusicTheme = 'none';
  private step = 0;
  private nextT = 0;
  private timer = 0;
  private lastSfx = new Map<string, number>();

  /** Gọi trong một sự kiện người dùng (bắt buộc trên Safari iOS). */
  unlock() {
    if (!this.ctx) {
      const AC: typeof AudioContext | undefined = (window as any).AudioContext ?? (window as any).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const c = this.ctx;
      this.master = c.createGain();
      this.master.connect(c.destination);
      this.musicBus = c.createGain();
      this.sfxBus = c.createGain();
      this.reverb = c.createConvolver();
      this.reverb.buffer = this.impulse(2.2);
      const wet = c.createGain();
      wet.gain.value = 0.28;
      this.musicBus.connect(this.master);
      this.musicBus.connect(this.reverb);
      this.sfxBus.connect(this.master);
      this.reverb.connect(wet).connect(this.master);
      this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.applyVolumes();
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) void this.ctx.suspend();
        else void this.ctx.resume();
      });
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.wanted !== this.theme) this.music(this.wanted);
  }

  get ready() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  setVolumes(music: number, sfx: number) {
    this.musicVol = music;
    this.sfxVol = sfx;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(this.musicVol * 0.55, t, 0.1);
    this.sfxBus.gain.setTargetAtTime(this.sfxVol * 0.8, t, 0.05);
    this.master.gain.value = 0.9;
  }

  private impulse(sec: number) {
    const c = this.ctx!;
    const len = Math.floor(c.sampleRate * sec);
    const b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return b;
  }

  // ------------------------------------------------------------------ Nhạc
  music(theme: MusicTheme) {
    this.wanted = theme;
    if (!this.ctx) return;
    if (theme === this.theme) return;
    this.theme = theme;
    clearInterval(this.timer);
    if (theme === 'none') return;
    this.step = 0;
    this.nextT = this.ctx.currentTime + 0.15;
    const tick = () => {
      if (!this.ctx || this.theme === 'none') return;
      const th = THEMES[this.theme as Exclude<MusicTheme, 'none'>];
      const stepDur = 60 / th.bpm / 2; // nốt móc đơn
      while (this.nextT < this.ctx.currentTime + 0.25) {
        this.scheduleStep(th, this.step, this.nextT, stepDur);
        this.nextT += stepDur;
        this.step++;
      }
    };
    tick();
    this.timer = window.setInterval(tick, 90);
  }

  private note(th: Theme, degree: number, octave = 0) {
    const n = th.scale.length;
    const o = Math.floor(degree / n);
    const d = ((degree % n) + n) % n;
    return th.root + th.scale[d] + 12 * (o + octave);
  }

  private scheduleStep(th: Theme, step: number, t: number, dur: number) {
    const bar = Math.floor(step / 8);
    const chord = th.chords[bar % th.chords.length];
    const s8 = step % 8;
    if (s8 === 0) {
      for (const deg of chord) this.pad(mtof(this.note(th, deg, 0)), t, dur * 8, th.pad * 0.06);
      this.bass(mtof(this.note(th, chord[0], -1)), t, dur * 3, th.bass * 0.22);
    }
    if (s8 === 4 && th.drums) this.bass(mtof(this.note(th, chord[0], -1)), t, dur * 2, th.bass * 0.16);
    const pp = th.pluckPattern[s8];
    if (pp >= 0 && (th.drums === 2 || s8 % 2 === 0 || th.bpm < 100)) {
      const deg = chord[0] + pp;
      this.pluck(mtof(this.note(th, deg, 1)), t, dur * 1.8, th.pluck * 0.09 * (s8 === 0 ? 1.2 : 1));
    }
    if (th.drums >= 1) {
      if (s8 === 0 || (th.drums === 2 && s8 === 3) || s8 === 4 && th.drums === 2) this.kick(t, th.drums === 2 ? 0.5 : 0.3);
      if (s8 === 4 || (th.drums === 2 && s8 === 6 && bar % 2)) this.snare(t, th.drums === 2 ? 0.22 : 0.12);
      if (th.drums === 2 || s8 % 2 === 1) this.hat(t, 0.05);
    }
  }

  private env(g: GainNode, t: number, a: number, peak: number, dur: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  private pad(f: number, t: number, dur: number, v: number) {
    const c = this.ctx!;
    const g = c.createGain();
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    for (const det of [-7, 7]) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = det;
      o.connect(lp);
      o.start(t);
      o.stop(t + dur + 0.1);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    lp.connect(g).connect(this.musicBus);
  }

  private pluck(f: number, t: number, dur: number, v: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const o2 = c.createOscillator();
    o.type = 'triangle';
    o2.type = 'sine';
    o.frequency.value = f;
    o2.frequency.value = f * 2;
    const g = c.createGain();
    const g2 = c.createGain();
    g2.gain.value = 0.3;
    this.env(g, t, 0.005, v, dur);
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(this.musicBus);
    o.start(t); o2.start(t);
    o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  private bass(f: number, t: number, dur: number, v: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = c.createGain();
    this.env(g, t, 0.01, v, dur);
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(t: number, dur: number, v: number, type: BiquadFilterType, freq: number, bus: GainNode, q = 1) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    this.env(g, t, 0.003, v, dur);
    s.connect(f).connect(g).connect(bus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
    return f;
  }

  private kick(t: number, v: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    const g = c.createGain();
    this.env(g, t, 0.004, v, 0.25);
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + 0.3);
  }
  private snare(t: number, v: number) { this.noise(t, 0.16, v, 'bandpass', 1800, this.musicBus, 0.8); }
  private hat(t: number, v: number) { this.noise(t, 0.04, v, 'highpass', 7000, this.musicBus); }

  // ------------------------------------------------------------------ SFX
  private tone(type: OscillatorType, f0: number, f1: number, t: number, dur: number, v: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain();
    this.env(g, t, 0.005, v, dur);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  sfx(name: string) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx;
    const t = c.currentTime + 0.01;
    // Giới hạn tần suất cùng một âm (tránh chồng âm khi x4 tốc độ)
    const last = this.lastSfx.get(name) ?? 0;
    if (t - last < 0.045) return;
    this.lastSfx.set(name, t);
    switch (name) {
      case 'click': this.tone('triangle', 900, 1200, t, 0.05, 0.18); break;
      case 'open': this.tone('sine', 520, 780, t, 0.12, 0.16); this.noise(t, 0.12, 0.05, 'highpass', 3000, this.sfxBus); break;
      case 'close': this.tone('sine', 700, 420, t, 0.1, 0.14); break;
      case 'error': this.tone('square', 220, 160, t, 0.18, 0.08); break;
      case 'coin': this.tone('square', 1320, 1320, t, 0.06, 0.06); this.tone('square', 1760, 1760, t + 0.06, 0.12, 0.06); break;
      case 'step': this.noise(t, 0.05, 0.05, 'lowpass', 600, this.sfxBus); break;
      case 'swing': { const f = this.noise(t, 0.18, 0.28, 'bandpass', 900, this.sfxBus, 1.5); f.frequency.exponentialRampToValueAtTime(3200, t + 0.15); break; }
      case 'shoot': this.noise(t, 0.12, 0.2, 'highpass', 2500, this.sfxBus); this.tone('triangle', 900, 300, t, 0.12, 0.1); break;
      case 'cast': this.tone('sine', 300, 1200, t, 0.35, 0.16); this.tone('sine', 450, 1800, t + 0.05, 0.3, 0.08); break;
      case 'hit': this.noise(t, 0.12, 0.35, 'lowpass', 1400, this.sfxBus); this.tone('sine', 160, 60, t, 0.12, 0.3); break;
      case 'crit': this.noise(t, 0.2, 0.45, 'lowpass', 2200, this.sfxBus); this.tone('square', 1400, 900, t, 0.15, 0.08); break;
      case 'heal': [0, 4, 7, 12].forEach((s, i) => this.tone('sine', mtof(72 + s), mtof(72 + s), t + i * 0.06, 0.25, 0.1)); break;
      case 'shield': this.tone('triangle', 400, 800, t, 0.3, 0.12); break;
      case 'fire': this.noise(t, 0.45, 0.35, 'lowpass', 900, this.sfxBus); this.tone('sawtooth', 120, 60, t, 0.35, 0.08); break;
      case 'ice': this.tone('sine', 2400, 1200, t, 0.3, 0.1); this.noise(t, 0.3, 0.18, 'highpass', 5000, this.sfxBus); break;
      case 'thunder': this.noise(t, 0.7, 0.5, 'lowpass', 500, this.sfxBus); this.noise(t, 0.12, 0.3, 'highpass', 3000, this.sfxBus); break;
      case 'death': this.tone('sawtooth', 300, 80, t, 0.5, 0.1); break;
      case 'roar': this.noise(t, 0.9, 0.4, 'bandpass', 300, this.sfxBus, 0.7); this.tone('sawtooth', 110, 70, t, 0.9, 0.14); break;
      case 'ult': this.tone('sawtooth', 80, 40, t, 0.6, 0.25); { const f = this.noise(t, 0.8, 0.3, 'bandpass', 400, this.sfxBus, 1); f.frequency.exponentialRampToValueAtTime(4000, t + 0.7); } break;
      case 'levelup': [0, 4, 7, 12, 16].forEach((s, i) => this.tone('triangle', mtof(67 + s), mtof(67 + s), t + i * 0.08, 0.35, 0.14)); break;
      case 'victory': [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => this.tone('square', mtof(64 + s), mtof(64 + s), t + i * 0.12, 0.28, 0.06)); break;
      case 'defeat': [7, 3, 0, -5].forEach((s, i) => this.tone('triangle', mtof(60 + s), mtof(60 + s), t + i * 0.22, 0.4, 0.12)); break;
      case 'summon': [0, 7, 12, 19, 24].forEach((s, i) => this.tone('sine', mtof(60 + s), mtof(60 + s), t + i * 0.09, 0.5, 0.1)); this.noise(t, 1, 0.08, 'highpass', 6000, this.sfxBus); break;
      case 'quest': [0, 7, 12].forEach((s, i) => this.tone('triangle', mtof(69 + s), mtof(69 + s), t + i * 0.1, 0.3, 0.12)); break;
      case 'teleport': { this.tone('sine', 200, 1600, t, 0.7, 0.14); this.noise(t, 0.7, 0.1, 'highpass', 4000, this.sfxBus); break; }
      case 'anvil': this.tone('square', 1800, 1700, t, 0.25, 0.08); this.tone('sine', 2600, 2500, t, 0.4, 0.06); this.noise(t, 0.08, 0.25, 'highpass', 2000, this.sfxBus); break;
      case 'fail': this.tone('sawtooth', 300, 120, t, 0.35, 0.08); break;
      default: this.tone('sine', 600, 600, t, 0.05, 0.08);
    }
  }
}

export const audio = new AudioManager();
