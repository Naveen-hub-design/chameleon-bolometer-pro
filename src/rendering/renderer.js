import { WORLD_WIDTH, WORLD_HEIGHT, SPECTRA, GAME_STATES } from '../config.js';
import { easeOutBack } from './animations.js';

export class GameRenderer {
  constructor(background, particles, toasts) {
    this.background = background;
    this.particles = particles;
    this.toasts = toasts;
    this.time = 0;
  }

  render(ctx, levelInstance, gameState, dt = 0.016, paused = false) {
    if (!paused) {
      this.time += dt;
    }

    const {
      config,
      scanningZones,
      obstacles,
      player,
      bolometer,
      heatSources,
      predators,
      beam,
      crystal,
      exit,
    } = levelInstance;

    const aimOffsetX = (bolometer.aimX - WORLD_WIDTH * 0.5) / WORLD_WIDTH;
    const aimOffsetY = (bolometer.aimY - WORLD_HEIGHT * 0.5) / WORLD_HEIGHT;

    ctx.save();

    // Smooth camera entry transition
    if (gameState.cameraTransition > 0.001) {
      const z = 1 + gameState.cameraTransition * 0.06;
      ctx.translate(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5);
      ctx.scale(z, z);
      ctx.translate(-WORLD_WIDTH * 0.5, -WORLD_HEIGHT * 0.5);
    }

    // Backdrop & atmospheric jungle
    this.background.draw(ctx, config.theme, aimOffsetX, aimOffsetY);

    // Campaign Victory illumination overlay & radiant vine celebration
    if (gameState.screen === GAME_STATES.CAMPAIGN_VICTORY) {
      this.drawVictoryIllumination(ctx, gameState.victoryTimer);
    }

    // Scanning Zones Rail & Pads (multi-zone levels 3-5)
    if (scanningZones && scanningZones.length > 1) {
      this.drawScanningZones(ctx, scanningZones, player.activeZoneIndex);
    }

    // Vine bridge leading to exit
    this.drawVineBridge(ctx, player.x, 588, exit.x, exit.y + 40, gameState.exitUnlocked);

    // Exit Portal
    this.drawExitPortal(ctx, exit, gameState.exitUnlocked);

    // Scanning range indicator arc
    this.drawScanRangeArc(ctx, bolometer);

    // Obstacles & Moving Vine Barriers
    for (const obs of obstacles || []) {
      this.drawObstacle(ctx, obs);
    }

    // Hidden & discovered heat sources (and Level 5 Chameleon Heart tethers)
    if (config.hasHeartCore) {
      this.drawHeartEnergyTethers(ctx, heatSources);
    }
    for (const src of heatSources) {
      this.drawHeatSource(ctx, src, bolometer);
    }

    // Camouflage Predator Eyes
    for (const pred of predators) {
      this.drawPredator(ctx, pred);
    }

    // Bolometer Scan Cone & Reticle
    if (gameState.screen !== GAME_STATES.CAMPAIGN_VICTORY) {
      this.drawBolometerBeamAndReticle(ctx, bolometer);
    }

    // Chameleon Operator + Tripod Rig
    this.drawPlayer(ctx, player, bolometer, gameState);

    // Crystal Balance Beam & Crystal Payload
    this.drawBalanceBeamAndCrystal(ctx, beam, crystal);

    // Particles & Floating Toasts
    this.particles.draw(ctx);
    this.toasts.draw(ctx);

    // Fade-in overlay on chamber transition
    if (gameState.cameraTransition > 0.01) {
      ctx.fillStyle = `rgba(3, 10, 14, ${gameState.cameraTransition * 0.75})`;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }

    ctx.restore();
  }

