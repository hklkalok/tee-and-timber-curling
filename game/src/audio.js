// Every sound is synthesised here: granite rumble, brush swish, the clack
// of stone on stone, and a small clubhouse chime when an end is scored.
export class ClubAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rumbleGain = null;
    this.swishGain = null;
  }

  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    if (typeof window === 'undefined') return;   // headless rules tests stay silent
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    this.rumbleGain = this.noiseLoop(220, 'lowpass', 0);
    this.swishGain = this.noiseLoop(2600, 'bandpass', 0);
  }

  noiseLoop(freq, type, level) {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;      // brownish, like a stone rolling
      data[i] = type === 'lowpass' ? last * 3.2 : white * 0.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = level;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    return gain;
  }

  setLevels(rumble, swish) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.rumbleGain.gain.setTargetAtTime(this.muted ? 0 : rumble, t, 0.08);
    this.swishGain.gain.setTargetAtTime(this.muted ? 0 : swish, t, 0.05);
  }

  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  clack(strength) {
    const v = Math.min(0.5, 0.08 + strength / 500);
    this.tone(1900 + Math.random() * 500, 0.07, 'triangle', v, 900);
    this.tone(420, 0.1, 'sine', v * 0.7, 210);
  }

  release() { this.tone(330, 0.14, 'sine', 0.1, 520); }
  click() { this.tone(740, 0.05, 'triangle', 0.08); }
  chime(good) {
    const notes = good ? [523, 659, 784] : [392, 330, 262];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.34, 'sine', 0.14), i * 130));
  }
  fanfare() {
    [523, 659, 784, 1046].forEach((n, i) =>
      setTimeout(() => this.tone(n, 0.5, 'triangle', 0.16), i * 170));
  }
}
