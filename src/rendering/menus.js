import { GAME_STATES } from '../config.js';
import { LEVELS } from '../levels/levelData.js';
import { isLevelCompleted, isLevelUnlocked } from '../systems/progression.js';

export class MenuController {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.overlay = document.getElementById('menu-overlay');
    this.resetPending = false;
    this.resetTimer = null;

    this.screens = {
      [GAME_STATES.MAIN_MENU]: document.getElementById('screen-main'),
      [GAME_STATES.LEVEL_SELECT]: document.getElementById('screen-levels'),
      [GAME_STATES.INSTRUCTIONS]: document.getElementById('screen-instructions'),
      [GAME_STATES.SETTINGS]: document.getElementById('screen-settings'),
      [GAME_STATES.PAUSED]: document.getElementById('screen-paused'),
      [GAME_STATES.LEVEL_COMPLETE]: document.getElementById('screen-complete'),
      [GAME_STATES.FAILED]: document.getElementById('screen-failed'),
      [GAME_STATES.CAMPAIGN_VICTORY]: document.getElementById('screen-victory'),
    };

    this.levelCardsEl = document.getElementById('level-cards');
    this.soundBtn = document.getElementById('btn-menu-sound');
    this.chkSound = document.getElementById('chk-sound-enabled');
    this.rngVolume = document.getElementById('rng-volume');
    this.lblVolume = document.getElementById('lbl-volume');
    this.resetBtn = document.getElementById('btn-reset-save');
    this.resetCancelBtn = document.getElementById('btn-reset-cancel');
    this.completeTitle = document.getElementById('complete-title');
    this.completeStats = document.getElementById('complete-stats');
    this.failedReason = document.getElementById('failed-reason');
    this.victoryStats = document.getElementById('victory-stats');
    this.victoryBreakdown = document.getElementById('victory-breakdown');

