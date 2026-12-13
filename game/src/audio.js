// Dawnline Angler — procedural WebAudio sound: every noise is synthesized, no audio files.
// Cast whoosh, plop, nibbles, reel clicks, tension creaks, splashes, catch jingles and soft ambience.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambienceOn = false;
    this.reelTimer = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, gain = 0.2, filterFreq = 1200, type = 'lowpass', delay = 0, slideTo = null) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, t);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
  }

  click() { this.tone(660, 0.05, 'square', 0.06); }
  castWhoosh() { this.noise(0.45, 0.16, 500, 'bandpass', 0, 2400); }
  plop() { this.tone(320, 0.16, 'sine', 0.22, 90); this.noise(0.12, 0.1, 900); }
  nibble() { this.tone(880, 0.05, 'sine', 0.07, 620); }
  bite() { this.noise(0.25, 0.24, 1600); this.tone(520, 0.12, 'triangle', 0.16, 780); }
  hookSet() { this.tone(200, 0.1, 'square', 0.12, 420); }
  splash(big = false) { this.noise(big ? 0.5 : 0.28, big ? 0.3 : 0.18, 1400, 'lowpass', 0, 300); }
  leap() { this.noise(0.3, 0.2, 2000, 'bandpass', 0, 500); this.tone(400, 0.2, 'sine', 0.1, 900); }
  snap() { this.noise(0.15, 0.3, 3000, 'highpass'); this.tone(700, 0.35, 'sawtooth', 0.14, 110); }
  escape() { this.tone(500, 0.3, 'sine', 0.12, 180); }
  creak(tension01) { this.tone(90 + tension01 * 160, 0.12, 'sawtooth', 0.03 + tension01 * 0.05, 70 + tension01 * 120); }
  reelClick() { this.noise(0.03, 0.07, 2600, 'highpass'); }
  coin() { this.tone(990, 0.08, 'square', 0.08); this.tone(1320, 0.14, 'square', 0.08, null, 0.07); }
  buy() { this.coin(); this.tone(660, 0.1, 'triangle', 0.1, null, 0.12); }
  deny() { this.tone(180, 0.16, 'square', 0.09, 130); }
  medal() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.13, null, i * 0.09)); }
  catchJingle(rarity = 0) {
    const base = [523, 659, 784, 1046, 1318];
    const notes = base.slice(0, 3 + Math.min(2, rarity));
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, null, i * 0.1));
    if (rarity >= 3) this.tone(1568, 0.4, 'sine', 0.14, null, notes.length * 0.1);
    this.splash(true);
  }
  dayEnd() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.12, null, i * 0.14)); }

  startAmbience() {
    if (!this.ensure() || this.ambienceOn) return;
    this.ambienceOn = true;
    // Gentle water: looped filtered noise with a slow swell.
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.96 + white * 0.04;
      data[i] = last * 3;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;
    const g = this.ctx.createGain();
    g.gain.value = 0.05;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    lfo.start();
    // Occasional birdsong.
    const chirp = () => {
      if (!this.ctx) return;
      const f = 2200 + Math.random() * 900;
      this.tone(f, 0.09, 'sine', 0.025, f * 1.25);
      this.tone(f * 1.1, 0.07, 'sine', 0.02, f * 0.9, 0.13);
      setTimeout(chirp, 5000 + Math.random() * 9000);
    };
    setTimeout(chirp, 2500);
  }
}
