// Procedural sound: every noise Embervale makes is synthesized with
// WebAudio — footsteps, chimes, the roadster's putter, gulls and wind.
// Nothing starts until the first key or click, as browsers require.

export class ValleyAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.engine = null;
    this.windGain = null;
  }

  unlock() {
    if (this.ctx || !this.enabled) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.startWind();
    } catch { this.ctx = null; }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.master) this.master.gain.value = this.enabled ? 0.5 : 0;
    return this.enabled;
  }

  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol, filterFreq, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  startWind() {
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
      data[i] = last * 3;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.05;
    src.connect(filter).connect(this.windGain).connect(this.master);
    src.start();
  }

  setWeather(rain) {
    if (this.windGain) this.windGain.gain.value = rain ? 0.14 : 0.05;
  }

  footstep() { this.noise(0.07, 0.05, 700); }
  coin() { this.tone(1180, 0.12, 'triangle', 0.14); this.tone(1560, 0.18, 'triangle', 0.12, null, 0.06); }
  shard() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.35, 'sine', 0.13, null, i * 0.07)); }
  talk() { this.tone(520, 0.09, 'triangle', 0.1, 640); }
  taskDone() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.15, null, i * 0.1)); }
  flag() { this.tone(880, 0.16, 'square', 0.06); this.tone(1174, 0.24, 'square', 0.06, null, 0.1); }
  beacon() { this.tone(392, 0.9, 'sine', 0.16); this.tone(587, 0.9, 'sine', 0.12, null, 0.12); this.noise(0.7, 0.05, 2400); }
  horn() { this.tone(370, 0.28, 'sawtooth', 0.07); this.tone(466, 0.28, 'sawtooth', 0.07); }
  splash() { this.noise(0.25, 0.09, 1200); }
  gull() { this.tone(1450, 0.22, 'sine', 0.05, 980); this.tone(1380, 0.18, 'sine', 0.04, 920, 0.16); }

  setEngine(on, speedRatio) {
    if (!this.ctx) return;
    if (on && !this.engine) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.035;
      osc.connect(filter).connect(gain).connect(this.master);
      osc.start();
      this.engine = { osc, gain, filter };
    }
    if (this.engine) {
      this.engine.osc.frequency.value = 55 + speedRatio * 95;
      this.engine.filter.frequency.value = 280 + speedRatio * 620;
      this.engine.gain.gain.value = on ? 0.03 + speedRatio * 0.035 : 0;
      if (!on) {
        const engine = this.engine;
        this.engine = null;
        setTimeout(() => { try { engine.osc.stop(); } catch { /* already stopped */ } }, 250);
      }
    }
  }
}