    this.bindEvents();
  }

  clearResetConfirmation() {
    this.resetPending = false;
    if (this.resetTimer) {
      clearTimeout(this.resetTimer);
      this.resetTimer = null;
    }
    this.resetBtn.textContent = 'Reset Save Data';
    this.resetCancelBtn.classList.add('hidden');
  }

  bindEvents() {
    document.getElementById('btn-play').addEventListener('click', () => this.callbacks.onPlay?.());
    document
      .getElementById('btn-level-select')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.LEVEL_SELECT));
    document
      .getElementById('btn-instructions')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.INSTRUCTIONS));
    document
      .getElementById('btn-settings')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.SETTINGS));
    this.soundBtn.addEventListener('click', () => this.callbacks.onToggleSound?.());
    document
      .getElementById('btn-menu-fullscreen')
      .addEventListener('click', () => this.callbacks.onToggleFullscreen?.());

    document
      .getElementById('btn-levels-back')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.MAIN_MENU));
    document
      .getElementById('btn-instructions-back')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.MAIN_MENU));
    document
      .getElementById('btn-settings-back')
      .addEventListener('click', () => {
        this.clearResetConfirmation();
        this.callbacks.onOpenScreen?.(GAME_STATES.MAIN_MENU);
      });

    this.chkSound.addEventListener('change', () => {
      this.callbacks.onUpdateSettings?.({ soundEnabled: this.chkSound.checked });
    });
    this.rngVolume.addEventListener('input', () => {
      const vol = Number(this.rngVolume.value) / 100;
      this.lblVolume.textContent = `${this.rngVolume.value}%`;
      this.callbacks.onUpdateSettings?.({ volume: vol });
    });
    document
      .getElementById('btn-settings-fullscreen')
      .addEventListener('click', () => this.callbacks.onToggleFullscreen?.());

    // Two-step confirmation for Reset Save Data
    this.resetBtn.addEventListener('click', () => {
      if (!this.resetPending) {
        this.resetPending = true;
        this.resetBtn.textContent = 'Confirm Reset?';
        this.resetCancelBtn.classList.remove('hidden');
        this.resetTimer = setTimeout(() => this.clearResetConfirmation(), 4500);
      } else {
        this.clearResetConfirmation();
        this.callbacks.onResetSave?.();
      }
    });
    this.resetCancelBtn.addEventListener('click', () => this.clearResetConfirmation());

    // Pause
    document.getElementById('btn-resume').addEventListener('click', () => this.callbacks.onResume?.());
    document
      .getElementById('btn-pause-restart')
      .addEventListener('click', () => this.callbacks.onRestart?.());
    document
      .getElementById('btn-pause-levels')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.LEVEL_SELECT));
    document
      .getElementById('btn-pause-main')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.MAIN_MENU));

    // Complete
    document
      .getElementById('btn-next-level')
      .addEventListener('click', () => this.callbacks.onNextLevel?.());
    document
      .getElementById('btn-complete-replay')
      .addEventListener('click', () => this.callbacks.onRestart?.());
    document
      .getElementById('btn-complete-levels')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.LEVEL_SELECT));

    // Failed
    document.getElementById('btn-retry').addEventListener('click', () => this.callbacks.onRestart?.());
    document
      .getElementById('btn-failed-levels')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.LEVEL_SELECT));
    document
      .getElementById('btn-failed-main')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.MAIN_MENU));

    // Victory
    document
      .getElementById('btn-victory-replay')
      .addEventListener('click', () => this.callbacks.onStartLevel?.(1));
    document
      .getElementById('btn-victory-levels')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.LEVEL_SELECT));
    document
      .getElementById('btn-victory-main')
      .addEventListener('click', () => this.callbacks.onOpenScreen?.(GAME_STATES.MAIN_MENU));
  }

  getDifficultyClass(diff) {
    return String(diff || 'easy').toLowerCase().replace(/[^a-z]+/g, '-');
  }

  renderLevelCards(saveData) {
    this.levelCardsEl.innerHTML = '';
    for (const lvl of LEVELS) {
      const unlocked = isLevelUnlocked(saveData, lvl.id);
      const completed = isLevelCompleted(saveData, lvl.id);
      const best = saveData.bestTimes?.[lvl.id];

      const card = document.createElement('div');
      card.className = `level-card ${unlocked ? 'unlocked' : 'locked'}`;
      card.innerHTML = `
        <div>
          <div class="level-card-header">
            <span class="level-tag ${this.getDifficultyClass(lvl.difficulty)}">${lvl.difficulty}</span>
            <span class="hud-label">${completed ? '✓ MAPPED' : unlocked ? 'UNLOCKED' : '🔒 LOCKED'}</span>
          </div>
          <h3>Chamber ${lvl.id}: ${lvl.name}</h3>
          <p>${lvl.description}</p>
        </div>
        <div>
          <div class="level-meta">
            <span>Nodes: ${lvl.heatSources.length}</span>
            <span>${typeof best === 'number' ? `Best: ${best.toFixed(1)}s` : 'Best: --'}</span>
          </div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = unlocked ? 'btn btn-primary' : 'btn btn-ghost';
      btn.disabled = !unlocked;
      btn.textContent = completed
        ? 'Replay Chamber'
        : unlocked
        ? 'Enter Chamber'
        : `Complete Chamber ${lvl.id - 1} First`;
      btn.addEventListener('click', () => {
        if (unlocked) this.callbacks.onStartLevel?.(lvl.id);
      });

      card.appendChild(btn);
      this.levelCardsEl.appendChild(card);
    }
  }

  renderVictoryBreakdown(saveData, gameState) {
    this.victoryBreakdown.innerHTML = '';
    for (const lvl of LEVELS) {
      const best = saveData.bestTimes?.[lvl.id];
      const stab = saveData.campaignStats?.bestMinStability?.[lvl.id];
      const pill = document.createElement('div');
      pill.className = 'victory-level-pill';
      pill.innerHTML = `
        <strong>✓ ${lvl.id}. ${lvl.name}</strong>
        <span>Time: ${typeof best === 'number' ? `${best.toFixed(1)}s` : '--'}</span>
        <span>Min Stab: ${typeof stab === 'number' ? `${stab}%` : '--'}</span>
      `;
      this.victoryBreakdown.appendChild(pill);
    }

    const totalScans = saveData.campaignStats?.totalScans || gameState.stats.scansSucceeded;
    this.victoryStats.textContent = `Chamber 5 cleared in ${gameState.elapsedTime.toFixed(
      1
    )}s · Min Stability: ${gameState.stats.minStability}% · Total Heat Signatures Mapped: ${totalScans}`;
  }

  sync(gameState, saveData) {
    const isPlaying = gameState.screen === GAME_STATES.PLAYING;
    const isVictory = gameState.screen === GAME_STATES.CAMPAIGN_VICTORY;
    this.overlay.classList.toggle('hidden', isPlaying);
    this.overlay.classList.toggle('victory-mode', isVictory);

    for (const [screenKey, el] of Object.entries(this.screens)) {
      el.classList.toggle('hidden', screenKey !== gameState.screen);
    }

    const soundOn = saveData.settings?.soundEnabled !== false;
    const volPct = Math.round((saveData.settings?.volume ?? 0.75) * 100);
    this.soundBtn.textContent = `Sound: ${soundOn ? 'ON' : 'OFF'}`;
    this.chkSound.checked = soundOn;
    this.rngVolume.value = String(volPct);
    this.lblVolume.textContent = `${volPct}%`;

    if (gameState.screen === GAME_STATES.LEVEL_SELECT) {
      this.renderLevelCards(saveData);
    } else if (gameState.screen === GAME_STATES.LEVEL_COMPLETE) {
      this.completeTitle.textContent = `Chamber ${gameState.currentLevelId} Complete!`;
      this.completeStats.textContent = `Completed in ${gameState.elapsedTime.toFixed(
        1
      )}s · Min Crystal Stability: ${gameState.stats.minStability}%`;
    } else if (gameState.screen === GAME_STATES.FAILED) {
      this.failedReason.textContent = gameState.failureReason || 'Expedition failed.';
    } else if (isVictory) {
      this.renderVictoryBreakdown(saveData, gameState);
    }
  }
}
