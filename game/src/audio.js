// EMBER CLASH — synthesised sound effects.
// Every sound is built from oscillators and noise buffers at run time;
// the game ships no audio files. AudioContext is created lazily on the
// first user gesture so browsers never block it.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        const resumed = this.ctx.resume();
        if (resumed && resumed.catch) resumed.catch(() => {});
      }
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    this.ctx = new AudioContextClass();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // Short oscillator blip with a pitch slide.
  tone(freqFrom, freqTo, duration, type = 'square', volume = 0.5) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Filtered noise burst — the thud of a hit or a landing.
  noise(duration, filterFreq, volume = 0.5) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  swing() {
    this.noise(0.12, 2400, 0.25);
  }

  lightHit() {
    this.noise(0.09, 1800, 0.55);
    this.tone(220, 90, 0.09, 'square', 0.35);
  }

  heavyHit() {
    this.noise(0.16, 1200, 0.8);
    this.tone(160, 55, 0.18, 'sawtooth', 0.5);
  }

  block() {
    this.tone(880, 660, 0.07, 'triangle', 0.35);
    this.noise(0.06, 3200, 0.25);
  }

  jump() {
    this.tone(280, 520, 0.12, 'sine', 0.25);
  }

  projectile() {
    this.tone(700, 180, 0.22, 'sawtooth', 0.3);
    this.noise(0.18, 3000, 0.2);
  }

  roundStart() {
    this.tone(440, 440, 0.1, 'square', 0.4);
    setTimeout(() => this.tone(660, 660, 0.16, 'square', 0.4), 110);
  }

  ko() {
    this.noise(0.7, 500, 0.9);
    this.tone(120, 28, 0.7, 'sawtooth', 0.7);
    this.tone(60, 24, 0.9, 'sine', 0.8);
  }

  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this.tone(freq, freq, 0.22, 'triangle', 0.4), i * 130);
    });
  }
}
