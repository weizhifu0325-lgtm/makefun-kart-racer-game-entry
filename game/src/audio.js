// Synthesized harbour sound: engine hum, drift squeal, item chimes,
// countdown beeps and a little marimba victory riff. No audio files.

export class KartAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 420;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  engine(speedRatio, drifting, racing) {
    if (!this.ctx || !this.engineOsc) return;
    const t = this.ctx.currentTime;
    const target = racing ? 55 + Math.abs(speedRatio) * 165 + (drifting ? 26 : 0) : 0;
    this.engineOsc.frequency.setTargetAtTime(Math.max(40, target), t, 0.06);
    this.engineGain.gain.setTargetAtTime(racing ? 0.035 + Math.abs(speedRatio) * 0.03 : 0, t, 0.09);
    this.engineFilter.frequency.setTargetAtTime(320 + Math.abs(speedRatio) * 900, t, 0.1);
  }

  tone(freq, dur = 0.15, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  noise(dur = 0.2, vol = 0.12, freq = 900) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = freq;
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  countdown(final) { this.tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.12); }
  coin() { this.tone(1318, 0.09, 'sine', 0.14); this.tone(1760, 0.16, 'sine', 0.12, null, 0.06); }
  itemBox() { [660, 880, 1100].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.15, null, i * 0.07)); }
  boost() { this.noise(0.45, 0.16, 1400); this.tone(220, 0.45, 'sawtooth', 0.07, 660); }
  shield() { this.tone(520, 0.3, 'sine', 0.14, 780); }
  spin() { this.tone(700, 0.5, 'square', 0.1, 140); this.noise(0.3, 0.1, 600); }
  bump() { this.noise(0.12, 0.14, 300); this.tone(120, 0.12, 'sine', 0.16, 70); }
  lap(finalLap) { [523, 659, 784].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.15, null, i * 0.09)); if (finalLap) this.tone(1046, 0.3, 'triangle', 0.16, null, 0.3); }
  fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.17, null, i * 0.14)); }
  rocket() {
    // A rising whistle with crackle on top, like a festival fuse.
    this.tone(620, 0.55, 'sine', 0.13, 1900);
    this.noise(0.5, 0.07, 2600);
    this.tone(1560, 0.2, 'triangle', 0.1, 2400, 0.42);
  }
  slipstream() {
    // Air rushing past the ears, then a happy little pop.
    this.noise(0.4, 0.13, 1100);
    this.tone(440, 0.35, 'sawtooth', 0.05, 880);
    this.tone(1174, 0.14, 'sine', 0.12, null, 0.3);
  }
  wrongWay() { this.tone(392, 0.16, 'square', 0.09); this.tone(392, 0.16, 'square', 0.09, null, 0.2); }
}
