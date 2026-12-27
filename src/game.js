import { GAME_STATES, SPECTRA, TOTAL_LEVELS } from './config.js';
import { createInitialGameState } from './state.js';
import { buildLevelInstance } from './levels/levelData.js';
import { CanvasViewport } from './core/canvas.js';
import { InputManager } from './core/input.js';
import { GameLoop } from './core/gameLoop.js';
import { AudioManager } from './audio/audioManager.js';
import { JungleBackground } from './rendering/background.js';
import { ParticleSystem } from './rendering/particles.js';
import { ToastManager } from './rendering/animations.js';
import { GameRenderer } from './rendering/renderer.js';
import { HUDController } from './rendering/hud.js';
import { MenuController } from './rendering/menus.js';
import {
  aimBolometer,
  allHeatSourcesDiscovered,
  allStageOneDiscovered,
  updateObstacles,
  updateScanning,
} from './systems/scanning.js';
import { cycleSpectrum, selectSpectrum } from './systems/pigmentSystem.js';
import { updateBalancePhysics } from './systems/balancePhysics.js';
import { updatePredators } from './systems/predatorAI.js';
import {
  completeLevelProgress,
  getInitialProgression,
  updateSettingsProgress,
} from './systems/progression.js';
import { resetProgress } from './systems/saveManager.js';

