
export class AudioController {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /**
   * @returns {AudioContext|null}
   */
  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * @returns {boolean} 
   */
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'square', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playClick() {
    this.playTone(440, 0.04, 'square', 0.05);
  }

  playPaper() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * 0.08);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.value = 0.09;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  playStamp() {
    this.playTone(130, 0.09, 'triangle', 0.18, 0);
    this.playTone(75, 0.14, 'sine', 0.22, 0.02);
  }

  playSpeaker() {
    this.playTone(320, 0.09, 'sawtooth', 0.07, 0);
    this.playTone(460, 0.14, 'sawtooth', 0.07, 0.1);
  }

  playSpeechBlip(isFemale = false) {
    const base = isFemale ? 310 : 170;
    const pitch = base + Math.random() * 65;
    this.playTone(pitch, 0.045, 'square', 0.035);
  }

  playMatch() {
    this.playTone(520, 0.08, 'square', 0.07, 0);
    this.playTone(780, 0.12, 'square', 0.07, 0.08);
  }

  playNoMatch() {
    this.playTone(150, 0.12, 'sawtooth', 0.06, 0);
  }

  playCitation() {
    for (let i = 0; i < 6; i += 1) {
      this.playTone(900 + (i % 2) * 180, 0.035, 'square', 0.05, i * 0.055);
    }
  }

  playScanner() {
    this.playTone(220, 0.18, 'sine', 0.07, 0);
    this.playTone(440, 0.18, 'sine', 0.07, 0.14);
    this.playTone(660, 0.2, 'sine', 0.06, 0.28);
  }

  playSiren() {
    this.playTone(440, 0.28, 'sawtooth', 0.09, 0);
    this.playTone(330, 0.36, 'sawtooth', 0.09, 0.28);
  }
}