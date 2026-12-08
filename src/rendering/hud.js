import { GAME_STATES } from '../config.js';
import { computeStabilityPercent } from '../systems/balancePhysics.js';
import { countDiscovered } from '../systems/scanning.js';

export class HUDController {
  constructor(callbacks = {}) {
    this.overlay = document.getElementById('hud-overlay');
    this.levelNameEl = document.getElementById('hud-level-name');
    this.heatCountEl = document.getElementById('hud-heat-count');
    this.timerPill = document.getElementById('hud-timer-pill');
    this.timerEl = document.getElementById('hud-timer');
    this.stabilityBar = document.getElementById('hud-stability-bar');
    this.stabilityText = document.getElementById('hud-stability-text');
    this.dangerBar = document.getElementById('hud-danger-bar');
    this.dangerText = document.getElementById('hud-danger-text');
    this.guidanceBox = document.getElementById('hud-guidance');
    this.guidanceText = document.getElementById('hud-guidance-text');
    this.hintExit = document.getElementById('hint-exit');
    this.hintZones = document.getElementById('hint-zones');

    this.soundBtn = document.getElementById('btn-hud-sound');
    this.restartBtn = document.getElementById('btn-hud-restart');
    this.fullscreenBtn = document.getElementById('btn-hud-fullscreen');
    this.pauseBtn = document.getElementById('btn-hud-pause');
    this.spectrumBtns = Array.from(document.querySelectorAll('.spectrum-btn'));

    this.soundBtn.addEventListener('click', () => callbacks.onToggleSound?.());
    this.restartBtn.addEventListener('click', () => callbacks.onRestart?.());
    this.fullscreenBtn.addEventListener('click', () => callbacks.onToggleFullscreen?.());
    this.pauseBtn.addEventListener('click', () => callbacks.onTogglePause?.());

    for (const btn of this.spectrumBtns) {
      btn.addEventListener('click', () => {
        callbacks.onSelectSpectrum?.(btn.dataset.spectrum);
      });
    }
  }

  formatTime(seconds) {
    const clamped = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  update(gameState, levelInstance, soundEnabled) {
    const showHud =
      gameState.screen === GAME_STATES.PLAYING || gameState.screen === GAME_STATES.PAUSED;
    this.overlay.classList.toggle('hidden', !showHud);
    if (!showHud || !levelInstance) return;

    const { config, scanningZones, heatSources, bolometer, crystal } = levelInstance;
    const discovered = countDiscovered(heatSources);
    const total = heatSources.length;

    this.levelNameEl.textContent = `${config.id} · ${config.name}`;
    this.heatCountEl.textContent = `${discovered} / ${total}`;

    if (typeof config.timeLimit === 'number' && gameState.remainingTime !== null) {
      this.timerPill.classList.remove('hidden');
      this.timerEl.textContent = this.formatTime(gameState.remainingTime);
      this.timerPill.classList.toggle('urgent', gameState.remainingTime <= 20);
    } else {
      this.timerPill.classList.add('hidden');
    }

    const stability = computeStabilityPercent(crystal);
    const stabStr = `${stability}%`;
    if (this.stabilityText.textContent !== stabStr) {
      this.stabilityBar.style.width = stabStr;
      this.stabilityText.textContent = stabStr;
    }
    this.stabilityBar.classList.toggle('warn', stability < 45);

    const danger = Math.round(gameState.dangerMeter);
    const dangerStr = `${danger}%`;
    if (this.dangerText.textContent !== dangerStr) {
      this.dangerBar.style.width = dangerStr;
      this.dangerText.textContent = dangerStr;
    }

    this.soundBtn.textContent = soundEnabled ? '🔊' : '🔇';

    for (const btn of this.spectrumBtns) {
      btn.classList.toggle('active', btn.dataset.spectrum === bolometer.activeSpectrum);
    }

    this.hintZones.classList.toggle('hidden', !(scanningZones && scanningZones.length > 1));
    this.hintExit.classList.toggle('hidden', !gameState.exitUnlocked);

    if (gameState.guidanceMessage) {
      this.guidanceBox.classList.remove('hidden');
      this.guidanceText.textContent = gameState.guidanceMessage;
    } else {
      this.guidanceBox.classList.add('hidden');
    }
  }
}