export class ChameleonBolometerGame {
  constructor() {
    this.shell = document.getElementById('game-shell');
    this.canvas = document.getElementById('game-canvas');
    this.viewport = new CanvasViewport(this.canvas, this.shell);

    this.saveData = getInitialProgression();
    this.gameState = createInitialGameState();
    this.levelInstance = buildLevelInstance(1);

    this.audio = new AudioManager(this.saveData.settings);
    this.background = new JungleBackground();
    this.particles = new ParticleSystem();
    this.toasts = new ToastManager();
    this.renderer = new GameRenderer(this.background, this.particles, this.toasts);

    this.wasScanning = false;
    this.failureGraceTimer = 0;

    this.input = new InputManager(this.canvas, this.viewport, {
      onUserGesture: () => this.audio.unlock(),
      onSelectSpectrum: (id) => this.handleSelectSpectrum(id),
      onCycleSpectrum: (dir) => this.handleCycleSpectrum(dir),
      onMoveZone: (dir) => this.handleMoveZone(dir),
      onTogglePause: () => this.togglePause(),
      onRestart: () => {
        if (
          this.gameState.screen === GAME_STATES.PLAYING ||
          this.gameState.screen === GAME_STATES.PAUSED ||
          this.gameState.screen === GAME_STATES.FAILED
        ) {
          this.startLevel(this.gameState.currentLevelId);
        }
      },
      onToggleFullscreen: () => this.viewport.toggleFullscreen(),
      onToggleSound: () => this.toggleSound(),
      onCanvasClick: (worldPos) => this.handleCanvasClick(worldPos),
    });

    this.hud = new HUDController({
      onSelectSpectrum: (id) => this.handleSelectSpectrum(id),
      onToggleSound: () => this.toggleSound(),
      onRestart: () => this.startLevel(this.gameState.currentLevelId),
      onToggleFullscreen: () => this.viewport.toggleFullscreen(),
      onTogglePause: () => this.togglePause(),
    });

    this.menus = new MenuController({
      onPlay: () => this.startLevel(Math.min(TOTAL_LEVELS, this.saveData.unlockedLevel || 1)),
      onStartLevel: (id) => this.startLevel(id),
      onOpenScreen: (screen) => this.setScreen(screen),
      onToggleSound: () => this.toggleSound(),
      onToggleFullscreen: () => this.viewport.toggleFullscreen(),
      onUpdateSettings: (patch) => this.updateSettings(patch),
      onResetSave: () => this.handleResetSave(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.startLevel(this.gameState.currentLevelId),
      onNextLevel: () => this.startLevel(Math.min(TOTAL_LEVELS, this.gameState.currentLevelId + 1)),
    });

    this.loop = new GameLoop((dt) => this.tick(dt));
  }

  init() {
    this.viewport.init();
    this.input.attach();
    this.syncUI();
    this.loop.start();
  }

  destroy() {
    this.loop.stop();
    this.input.detach();
    this.viewport.destroy();
  }

  setScreen(screen) {
    this.gameState.screen = screen;
    this.syncUI();
  }

  toggleSound() {
    const next = !this.saveData.settings.soundEnabled;
    this.updateSettings({ soundEnabled: next });
  }

  updateSettings(patch) {
    this.saveData = updateSettingsProgress(this.saveData, patch);
    this.audio.setSettings(this.saveData.settings);
    this.syncUI();
  }

  handleResetSave() {
    this.saveData = resetProgress();
    this.audio.setSettings(this.saveData.settings);
    this.syncUI();
  }

  startLevel(levelId) {
    this.audio.unlock();
    this.levelInstance = buildLevelInstance(levelId);
    this.gameState = createInitialGameState();
    this.gameState.screen = GAME_STATES.PLAYING;
    this.gameState.currentLevelId = levelId;
    this.gameState.remainingTime = this.levelInstance.config.timeLimit;
    this.gameState.cameraTransition = 1;
    this.failureGraceTimer = 0;
    this.wasScanning = false;
    this.particles.clear();
    this.toasts.clear();
    this.input.resetInputState();
    this.shell.focus();
    this.syncUI();
  }

  togglePause() {
    if (this.gameState.screen === GAME_STATES.PLAYING) {
      this.gameState.screen = GAME_STATES.PAUSED;
      this.input.resetInputState();
      this.syncUI();
    } else if (this.gameState.screen === GAME_STATES.PAUSED) {
      this.resumeGame();
    }
  }

  resumeGame() {
    if (this.gameState.screen === GAME_STATES.PAUSED) {
      this.gameState.screen = GAME_STATES.PLAYING;
      this.input.resetInputState();
      this.shell.focus();
      this.syncUI();
    }
  }

  handleSelectSpectrum(spectrumId) {
    if (this.gameState.screen !== GAME_STATES.PLAYING) return;
    if (selectSpectrum(this.levelInstance.bolometer, spectrumId)) {
      this.levelInstance.player.switchFlash = 1;
      this.audio.playPigmentSwitch(spectrumId);
      const spec = SPECTRA[spectrumId];
      this.toasts.push(
        this.levelInstance.player.x,
        this.levelInstance.player.y - 45,
        `${spec.name.toUpperCase()} (${spec.wavelength})`,
        spec.color,
        0.9
      );
      this.syncUI();
    }
  }

  handleCycleSpectrum(direction) {
    if (this.gameState.screen !== GAME_STATES.PLAYING) return;
    const nextId = cycleSpectrum(this.levelInstance.bolometer, direction);
    this.levelInstance.player.switchFlash = 1;
    this.audio.playPigmentSwitch(nextId);
    this.syncUI();
  }

  selectScanningZone(index) {
    if (this.gameState.screen !== GAME_STATES.PLAYING || this.gameState.playerTravelingToExit) return false;
    const zones = this.levelInstance.scanningZones;
    if (!zones || zones.length <= 1) return false;

    const clamped = Math.max(0, Math.min(zones.length - 1, index));
    if (clamped === this.levelInstance.player.activeZoneIndex) return false;

    const targetZone = zones[clamped];
    this.levelInstance.player.activeZoneIndex = clamped;
    this.levelInstance.player.targetX = targetZone.x;
    this.levelInstance.player.targetY = targetZone.y;
    this.audio.playZoneShift();
    this.toasts.push(targetZone.x, targetZone.y - 52, targetZone.label.toUpperCase(), '#00f0ff', 0.9);
    return true;
  }

  handleMoveZone(direction) {
    if (this.gameState.screen !== GAME_STATES.PLAYING) return;
    const zones = this.levelInstance.scanningZones;
    if (!zones || zones.length <= 1) {
      // Single-zone levels (1 & 2): keep Q/E convenient for pigment cycling
      this.handleCycleSpectrum(direction);
      return;
    }
    this.selectScanningZone(this.levelInstance.player.activeZoneIndex + direction);
  }

  handleCanvasClick(worldPos) {
    if (this.gameState.screen !== GAME_STATES.PLAYING) return false;

    // Click Exit Portal when unlocked
    if (this.gameState.exitUnlocked && !this.gameState.playerTravelingToExit) {
      const exit = this.levelInstance.exit;
      if (Math.hypot(worldPos.x - exit.x, worldPos.y - exit.y) <= exit.radius * 1.4) {
        this.beginExitTraversal();
        return true;
      }
    }

    // Click Scanning Zone pad in multi-zone chambers
    const zones = this.levelInstance.scanningZones;
    if (zones && zones.length > 1 && !this.gameState.playerTravelingToExit) {
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        if (Math.hypot(worldPos.x - z.x, worldPos.y - (z.y + 34)) <= 44) {
          this.selectScanningZone(i);
          return true;
        }
      }
    }

    return false;
  }

