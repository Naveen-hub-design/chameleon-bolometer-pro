export function createBalanceBeam({
  x = 640,
  y = 610,
  halfLength = 155,
  maxAngle = 0.48,
  angle = 0,
  angularVelocity = 0,
  tiltControlAccel = 6.0,
  angularDamping = 9.0,
  gravityStrength = 2.0,
  linearDamping = 1.9,
  gustStrength = 0.14,
} = {}) {
  return {
    x,
    y,
    halfLength: Number.isFinite(halfLength) && halfLength > 0 ? Math.max(20, halfLength) : 155,
    maxAngle: Number.isFinite(maxAngle) && maxAngle > 0 ? Math.max(0.05, maxAngle) : 0.48,
    angle,
    angularVelocity,
    tiltControlAccel,
    angularDamping,
    gravityStrength,
    linearDamping,
    gustStrength,
    gustTimer: 0,
    currentGust: 0,
  };
}
