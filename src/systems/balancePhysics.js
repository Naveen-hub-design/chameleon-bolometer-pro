/** Computes normalized crystal stability percentage (0-100). */
export function computeStabilityPercent(crystal) {
  if (!crystal || crystal.fallen) return 0;
  const distPenalty = Math.abs(crystal.position) * 85;
  const speedPenalty = Math.min(25, Math.abs(crystal.velocity) * 18);
  return Math.max(0, Math.min(100, Math.round(100 - distPenalty - speedPenalty)));
}

export function updateBalancePhysics(beam, crystal, inputDir = 0, dt = 0.016, { paused = false } = {}) {
  if (!beam || !crystal) {
    return { stability: 0, warning: false, fallen: false };
  }
  if (paused) {
    return {
      stability: computeStabilityPercent(crystal),
      warning: crystal.warningLevel > 0.25,
      fallen: crystal.fallen,
    };
  }

  if (crystal.fallen) {
    crystal.fallVy += 980 * dt;
    crystal.fallY += crystal.fallVy * dt;
    crystal.fallRotation += (crystal.position >= 0 ? 3.2 : -3.2) * dt;
    return {
      stability: 0,
      warning: true,
      fallen: true,
    };
  }

  const clampedInput = Math.max(-1, Math.min(1, inputDir));

  // Beam angular physics
  beam.angularVelocity += clampedInput * beam.tiltControlAccel * dt;
  beam.angularVelocity *= Math.exp(-beam.angularDamping * dt);
  beam.angle += beam.angularVelocity * dt;

  if (beam.angle > beam.maxAngle) {
    beam.angle = beam.maxAngle;
    if (beam.angularVelocity > 0) beam.angularVelocity = 0;
  } else if (beam.angle < -beam.maxAngle) {
    beam.angle = -beam.maxAngle;
    if (beam.angularVelocity < 0) beam.angularVelocity = 0;
  }

  // Gentle organic canopy air current so balancing stays engaging
  beam.gustTimer += dt;
  const gustWave = Math.sin(beam.gustTimer * 1.15) * 0.65 + Math.cos(beam.gustTimer * 2.3) * 0.35;
  beam.currentGust = gustWave * beam.gustStrength;

  // Crystal sliding physics along beam
  const gravityAccel = Math.sin(beam.angle) * beam.gravityStrength;
  const dragAccel = -crystal.velocity * beam.linearDamping;
  const totalAccel = gravityAccel + beam.currentGust + dragAccel;

  crystal.velocity += totalAccel * dt;
  crystal.position += crystal.velocity * dt;

  // Visual wobble & stabilization feedback
  crystal.wobblePhase += dt * (4.5 + Math.abs(crystal.velocity) * 6);
  crystal.wobbleAmount = Math.min(1, Math.abs(crystal.position) * 0.7 + Math.abs(crystal.velocity) * 0.45);

  const absPos = Math.abs(crystal.position);
  if (absPos > 0.62) {
    crystal.warningLevel = Math.min(1, (absPos - 0.62) / 0.38);
  } else {
    crystal.warningLevel = Math.max(0, crystal.warningLevel - dt * 3);
  }

  if (absPos < 0.22 && Math.abs(crystal.velocity) < 0.16) {
    crystal.stabilizeGlow = Math.min(1, crystal.stabilizeGlow + dt * 2.5);
  } else {
    crystal.stabilizeGlow = Math.max(0, crystal.stabilizeGlow - dt * 2.0);
  }

  if (absPos >= 1) {
    crystal.position = Math.sign(crystal.position);
    crystal.fallen = true;
    crystal.fallY = 0;
    crystal.fallVy = 70;
    return {
      stability: 0,
      warning: true,
      fallen: true,
      justFell: true,
    };
  }

  return {
    stability: computeStabilityPercent(crystal),
    warning: crystal.warningLevel > 0.1,
    fallen: false,
    justFell: false,
  };
}