  beginExitTraversal() {
    if (!this.gameState.exitUnlocked || this.gameState.playerTravelingToExit) return;
    this.gameState.playerTravelingToExit = true;
    this.gameState.exitProgress = 0;
    this.levelInstance.player.startX = this.levelInstance.player.x;
    this.levelInstance.player.startY = this.levelInstance.player.y;
    this.toasts.push(
      this.levelInstance.exit.x,
      this.levelInstance.exit.y - 68,
      'ENTERING PORTAL!',
      '#39ff7a',
      1.4
    );
  }

  triggerFailure(reason) {
    this.gameState.screen = GAME_STATES.FAILED;
    this.gameState.failureReason = reason;
    this.input.resetInputState();
    this.syncUI();
  }

  completeCurrentLevel() {
    const result = completeLevelProgress(
      this.saveData,
      this.gameState.currentLevelId,
      this.gameState.elapsedTime,
      undefined,
      this.gameState.stats
    );
    this.saveData = result.saveData;
    this.input.resetInputState();

    if (result.isCampaignComplete) {
      this.gameState.screen = GAME_STATES.CAMPAIGN_VICTORY;
      this.gameState.victoryTimer = 0;
      this.audio.playVictory();
    } else {
      this.gameState.screen = GAME_STATES.LEVEL_COMPLETE;
      this.audio.playLevelComplete();
    }
    this.syncUI();
  }

  updateGuidance() {
    const { config, heatSources, crystal } = this.levelInstance;

    if (config.hasHeartCore && !this.gameState.heartActivated && allStageOneDiscovered(heatSources)) {
      this.gameState.guidanceMessage =
        'The Chameleon Heart has awakened! Select Magenta (4) and scan the central Heart Core!';
      return;
    }

    if (this.gameState.exitUnlocked) {
      this.gameState.guidanceMessage =
        'Heat map complete! Press W / ↑ or click the Exit Portal while balancing!';
      return;
    }

    if (!config.guided) {
      if (this.gameState.dangerMeter >= 65) {
        this.gameState.guidanceMessage =
          'Predator danger high! Pause scanning briefly so stalkers lose lock!';
      } else {
        this.gameState.guidanceMessage = '';
      }
      return;
    }

    if (crystal.warningLevel > 0.35) {
      this.gameState.guidanceMessage =
        'Crystal drifting! Use A / D or ← / → to tilt the beam back to center!';
      return;
    }

    const nextUndiscovered = heatSources.find((s) => !s.discovered);
    if (nextUndiscovered) {
      const spec = SPECTRA[nextUndiscovered.spectrum];
      this.gameState.guidanceMessage = `Tip: Select ${spec.name} (${spec.key}), aim at ${nextUndiscovered.hint}, and hold Click to scan!`;
    }
  }

