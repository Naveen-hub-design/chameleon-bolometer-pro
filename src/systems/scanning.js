import { isSpectrumMatch } from './pigmentSystem.js';

export function distanceBetween(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function aimBolometer(bolometer, worldX, worldY) {
  if (!bolometer || !Number.isFinite(worldX) || !Number.isFinite(worldY)) {
    return;
  }
  bolometer.aimX = worldX;
  bolometer.aimY = worldY;
  bolometer.aimAngle = Math.atan2(worldY - bolometer.originY, worldX - bolometer.originX);
}

export function isPointInRange(bolometer, x, y) {
  return distanceBetween(bolometer.originX, bolometer.originY, x, y) <= bolometer.range;
}

export function isTargetHitByReticle(bolometer, heatSource) {
  if (!isPointInRange(bolometer, bolometer.aimX, bolometer.aimY)) {
    return false;
  }
  if (!isPointInRange(bolometer, heatSource.x, heatSource.y)) {
    return false;
  }
  const aimToTarget = distanceBetween(bolometer.aimX, bolometer.aimY, heatSource.x, heatSource.y);
  return aimToTarget <= bolometer.reticleRadius + heatSource.radius;
}

/**
 * Liang-Barsky segment vs AABB intersection test.
 * Returns { t, x, y } for the entry intersection in [0, 1], or null if clear.
 */
export function segmentIntersectsRect(x1, y1, x2, y2, rect) {
  if (!rect || rect.w <= 0 || rect.h <= 0) {
    return null;
  }
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;

  const p = [-dx, dx, -dy, dy];
  const q = [
    x1 - rect.x,
    rect.x + rect.w - x1,
    y1 - rect.y,
    rect.y + rect.h - y1,
  ];

  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return null;
    } else {
      const r = q[i] / p[i];
      if (p[i] < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }

  if (t0 > t1) return null;
  return {
    t: t0,
    x: x1 + t0 * dx,
    y: y1 + t0 * dy,
  };
}

export function findBlockingObstacle(x1, y1, x2, y2, obstacles = []) {
  let closest = null;
  let minT = Infinity;

  for (const obs of obstacles) {
    const hit = segmentIntersectsRect(x1, y1, x2, y2, obs);
    if (hit && hit.t < minT && hit.t > 0.005 && hit.t < 0.995) {
      minT = hit.t;
      closest = { obstacle: obs, ...hit };
    }
  }
  return closest;
}

export function updateObstacles(obstacles = [], elapsedTime = 0, paused = false) {
  if (paused) return;
  for (const obs of obstacles) {
    if (obs.type === 'moving_vine') {
      const speed = obs.speed || 1.2;
      const phase = obs.phase || 0;
      obs.x = obs.baseX + Math.sin(elapsedTime * speed + phase) * (obs.ampX || 0);
      obs.y = obs.baseY + Math.cos(elapsedTime * speed + phase) * (obs.ampY || 0);
    }
  }
}

export function countDiscovered(heatSources) {
  let count = 0;
  for (const source of heatSources) {
    if (source.discovered) count += 1;
  }
  return count;
}

export function allHeatSourcesDiscovered(heatSources) {
  return heatSources.length > 0 && countDiscovered(heatSources) === heatSources.length;
}

export function allStageOneDiscovered(heatSources) {
  const stageOne = heatSources.filter((s) => (s.stage || 1) === 1);
  return stageOne.length > 0 && stageOne.every((s) => s.discovered);
}

export function updateHeatSourcePhases(heatSources, elapsedTime = 0) {
  const stageTwoReady = allStageOneDiscovered(heatSources);
  for (const source of heatSources) {
    source.lockedByStage = (source.stage || 1) > 1 && !stageTwoReady;

    if (source.discovered || source.visibilityPattern === 'steady') {
      source.isActiveWindow = true;
      source.windowProgress = 1;
      continue;
    }

    const activeDur = source.activeDuration || 5.5;
    const dormantDur = source.dormantDuration || 2.5;
    const cycle = activeDur + dormantDur;
    const t = ((elapsedTime + (source.phaseOffset || 0)) % cycle + cycle) % cycle;

    if (t < activeDur) {
      source.isActiveWindow = true;
      source.windowProgress = 1 - t / activeDur;
    } else {
      source.isActiveWindow = false;
      source.windowProgress = 0;
    }
  }
}

export function updateScanning(
  bolometer,
  heatSources,
  dt,
  { isScanning = false, paused = false, obstacles = [], elapsedTime = 0 } = {}
) {
  if (paused) {
    return { event: 'paused', target: null };
  }

  updateHeatSourcePhases(heatSources, elapsedTime);

  bolometer.isScanning = Boolean(isScanning);
  if (bolometer.spectrumTransition > 0) {
    bolometer.spectrumTransition = Math.max(0, bolometer.spectrumTransition - dt * 3.5);
  }
  if (bolometer.feedbackTimer > 0) {
    bolometer.feedbackTimer = Math.max(0, bolometer.feedbackTimer - dt);
    if (bolometer.feedbackTimer === 0) {
      bolometer.feedbackState = 'idle';
      bolometer.feedbackText = '';
    }
  }

  // Compute beam ray endpoint clipped by range and obstacles
  const aimDist = distanceBetween(bolometer.originX, bolometer.originY, bolometer.aimX, bolometer.aimY);
  const clampedDist = Math.min(bolometer.range, aimDist);
  const rayEndX = bolometer.originX + Math.cos(bolometer.aimAngle) * clampedDist;
  const rayEndY = bolometer.originY + Math.sin(bolometer.aimAngle) * clampedDist;
  const rayBlock = bolometer.isScanning
    ? findBlockingObstacle(bolometer.originX, bolometer.originY, rayEndX, rayEndY, obstacles)
    : null;

  if (rayBlock) {
    bolometer.beamEndX = rayBlock.x;
    bolometer.beamEndY = rayBlock.y;
    bolometer.beamBlocked = true;
  } else {
    bolometer.beamEndX = rayEndX;
    bolometer.beamEndY = rayEndY;
    bolometer.beamBlocked = false;
  }

  // Animate scan pulse when actively scanning
  if (bolometer.isScanning) {
    bolometer.pulseTimer += dt;
    bolometer.pulseRadius = (bolometer.pulseTimer * 260) % bolometer.range;
    bolometer.pulseAlpha = Math.max(0, 1 - bolometer.pulseRadius / bolometer.range);
  } else {
    bolometer.pulseAlpha = Math.max(0, bolometer.pulseAlpha - dt * 3.0);
  }

  let matchedUndiscovered = null;
  let mismatchedTarget = null;
  let blockedTarget = null;
  let dormantTarget = null;
  let minHitDist = Infinity;

  for (const source of heatSources) {
    source.isIlluminated = false;
    source.ambientPhase += dt * 2.2;
    if (source.mismatchFlash > 0) {
      source.mismatchFlash = Math.max(0, source.mismatchFlash - dt * 2.4);
    }
    if (source.blockedFlash > 0) {
      source.blockedFlash = Math.max(0, source.blockedFlash - dt * 2.4);
    }
    if (source.discovered && source.revealAnim < 1) {
      source.revealAnim = Math.min(1, source.revealAnim + dt * 2.2);
    }

    if (source.discovered || source.lockedByStage) continue;

    if (!bolometer.isScanning) {
      if (source.scanProgress > 0) {
        source.scanProgress = Math.max(0, source.scanProgress - dt * 0.45);
      }
      continue;
    }

    if (isTargetHitByReticle(bolometer, source)) {
      const dist = distanceBetween(bolometer.aimX, bolometer.aimY, source.x, source.y);
      if (dist < minHitDist) {
        minHitDist = dist;
        matchedUndiscovered = null;
        mismatchedTarget = null;
        blockedTarget = null;
        dormantTarget = null;

        const targetBlocked = findBlockingObstacle(
          bolometer.originX,
          bolometer.originY,
          source.x,
          source.y,
          obstacles
        );

        if (targetBlocked) {
          blockedTarget = { source, hit: targetBlocked };
        } else if (!source.isActiveWindow) {
          dormantTarget = source;
        } else if (isSpectrumMatch(bolometer, source)) {
          matchedUndiscovered = source;
        } else {
          mismatchedTarget = source;
        }
      }
    } else if (source.scanProgress > 0) {
      source.scanProgress = Math.max(0, source.scanProgress - dt * 0.35);
    }
  }

  if (!bolometer.isScanning) {
    return { event: 'idle', target: null };
  }

  if (!isPointInRange(bolometer, bolometer.aimX, bolometer.aimY)) {
    bolometer.feedbackState = 'out_of_range';
    bolometer.feedbackTimer = 0.25;
    bolometer.feedbackText = 'OUT OF RANGE';
    return { event: 'out_of_range', target: null };
  }

  if (blockedTarget) {
    blockedTarget.source.blockedFlash = 1;
    bolometer.feedbackState = 'blocked';
    bolometer.feedbackTimer = 0.35;
    bolometer.feedbackText = 'OBSTACLE BLOCKING';
    return {
      event: 'blocked',
      target: blockedTarget.source,
      hitPoint: { x: blockedTarget.hit.x, y: blockedTarget.hit.y },
    };
  }

  if (dormantTarget) {
    bolometer.feedbackState = 'dormant';
    bolometer.feedbackTimer = 0.35;
    bolometer.feedbackText = 'SIGNATURE COOLING';
    return { event: 'dormant', target: dormantTarget };
  }

  if (mismatchedTarget) {
    mismatchedTarget.mismatchFlash = 1;
    bolometer.feedbackState = 'mismatch';
    bolometer.feedbackTimer = 0.45;
    bolometer.feedbackText = 'WRONG SPECTRUM';
    return { event: 'mismatch', target: mismatchedTarget };
  }

  if (matchedUndiscovered) {
    matchedUndiscovered.isIlluminated = true;
    const lockSpeed = 1.45 + matchedUndiscovered.heatIntensity * 0.45;
    matchedUndiscovered.scanProgress = Math.min(1, matchedUndiscovered.scanProgress + dt * lockSpeed);

    if (matchedUndiscovered.scanProgress >= 1) {
      matchedUndiscovered.discovered = true;
      matchedUndiscovered.revealAnim = 0.01;
      bolometer.feedbackState = 'success';
      bolometer.feedbackTimer = 0.9;
      bolometer.feedbackText = `${matchedUndiscovered.label.toUpperCase()} MAPPED`;
      return { event: 'discovered', target: matchedUndiscovered };
    }

    bolometer.feedbackState = 'locking';
    bolometer.feedbackTimer = 0.15;
    bolometer.feedbackText = 'RESONANCE LOCK...';
    return { event: 'locking', target: matchedUndiscovered };
  }

  if (rayBlock) {
    bolometer.feedbackState = 'blocked';
    bolometer.feedbackTimer = 0.2;
    bolometer.feedbackText = 'BEAM BLOCKED';
    return { event: 'blocked_empty', target: null, hitPoint: { x: rayBlock.x, y: rayBlock.y } };
  }

  return { event: 'scanning_empty', target: null };
}
