export function createCrystal({
  radius = 18,
  position = 0,
  velocity = 0,
} = {}) {
  return {
    radius,
    position, // normalized -1 (left edge) to +1 (right edge)
    velocity, // normalized units/sec
    wobblePhase: 0,
    wobbleAmount: 0,
    warningLevel: 0, // 0..1
    fallen: false,
    fallY: 0,
    fallVy: 0,
    fallRotation: 0,
    stabilizeGlow: 0,
    shatterParticlesSpawned: false,
  };
}