  tick(dt) {
    const paused = this.gameState.screen !== GAME_STATES.PLAYING;
    const isVictory = this.gameState.screen === GAME_STATES.CAMPAIGN_VICTORY;

    if (isVictory) {
      this.gameState.victoryTimer += dt;
      this.background.update(dt, false);
      this.particles.update(dt, false);
    } else {
      this.background.update(dt, paused);
      this.particles.update(dt, paused);
      this.toasts.update(dt, paused);
    }

    if (!paused) {
      this.updateActiveGameplay(dt);
    }

    const ctx = this.viewport.beginFrame();
    this.renderer.render(
      ctx,
      this.levelInstance,
      this.gameState,
      dt,
      paused && !isVictory
    );
    this.viewport.endFrame();

    if (!paused) {
      this.hud.update(this.gameState, this.levelInstance, this.saveData.settings.soundEnabled);
    }
  }

  updateActiveGameplay(dt) {
    const {
      config,
      obstacles,
      player,
      bolometer,
      heatSources,
      predators,
      beam,
      crystal,
      exit,
    } = this.levelInstance;

    this.gameState.elapsedTime += dt;
    if (this.gameState.cameraTransition > 0) {
      this.gameState.cameraTransition = Math.max(0, this.gameState.cameraTransition - dt * 2.5);
    }

    if (typeof this.gameState.remainingTime === 'number') {
      this.gameState.remainingTime = Math.max(0, this.gameState.remainingTime - dt);
      if (this.gameState.remainingTime <= 0) {
        this.audio.playPredatorAttack();
        this.triggerFailure('Chamber thermal window expired before completing the heat map!');
        return;
      }
    }

    // Player glide between scanning zones & secondary animations
    if (!this.gameState.playerTravelingToExit) {
      player.x += (player.targetX - player.x) * Math.min(1, dt * 10);
      player.y += (player.targetY - player.y) * Math.min(1, dt * 10);
      bolometer.originX = player.x;
      bolometer.originY = player.y - 40;
    }

    player.idlePhase += dt * 3.2;
    player.scanRecoil = Math.max(0, player.scanRecoil - dt * 5);
    player.switchFlash = Math.max(0, player.switchFlash - dt * 3);
    player.dangerReaction = Math.max(0, player.dangerReaction - dt * 2.5);

    // Update moving vine barriers
    updateObstacles(obstacles, this.gameState.elapsedTime);

    // 1. Bolometer Aiming & Scanning
    aimBolometer(bolometer, this.input.pointerWorld.x, this.input.pointerWorld.y);
    const isScanning = this.input.isScanHeld() && !this.gameState.playerTravelingToExit;

    if (isScanning && !this.wasScanning) {
      this.audio.playBolometerActivate();
      player.scanRecoil = 1;
    }
    this.wasScanning = isScanning;

    const scanResult = updateScanning(bolometer, heatSources, dt, {
      isScanning,
      obstacles,
      elapsedTime: this.gameState.elapsedTime,
    });

    if (scanResult.event === 'locking') {
      this.audio.playScanSuccess();
    } else if (scanResult.event === 'blocked' || scanResult.event === 'blocked_empty') {
      this.audio.playBeamBlocked();
      if (scanResult.hitPoint) {
        this.particles.emitSpark(scanResult.hitPoint.x, scanResult.hitPoint.y, '#ffb300');
      }
    } else if (scanResult.event === 'mismatch') {
      this.gameState.stats.scansFailed += 1;
      this.audio.playScanFail();
      if (scanResult.target) {
        this.particles.emitSpark(scanResult.target.x, scanResult.target.y, '#ff4466');
      }
    } else if (scanResult.event === 'discovered' && scanResult.target) {
      this.gameState.stats.scansSucceeded += 1;
      const spec = SPECTRA[scanResult.target.spectrum];
      if (scanResult.target.isHeartCore) {
        this.gameState.heartActivated = true;
        this.audio.playHeartAwaken();
        this.particles.emitBurst(scanResult.target.x, scanResult.target.y, {
          color: '#ff2e93',
          count: 40,
          speedMax: 250,
        });
        this.toasts.push(
          scanResult.target.x,
          scanResult.target.y - 52,
          'THE CHAMELEON HEART ACTIVATED!',
          '#ffb300',
          2.0
        );
      } else {
        this.audio.playDiscovery();
        this.particles.emitBurst(scanResult.target.x, scanResult.target.y, {
          color: spec.color,
          count: 26,
          speedMax: 210,
        });
        this.toasts.push(
          scanResult.target.x,
          scanResult.target.y - 42,
          `${scanResult.target.label.toUpperCase()} DISCOVERED!`,
          spec.color,
          1.5
        );
      }

      // Notify player in Level 5 when Stage 1 completes and Heart awakens
      if (config.hasHeartCore && !this.gameState.heartActivated && allStageOneDiscovered(heatSources)) {
        this.audio.playHeartAwaken();
        this.toasts.push(640, 225, 'CHAMELEON HEART AWAKENED!', '#ff2e93', 2.0);
      }
    }

    // Unlock Exit once all heat sources (including Heart Core in Level 5) are mapped
    if (!this.gameState.exitUnlocked && allHeatSourcesDiscovered(heatSources)) {
      this.gameState.exitUnlocked = true;
      player.victoryCelebration = 0.5;
      this.particles.emitBurst(exit.x, exit.y, { color: '#39ff7a', count: 24 });
      this.toasts.push(exit.x, exit.y - 68, 'EXIT PORTAL OPEN!', '#39ff7a', 1.8);
    }

    if (this.gameState.exitUnlocked && this.input.consumeExitTrigger()) {
      this.beginExitTraversal();
    }

    // 2. Crystal Balance Beam Physics
    const balanceDir = this.input.getBalanceDirection();
    const balanceResult = updateBalancePhysics(beam, crystal, balanceDir, dt);
    this.gameState.stats.minStability = Math.min(this.gameState.stats.minStability, balanceResult.stability);

    if (balanceResult.warning && !crystal.fallen) {
      this.audio.playCrystalBalanceWarning();
    }

    if (crystal.fallen) {
      if (balanceResult.justFell) {
        this.audio.playCrystalFall();
        const dropX = beam.x + crystal.position * (beam.halfLength - 14);
        this.particles.emitBurst(dropX, beam.y, { color: '#ff4466', count: 22 });
      }
      this.failureGraceTimer += dt;
      if (this.failureGraceTimer >= 0.65) {
        this.triggerFailure('The fragile crystal payload slipped off the balance beam!');
      }
      return;
    }

    // 3. Camouflage Predator AI
    const predResult = updatePredators(
      predators,
      this.gameState,
      {
        isScanning,
        aimX: bolometer.aimX,
        aimY: bolometer.aimY,
        elapsedTime: this.gameState.elapsedTime,
        activityMultiplier: config.predatorTuning.activityMultiplier,
        dangerRateMultiplier: config.predatorTuning.dangerRateMultiplier,
      },
      dt
    );

    if (predResult.warningTriggered) {
      this.audio.playPredatorWarning();
    }
    if (predResult.attackTriggered) {
      this.audio.playPredatorAttack();
      player.dangerReaction = 1;
      this.toasts.push(player.x, player.y - 52, 'STALKER STRIKE!', '#ff4466', 1.2);
    }
    if (predResult.dangerFull) {
      this.audio.playPredatorAttack();
      this.triggerFailure('Camouflage predator danger reached 100%!');
      return;
    }

    // 4. Exit Traversal
    if (this.gameState.playerTravelingToExit) {
      this.gameState.exitProgress = Math.min(1, this.gameState.exitProgress + dt * 0.55);
      const t = this.gameState.exitProgress;
      player.x = player.startX + (exit.x - player.startX) * t;
      player.y = player.startY + (exit.y + 12 - player.startY) * t;
      player.victoryCelebration = t;
      if (t >= 1) {
        this.completeCurrentLevel();
        return;
      }
    } else if (player.victoryCelebration > 0) {
      player.victoryCelebration = Math.max(0, player.victoryCelebration - dt);
    }

    this.updateGuidance();
  }

  syncUI() {
    this.menus.sync(this.gameState, this.saveData);
    this.hud.update(this.gameState, this.levelInstance, this.saveData.settings.soundEnabled);
  }
}
