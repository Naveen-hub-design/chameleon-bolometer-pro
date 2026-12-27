export function createHeatSource({
  id,
  x,
  y,
  radius = 34,
  spectrum = 'cyan',
  heatIntensity = 0.85,
  label = 'Thermal Node',
  hint = '',
  visibilityPattern = 'steady', // 'steady' | 'temporary' | 'phasing'
  activeDuration = 5.5,
  dormantDuration = 2.5,
  phaseOffset = 0,
  stage = 1, // Stage 2 sources unlock after all Stage 1 sources are mapped (e.g. Chameleon Heart)
  isHeartCore = false,
} = {}) {
  return {
    id,
    x,
    y,
    radius,
    spectrum,
    heatIntensity,
    label,
    hint,
    visibilityPattern,
    activeDuration: Number.isFinite(activeDuration) && activeDuration > 0 ? activeDuration : 5.5,
    dormantDuration: Number.isFinite(dormantDuration) && dormantDuration > 0 ? dormantDuration : 2.5,
    phaseOffset,
    stage,
    isHeartCore,
    lockedByStage: stage > 1,
    isActiveWindow: true,
    windowProgress: 1, // 0..1 remaining fraction when active
    discovered: false,
    scanProgress: 0,
    revealAnim: 0,
    mismatchFlash: 0,
    blockedFlash: 0,
    ambientPhase: Math.random() * Math.PI * 2,
    isIlluminated: false,
  };
}
