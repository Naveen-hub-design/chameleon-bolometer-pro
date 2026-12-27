export function createPredator({
  id,
  x,
  y,
  patrolRadius = 18,
  sensitivity = 1.0,
  aggressionRate = 1.0,
  warningDuration = 2.5,
  initialDelay = 3.0,
} = {}) {
  return {
    id,
    anchorX: x,
    anchorY: y,
    x,
    y,
    patrolRadius,
    sensitivity,
    aggressionRate,
    warningDuration: Number.isFinite(warningDuration) && warningDuration > 0 ? warningDuration : 2.5,
    cooldownTimer: Number.isFinite(initialDelay) && initialDelay >= 0 ? initialDelay : 3.0,
    state: 'hidden', // 'hidden' | 'peeking' | 'tracking' | 'warning' | 'attacking' | 'retreating'
    visibility: 0, // 0 (camouflaged) -> 1 (fully open)
    eyeOpenness: 0.05,
    gazeAngle: Math.PI / 2,
    suspicion: 0, // 0..1 triggers tracking -> warning
    warningTimer: 0,
    attackPulse: 0,
    phase: Math.random() * Math.PI * 2,
  };
}
