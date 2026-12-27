import { SPECTRA } from '../config.js';

export class AudioManager {
  constructor({ soundEnabled = true, volume = 0.75 } = {}) {
    this.ctx = null;
    this.soundEnabled = Boolean(soundEnabled);
    this.volume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.75;
    this.lastScanTick = 0;
    this.lastBalanceTick = 0;
    this.lastFailTone = 0;
    this.lastBlockTone = 0;
  }

  ensureContext() {
    if (!this.soundEnabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
  }

  setSettings({ soundEnabled, volume }) {
    if (typeof soundEnabled === 'boolean') this.soundEnabled = soundEnabled;
    if (Number.isFinite(volume)) this.volume = Math.max(0, Math.min(1, volume));
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.14, gain = 0.18, delay = 0 } = {}) {
    if (!this.soundEnabled || this.volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const peak = Math.max(0.001, gain * this.volume);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(peak, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playBolometerActivate() {
    this.playTone({ freq: 240, endFreq: 520, type: 'triangle', duration: 0.12, gain: 0.14 });
  }

  playPigmentSwitch(spectrumId) {
    const info = SPECTRA[spectrumId] || SPECTRA.cyan;
    this.playTone({ freq: info.freq, endFreq: info.freq * 1.25, type: 'sine', duration: 0.11, gain: 0.16 });
  }

  playZoneShift() {
    this.playTone({ freq: 310, endFreq: 490, type: 'sine', duration: 0.14, gain: 0.12 });
  }

  playBeamBlocked() {
    const now = performance.now();
    if (now - this.lastBlockTone < 260) return;
    this.lastBlockTone = now;
    this.playTone({ freq: 140, endFreq: 90, type: 'triangle', duration: 0.09, gain: 0.1 });
  }

  playScanSuccess() {
    const now = performance.now();
    if (now - this.lastScanTick < 130) return;
    this.lastScanTick = now;
    this.playTone({ freq: 720, endFreq: 880, type: 'sine', duration: 0.09, gain: 0.11 });
  }

  playScanFail() {
    const now = performance.now();
    if (now - this.lastFailTone < 260) return;
    this.lastFailTone = now;
    this.playTone({ freq: 190, endFreq: 135, type: 'sawtooth', duration: 0.14, gain: 0.12 });
  }

  playDiscovery() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, type: 'triangle', duration: 0.22, gain: 0.17, delay: idx * 0.065 });
    });
  }

  playHeartAwaken() {
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((n, idx) => {
      this.playTone({ freq: n, type: 'sine', duration: 0.55, gain: 0.14, delay: idx * 0.08 });
    });
  }

  playCrystalBalanceWarning() {
    const now = performance.now();
    if (now - this.lastBalanceTick < 260) return;
    this.lastBalanceTick = now;
    this.playTone({ freq: 920, endFreq: 760, type: 'sine', duration: 0.07, gain: 0.09 });
  }

  playPredatorWarning() {
    this.playTone({ freq: 150, endFreq: 95, type: 'sawtooth', duration: 0.28, gain: 0.18 });
    this.playTone({ freq: 640, endFreq: 420, type: 'triangle', duration: 0.22, gain: 0.12, delay: 0.06 });
  }

  playPredatorAttack() {
    this.playTone({ freq: 110, endFreq: 42, type: 'sawtooth', duration: 0.4, gain: 0.28 });
    this.playTone({ freq: 310, endFreq: 90, type: 'square', duration: 0.28, gain: 0.18, delay: 0.03 });
  }

  playCrystalFall() {
    this.playTone({ freq: 580, endFreq: 110, type: 'sine', duration: 0.45, gain: 0.22 });
  }

  playLevelComplete() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this.playTone({ freq: n, type: 'triangle', duration: 0.26, gain: 0.2, delay: i * 0.08 });
    });
  }

  playVictory() {
    // Original celebratory chromatic jungle melody
    const melody = [
      { f: 523.25, d: 0.22, t: 0.0 },
      { f: 659.25, d: 0.22, t: 0.11 },
      { f: 783.99, d: 0.22, t: 0.22 },
      { f: 987.77, d: 0.26, t: 0.34 },
      { f: 1046.5, d: 0.32, t: 0.48 },
      { f: 880.0, d: 0.22, t: 0.68 },
      { f: 1046.5, d: 0.26, t: 0.82 },
      { f: 1318.5, d: 0.55, t: 0.98 },
    ];
    for (const note of melody) {
      this.playTone({ freq: note.f, type: 'triangle', duration: note.d, gain: 0.18, delay: note.t });
    }
    // Warm harmonic bass underline
    this.playTone({ freq: 261.63, type: 'sine', duration: 0.5, gain: 0.12, delay: 0.0 });
    this.playTone({ freq: 392.0, type: 'sine', duration: 0.6, gain: 0.12, delay: 0.48 });
    this.playTone({ freq: 523.25, type: 'sine', duration: 0.75, gain: 0.14, delay: 0.98 });
  }
}
