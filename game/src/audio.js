// Teluk Biru Grand Prix — sound, synthesised with WebAudio.
// No audio files: every sound is an oscillator or filtered noise made here,
// so the game loads nothing over the network.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.skidSource = null;
    this.skidGain = null;
    this.skidFilter = null;
  }

  // Browsers only allow audio after a user gesture; call from one.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.buildEngine();
      this.buildSkid();
    } catch {
      this.ctx = null;
    }
  }

  buildEngine() {
    const ctx = this.ctx;
    this.engineOsc1 = ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2 = ctx.createOscillator();
    this.engineOsc2.type = 'square';
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 900;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(ctx.destination);
    this.engineOsc1.start();
    this.engineOsc2.start();
  }

  buildSkid() {
    const ctx = this.ctx;
    const len = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.skidSource = ctx.createBufferSource();
    this.skidSource.buffer = buffer;
    this.skidSource.loop = true;
    this.skidFilter = ctx.createBiquadFilter();
    this.skidFilter.type = 'bandpass';
    this.skidFilter.frequency.value = 800;
    this.skidFilter.Q.value = 1.2;
    this.skidGain = ctx.createGain();
    this.skidGain.gain.value = 0;
    this.skidSource.connect(this.skidFilter);
    this.skidFilter.connect(this.skidGain);
    this.skidGain.connect(ctx.destination);
    this.skidSource.start();
  }

  // Continuous engine hum: pitch follows speed, louder with nitro.
  setEngine(speedRatio, nitroOn) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const base = 55 + speedRatio * 165 + (nitroOn ? 45 : 0);
    this.engineOsc1.frequency.setTargetAtTime(base, t, 0.06);
    this.engineOsc2.frequency.setTargetAtTime(base * 0.5 + 3, t, 0.06);
    this.engineFilter.frequency.setTargetAtTime(500 + speedRatio * 1800, t, 0.08);
    this.engineGain.gain.setTargetAtTime(0.05 + speedRatio * 0.05 + (nitroOn ? 0.02 : 0), t, 0.08);
  }

  // Tyre scrub while drifting or sliding on grass.
  setSkid(amount) {
    if (!this.ctx || this.muted) return;
    this.skidGain.gain.setTargetAtTime(Math.min(0.12, amount * 0.12), this.ctx.currentTime, 0.05);
  }

  beep(freq, seconds, type = 'sine', volume = 0.16) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  countdownTick(final) {
    this.beep(final ? 880 : 440, final ? 0.45 : 0.18, 'square', 0.14);
  }

  lapChime() {
    this.beep(660, 0.12, 'sine', 0.18);
    setTimeout(() => this.beep(990, 0.22, 'sine', 0.18), 110);
  }

  overtakeBlip() {
    this.beep(520, 0.09, 'triangle', 0.12);
    setTimeout(() => this.beep(780, 0.12, 'triangle', 0.12), 80);
  }

  fanfare() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((freq, i) => {
      setTimeout(() => this.beep(freq, 0.28, 'triangle', 0.18), i * 140);
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.engineGain) this.engineGain.gain.value = 0;
    if (this.skidGain) this.skidGain.gain.value = 0;
    return this.muted;
  }
}
