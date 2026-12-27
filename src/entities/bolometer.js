export function createBolometer({
  originX = 640,
  originY = 515,
  range = 660,
  beamHalfAngle = 0.14,
  reticleRadius = 38,
  activeSpectrum = 'cyan',
} = {}) {
  return {
    originX,
    originY,
    aimX: originX,
    aimY: originY - 180,
    aimAngle: -Math.PI / 2,
    range: Number.isFinite(range) && range > 0 ? range : 660,
    beamHalfAngle,
    reticleRadius: Number.isFinite(reticleRadius) && reticleRadius > 0 ? reticleRadius : 38,
    activeSpectrum,
    isScanning: false,
    beamEndX: originX,
    beamEndY: originY - 180,
    beamBlocked: false,
    pulseRadius: 0,
    pulseAlpha: 0,
    pulseTimer: 0,
    spectrumTransition: 0,
    feedbackState: 'idle', // 'idle' | 'locking' | 'success' | 'mismatch' | 'out_of_range' | 'blocked' | 'dormant'
    feedbackTimer: 0,
    feedbackText: '',
  };
}