  drawVictoryIllumination(ctx, victoryTimer) {
    const wave = 0.65 + 0.35 * Math.sin(victoryTimer * 2.4);
    const aura = ctx.createRadialGradient(640, 210, 20, 640, 240, 720);
    aura.addColorStop(0, `rgba(255, 235, 160, ${0.28 * wave})`);
    aura.addColorStop(0.35, `rgba(0, 240, 255, ${0.18 * wave})`);
    aura.addColorStop(0.7, `rgba(57, 255, 122, ${0.12 * wave})`);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Animated radiant chromatic canopy arcs
    const colors = ['#00f0ff', '#39ff7a', '#ffb300', '#ff2e93'];
    ctx.save();
    for (let i = 0; i < colors.length; i++) {
      ctx.strokeStyle = colors[i];
      ctx.globalAlpha = 0.28 + 0.15 * Math.sin(victoryTimer * 3 + i);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(640, 175, 95 + i * 52 + Math.sin(victoryTimer * 2 + i) * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawScanningZones(ctx, zones, activeIndex) {
    const first = zones[0];
    const last = zones[zones.length - 1];
    ctx.save();
    // Rail line
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(first.x, first.y + 34);
    ctx.lineTo(last.x, last.y + 34);
    ctx.stroke();

    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      const active = i === activeIndex;
      ctx.save();
      ctx.translate(z.x, z.y + 34);
      ctx.fillStyle = active ? 'rgba(0, 240, 255, 0.28)' : 'rgba(12, 34, 40, 0.85)';
      ctx.strokeStyle = active ? '#00f0ff' : '#3a7a80';
      ctx.lineWidth = active ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 10px "Cascadia Code", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#eafaf6' : '#8cb6b2';
      ctx.fillText(active ? 'ACTIVE ZONE' : z.label.toUpperCase(), 0, 22);
      ctx.restore();
    }
    ctx.restore();
  }

  drawObstacle(ctx, obs) {
    ctx.save();
    if (obs.type === 'moving_vine') {
      // Track guide line for moving vine barrier
      if (obs.ampX || obs.ampY) {
        ctx.strokeStyle = 'rgba(57, 255, 122, 0.16)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(obs.baseX + obs.w * 0.5 - (obs.ampX || 0), obs.baseY + obs.h * 0.5 - (obs.ampY || 0));
        ctx.lineTo(obs.baseX + obs.w * 0.5 + (obs.ampX || 0), obs.baseY + obs.h * 0.5 + (obs.ampY || 0));
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Thorny glowing vine barrier
      ctx.fillStyle = '#123d31';
      ctx.strokeStyle = '#39ff7a';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(57, 255, 122, 0.35)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 12);
      ctx.fill();
      ctx.stroke();

      // Glowing vine coils
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#6bffa3';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let px = obs.x + 8; px < obs.x + obs.w - 8; px += 14) {
        ctx.moveTo(px, obs.y + 4);
        ctx.lineTo(px + 8, obs.y + obs.h - 4);
      }
      ctx.stroke();
    } else if (obs.type === 'crystal_wall') {
      const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x + obs.w, obs.y + obs.h);
      grad.addColorStop(0, '#2b123f');
      grad.addColorStop(1, '#12081f');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
      ctx.fill();
      ctx.stroke();

      // Facet lines
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(obs.x + 6, obs.y + 14);
      ctx.lineTo(obs.x + obs.w - 6, obs.y + obs.h * 0.45);
      ctx.lineTo(obs.x + 8, obs.y + obs.h - 14);
      ctx.stroke();
    } else {
      // Ruin stone pillar
      const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x + obs.w, obs.y + obs.h);
      grad.addColorStop(0, '#1e3538');
      grad.addColorStop(1, '#0d1b1e');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#478487';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 6);
      ctx.fill();
      ctx.stroke();

      // Carved glowing rune band
      ctx.strokeStyle = 'rgba(255, 179, 0, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x + 8, obs.y + 16, obs.w - 16, obs.h - 32);
    }
    ctx.restore();
  }

  drawHeartEnergyTethers(ctx, heatSources) {
    const heart = heatSources.find((s) => s.isHeartCore);
    if (!heart) return;
    const outer = heatSources.filter((s) => !s.isHeartCore);

    ctx.save();
    for (const node of outer) {
      const spec = SPECTRA[node.spectrum] || SPECTRA.cyan;
      ctx.strokeStyle = node.discovered ? spec.color : 'rgba(130, 150, 180, 0.14)';
      ctx.lineWidth = node.discovered ? 2.2 : 1;
      ctx.setLineDash(node.discovered ? [] : [6, 8]);
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.lineTo(heart.x, heart.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawVineBridge(ctx, x1, y1, x2, y2, unlocked) {
    ctx.save();
    ctx.strokeStyle = unlocked ? 'rgba(57, 255, 122, 0.55)' : 'rgba(30, 80, 75, 0.35)';
    ctx.lineWidth = unlocked ? 5 : 3;
    ctx.setLineDash(unlocked ? [] : [8, 8]);
    ctx.beginPath();
    ctx.moveTo(x1 + 40, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.5, Math.min(y1, y2) + 22, x2 - 20, y2);
    ctx.stroke();
    ctx.restore();
  }

  drawExitPortal(ctx, exit, unlocked) {
    ctx.save();
    ctx.translate(exit.x, exit.y);

    ctx.strokeStyle = unlocked ? '#39ff7a' : '#2a4a4c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, exit.radius, Math.PI * 0.85, Math.PI * 2.15);
    ctx.stroke();

    if (unlocked) {
      const pulse = 0.85 + 0.15 * Math.sin(this.time * 4.5);
      const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, exit.radius * pulse);
      grad.addColorStop(0, 'rgba(220, 255, 240, 0.95)');
      grad.addColorStop(0.45, 'rgba(57, 255, 122, 0.65)');
      grad.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, exit.radius * 0.95, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.rotate(this.time * 1.4);
      ctx.beginPath();
      ctx.arc(0, 0, exit.radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.rotate(-this.time * 1.4);
      ctx.font = '700 11px "Cascadia Code", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d4ffea';
      ctx.fillText('EXIT OPEN [W / CLICK]', 0, -exit.radius - 14);
    } else {
      ctx.fillStyle = 'rgba(8, 20, 24, 0.65)';
      ctx.beginPath();
      ctx.arc(0, 0, exit.radius * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 10px "Cascadia Code", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#6f9691';
      ctx.fillText('EXIT SEALED', 0, -exit.radius - 12);
    }

    ctx.restore();
  }

  drawScanRangeArc(ctx, bolometer) {
    const spec = SPECTRA[bolometer.activeSpectrum] || SPECTRA.cyan;
    ctx.save();
    ctx.strokeStyle = spec.color;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 10]);
    ctx.beginPath();
    ctx.arc(bolometer.originX, bolometer.originY, bolometer.range, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawHeatSource(ctx, src, bolometer) {
    const spec = SPECTRA[src.spectrum] || SPECTRA.cyan;
    ctx.save();
    ctx.translate(src.x, src.y);

    // Special dormant Stage-2 Chameleon Heart Core before Stage-1 nodes are complete
    if (src.isHeartCore && src.lockedByStage) {
      ctx.strokeStyle = 'rgba(255, 46, 147, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, src.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(40, 16, 56, 0.7)';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(18, 0);
      ctx.lineTo(0, 24);
      ctx.lineTo(-18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.font = '700 10px "Cascadia Code", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c4b5fd';
      ctx.fillText('HEART SEALED (MAP 6 NODES)', 0, src.radius + 16);
      ctx.restore();
      return;
    }

    if (!src.discovered) {
      const dormant = !src.isActiveWindow;
      const shimmer = 0.3 + 0.25 * Math.sin(src.ambientPhase * 1.6);

      ctx.globalAlpha = dormant ? 0.35 : 1;
      ctx.strokeStyle = dormant ? 'rgba(130, 150, 165, 0.4)' : `rgba(210, 245, 240, ${shimmer * 0.5})`;
      ctx.lineWidth = 1.5;
      const rippleR = 12 + ((this.time * 18 + src.ambientPhase * 8) % 24);
      ctx.beginPath();
      ctx.arc(0, 0, rippleR, 0, Math.PI * 2);
      ctx.stroke();

      // Foliage camouflage tufts or Heart Core crystal silhouette
      if (src.isHeartCore) {
        ctx.fillStyle = 'rgba(255, 46, 147, 0.35)';
        ctx.strokeStyle = '#ff2e93';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -30);
        ctx.lineTo(22, 0);
        ctx.lineTo(0, 30);
        ctx.lineTo(-22, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.font = '700 11px "Cascadia Code", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ff85c0';
        ctx.fillText('AWAKENED HEART — SCAN [4]', 0, src.radius + 18);
      } else {
        ctx.fillStyle = 'rgba(14, 52, 46, 0.72)';
        for (let i = 0; i < 5; i++) {
          const a = (Math.PI * 2 * i) / 5 + 0.3;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * 11, Math.sin(a) * 11, 13, 6, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Temporary/phasing indicator ring
      if (src.visibilityPattern !== 'steady') {
        if (src.isActiveWindow) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, src.radius - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * src.windowProgress);
          ctx.stroke();
        } else {
          ctx.font = '600 9px "Cascadia Code", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('COOLING', 0, src.radius + 12);
        }
      }

      if (src.isIlluminated) {
        ctx.fillStyle = spec.color;
        ctx.globalAlpha = 0.35 + src.scanProgress * 0.55;
        ctx.shadowColor = spec.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(0, 0, 12 + src.scanProgress * 10, 0, Math.PI * 2);
        ctx.fill();
      }

      if (src.scanProgress > 0.02) {
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = spec.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, src.radius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * src.scanProgress);
        ctx.stroke();
      }

      if (src.mismatchFlash > 0 || src.blockedFlash > 0) {
        const flashAlpha = Math.max(src.mismatchFlash, src.blockedFlash);
        ctx.globalAlpha = flashAlpha;
        ctx.strokeStyle = src.blockedFlash > src.mismatchFlash ? '#ffb300' : '#ff4466';
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, src.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else {
      const scale = easeOutBack(Math.min(1, src.revealAnim || 1));
      const pulse = 1 + 0.08 * Math.sin(this.time * 3.5 + src.ambientPhase);
      ctx.scale(scale, scale);

      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, src.radius * 1.55 * pulse);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.32, spec.color);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, src.radius * 1.55 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = spec.color;
      ctx.shadowColor = spec.color;
      ctx.shadowBlur = src.isHeartCore ? 24 : 16;

      if (src.isHeartCore) {
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.lineTo(25, 0);
        ctx.lineTo(0, 34);
        ctx.lineTo(-25, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6 + this.time * 0.35;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * 11, Math.sin(a) * 11, 10, 4.5, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, src.isHeartCore ? 9 : 6.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.font = '700 11px "Cascadia Code", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#eafaf6';
      ctx.fillText(`✓ ${src.label}`, 0, src.radius + 16);
    }

    ctx.restore();
  }

  drawPredator(ctx, pred) {
    if (pred.visibility <= 0.02) return;

    ctx.save();
    ctx.translate(pred.x, pred.y);
    ctx.globalAlpha = pred.visibility;

    if (pred.state === 'warning' || pred.state === 'attacking') {
      const warnPulse = 0.55 + 0.45 * Math.sin(this.time * 14);
      const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, 52);
      aura.addColorStop(0, `rgba(255, 46, 147, ${0.45 * warnPulse})`);
      aura.addColorStop(1, 'rgba(255, 46, 147, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fill();

      const ratio = Math.max(0, pred.warningTimer / pred.warningDuration);
      ctx.strokeStyle = '#ff4466';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - ratio));
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(8, 12, 18, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    const eyeColor =
      pred.state === 'warning' || pred.state === 'attacking'
        ? '#ff3355'
        : pred.state === 'tracking'
        ? '#ff9d2e'
        : '#a6ff4d';

    const eyeOffsets = [-11, 11];
    const pupilShiftX = Math.cos(pred.gazeAngle) * 2.6;
    const pupilShiftY = Math.sin(pred.gazeAngle) * 2.0;

    for (const ex of eyeOffsets) {
      ctx.save();
      ctx.translate(ex, 0);
      ctx.fillStyle = eyeColor;
      ctx.shadowColor = eyeColor;
      ctx.shadowBlur = pred.state === 'warning' ? 16 : 9;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 5.5 * pred.eyeOpenness, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#070308';
      ctx.beginPath();
      ctx.ellipse(pupilShiftX, pupilShiftY, 1.8, 4.4 * pred.eyeOpenness, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (pred.state === 'warning' || pred.state === 'attacking') {
      ctx.font = '800 12px "Cascadia Code", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff6b86';
      ctx.fillText('! PAUSE SCAN !', 0, -28);
    }

    ctx.restore();
  }

  drawBolometerBeamAndReticle(ctx, bolometer) {
    const spec = SPECTRA[bolometer.activeSpectrum] || SPECTRA.cyan;
    const inRange =
      Math.hypot(bolometer.aimX - bolometer.originX, bolometer.aimY - bolometer.originY) <= bolometer.range;

    if (bolometer.pulseAlpha > 0.02) {
      ctx.save();
      ctx.strokeStyle = spec.color;
      ctx.globalAlpha = bolometer.pulseAlpha * 0.4;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bolometer.originX, bolometer.originY, bolometer.pulseRadius, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (bolometer.isScanning) {
      const dist = Math.hypot(bolometer.beamEndX - bolometer.originX, bolometer.beamEndY - bolometer.originY);

      ctx.save();
      const grad = ctx.createLinearGradient(
        bolometer.originX,
        bolometer.originY,
        bolometer.beamEndX,
        bolometer.beamEndY
      );
      grad.addColorStop(0, spec.glow);
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bolometer.originX, bolometer.originY);
      ctx.arc(
        bolometer.originX,
        bolometer.originY,
        dist,
        bolometer.aimAngle - bolometer.beamHalfAngle,
        bolometer.aimAngle + bolometer.beamHalfAngle
      );
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle =
        bolometer.feedbackState === 'mismatch'
          ? '#ff4466'
          : bolometer.beamBlocked
          ? '#ffb300'
          : spec.color;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = spec.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(bolometer.originX, bolometer.originY);
      ctx.lineTo(bolometer.beamEndX, bolometer.beamEndY);
      ctx.stroke();

      // Impact ring when blocked by solid obstacle
      if (bolometer.beamBlocked) {
        ctx.fillStyle = '#ffb300';
        ctx.beginPath();
        ctx.arc(bolometer.beamEndX, bolometer.beamEndY, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Reticle at aim cursor
    ctx.save();
    ctx.translate(bolometer.aimX, bolometer.aimY);

    const reticleColor =
      !inRange
        ? '#7d8f92'
        : bolometer.feedbackState === 'mismatch'
        ? '#ff4466'
        : bolometer.feedbackState === 'blocked' || bolometer.feedbackState === 'dormant'
        ? '#ffb300'
        : spec.color;

    ctx.strokeStyle = reticleColor;
    ctx.lineWidth = 2;
    ctx.shadowColor = reticleColor;
    ctx.shadowBlur = 10;

    ctx.save();
    ctx.rotate(this.time * (bolometer.isScanning ? 2.4 : 0.8));
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, bolometer.reticleRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const r = 10;
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(-4, 0);
    ctx.moveTo(4, 0);
    ctx.lineTo(r, 0);
    ctx.moveTo(0, -r);
    ctx.lineTo(0, -4);
    ctx.moveTo(0, 4);
    ctx.lineTo(0, r);
    ctx.stroke();

    if (bolometer.feedbackText) {
      ctx.shadowBlur = 0;
      ctx.font = '700 11px "Cascadia Code", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = reticleColor;
      ctx.fillText(bolometer.feedbackText, 0, -bolometer.reticleRadius - 10);
    } else if (!inRange) {
      ctx.shadowBlur = 0;
      ctx.font = '600 10px "Cascadia Code", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8aa1a3';
      ctx.fillText('OUT OF RANGE', 0, -bolometer.reticleRadius - 10);
    }

    ctx.restore();
  }

  drawPlayer(ctx, player, bolometer, gameState) {
    const spec = SPECTRA[bolometer.activeSpectrum] || SPECTRA.cyan;
    const bob = Math.sin(player.idlePhase) * 3;
    const jump = Math.sin(player.victoryCelebration * Math.PI * 4) * (player.victoryCelebration > 0 ? 12 : 0);
    const flinch = player.dangerReaction > 0 ? Math.sin(this.time * 40) * 3 * player.dangerReaction : 0;

    ctx.save();
    ctx.translate(player.x + flinch, player.y + bob - Math.abs(jump));

    ctx.strokeStyle = '#335f63';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(-22, 34);
    ctx.moveTo(0, -24);
    ctx.lineTo(22, 34);
    ctx.stroke();

    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-26, 8, 13, 0.2, Math.PI * 1.65);
    ctx.stroke();

    ctx.fillStyle = '#0d2e32';
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = spec.color;
    ctx.shadowBlur = player.switchFlash > 0 ? 22 : 10;
    ctx.beginPath();
    ctx.ellipse(-4, 4, 24, 15, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(18, -4, 14, 11, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(21, -6);
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#041214';
    ctx.beginPath();
    ctx.arc(Math.cos(bolometer.aimAngle) * 2.2, Math.sin(bolometer.aimAngle) * 2.2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (!gameState.playerTravelingToExit) {
      ctx.save();
      ctx.translate(bolometer.originX - player.x, bolometer.originY - player.y);
      ctx.rotate(bolometer.aimAngle);
      const recoil = -player.scanRecoil * 5;
      ctx.fillStyle = '#1b3f45';
      ctx.strokeStyle = spec.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-10 + recoil, -8, 28, 16, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = spec.color;
      ctx.beginPath();
      ctx.arc(18 + recoil, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  drawBalanceBeamAndCrystal(ctx, beam, crystal) {
    ctx.save();
    ctx.translate(beam.x, beam.y);

    ctx.fillStyle = '#14383e';
    ctx.strokeStyle = '#38b2ac';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, 36);
    ctx.lineTo(0, 4);
    ctx.lineTo(16, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(beam.angle);

    const beamGrad = ctx.createLinearGradient(-beam.halfLength, 0, beam.halfLength, 0);
    beamGrad.addColorStop(0, '#ff4466');
    beamGrad.addColorStop(0.22, '#1f5b63');
    beamGrad.addColorStop(0.5, '#39ff7a');
    beamGrad.addColorStop(0.78, '#1f5b63');
    beamGrad.addColorStop(1, '#ff4466');

    ctx.fillStyle = beamGrad;
    ctx.strokeStyle = '#8ef5ec';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-beam.halfLength, -5, beam.halfLength * 2, 10, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -7, 4, 14);

    const cx = crystal.position * (beam.halfLength - 14);
    const cy = -crystal.radius - 5 + crystal.fallY;
    const shakeX = crystal.warningLevel > 0 ? Math.sin(this.time * 48) * 3.5 * crystal.warningLevel : 0;
    const wobbleRot = Math.sin(crystal.wobblePhase) * 0.14 * crystal.wobbleAmount + crystal.fallRotation;

    ctx.save();
    ctx.translate(cx + shakeX, cy);
    ctx.rotate(wobbleRot);

    const crystalColor =
      crystal.warningLevel > 0.35
        ? '#ff4d6d'
        : crystal.stabilizeGlow > 0.5
        ? '#39ff7a'
        : '#00f0ff';

    ctx.shadowColor = crystalColor;
    ctx.shadowBlur = 14 + crystal.stabilizeGlow * 10;
    ctx.fillStyle = crystalColor;

    ctx.beginPath();
    ctx.moveTo(0, -crystal.radius);
    ctx.lineTo(crystal.radius * 0.72, 0);
    ctx.lineTo(0, crystal.radius);
    ctx.lineTo(-crystal.radius * 0.72, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.moveTo(0, -crystal.radius + 3);
    ctx.lineTo(crystal.radius * 0.35, -2);
    ctx.lineTo(0, 2);
    ctx.lineTo(-crystal.radius * 0.35, -2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    ctx.restore();
    ctx.restore();
  }
}
