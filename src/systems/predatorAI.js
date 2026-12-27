/** Advances camouflage predator state machine, gaze tracking, and danger meter. */
export function updatePredators(
  predators,
  gameState,
  {
    isScanning = false,
    aimX = 640,
    aimY = 360,
    elapsedTime = 0,
    activityMultiplier = 1.0,
    dangerRateMultiplier = 1.0,
    paused = false,
  } = {},
  dt = 0.016
) {
  const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;
  if (paused || safeDt === 0 || !Array.isArray(predators) || !gameState) {
    return { warningTriggered: false, attackTriggered: false, dangerFull: false };
  }

  let warningTriggered = false;
  let attackTriggered = false;
  let anyActiveThreat = false;

  // Time escalation: predators become steadily more attentive over a run (capped fairly)
  const timeEscalation = 1 + Math.min(0.65, elapsedTime / 90);
  const effectiveSpeed = activityMultiplier * timeEscalation;

  for (const p of predators) {
    p.phase += dt * (1.4 + p.sensitivity * 0.5);
    p.x = p.anchorX + Math.sin(p.phase) * p.patrolRadius;
    p.y = p.anchorY + Math.cos(p.phase * 0.7) * (p.patrolRadius * 0.45);
    p.gazeAngle = Math.atan2(aimY - p.y, aimX - p.x);

    if (p.attackPulse > 0) {
      p.attackPulse = Math.max(0, p.attackPulse - dt * 2.2);
    }

    switch (p.state) {
      case 'hidden': {
        p.visibility = Math.max(0, p.visibility - dt * 1.4);
        p.eyeOpenness = Math.max(0.04, p.eyeOpenness - dt * 1.8);
        const scanWakeBoost = isScanning ? 1.75 : 0.75;
        p.cooldownTimer -= dt * effectiveSpeed * scanWakeBoost;
        if (p.cooldownTimer <= 0) {
          p.state = 'peeking';
          p.suspicion = 0.15;
        }
        break;
      }

      case 'peeking': {
        p.visibility = Math.min(0.6, p.visibility + dt * 1.2);
        p.eyeOpenness = Math.min(0.55, p.eyeOpenness + dt * 1.4);
        if (isScanning) {
          p.suspicion += dt * 0.36 * p.sensitivity * effectiveSpeed;
        } else {
          p.suspicion -= dt * 0.32;
        }

        if (p.suspicion >= 0.55) {
          p.state = 'tracking';
        } else if (p.suspicion <= 0) {
          p.state = 'retreating';
        }
        break;
      }

      case 'tracking': {
        p.visibility = Math.min(0.9, p.visibility + dt * 1.5);
        p.eyeOpenness = Math.min(0.88, p.eyeOpenness + dt * 1.8);
        if (isScanning) {
          p.suspicion += dt * 0.38 * p.aggressionRate * effectiveSpeed;
        } else {
          // Stopping scan lets the predator lose lock cleanly
          p.suspicion -= dt * 0.55;
        }

        if (p.suspicion >= 1.0) {
          p.state = 'warning';
          p.warningTimer = p.warningDuration;
          warningTriggered = true;
        } else if (p.suspicion <= 0.2) {
          p.state = 'retreating';
        }
        break;
      }

      case 'warning': {
        anyActiveThreat = true;
        p.visibility = 1;
        p.eyeOpenness = 1;
        if (isScanning) {
          p.warningTimer -= dt;
          gameState.dangerMeter = Math.min(
            100,
            gameState.dangerMeter + dt * 15 * p.aggressionRate * dangerRateMultiplier
          );
        } else {
          // Player heeded warning and paused scanning -> predator cools down fairly
          p.suspicion -= dt * 0.95;
          p.warningTimer = Math.min(p.warningDuration, p.warningTimer + dt * 0.35);
          if (p.suspicion <= 0.45) {
            p.state = 'retreating';
          }
        }

        if (p.warningTimer <= 0) {
          p.state = 'attacking';
          p.attackPulse = 1;
          gameState.dangerMeter = Math.min(
            100,
            gameState.dangerMeter + 24 * p.aggressionRate * dangerRateMultiplier
          );
          attackTriggered = true;
        }
        break;
      }

      case 'attacking': {
        anyActiveThreat = true;
        p.visibility = 1;
        p.eyeOpenness = 1;
        if (p.attackPulse <= 0.25) {
          p.state = 'retreating';
        }
        break;
      }

      case 'retreating': {
        p.visibility = Math.max(0, p.visibility - dt * 1.5);
        p.eyeOpenness = Math.max(0.05, p.eyeOpenness - dt * 2.0);
        p.suspicion = Math.max(0, p.suspicion - dt * 0.8);
        if (p.visibility <= 0.02) {
          p.state = 'hidden';
          p.cooldownTimer = 3.2 + Math.random() * 2.5;
        }
        break;
      }

      default:
        p.state = 'hidden';
        break;
    }
  }

  // Fair danger recovery when no predator is warning/attacking
  if (!anyActiveThreat && gameState.dangerMeter > 0) {
    const decayRate = isScanning ? 4.5 : 11.5;
    gameState.dangerMeter = Math.max(0, gameState.dangerMeter - dt * decayRate);
  }

  const dangerFull = gameState.dangerMeter >= 100;
  return {
    warningTriggered,
    attackTriggered,
    dangerFull,
  };
}
