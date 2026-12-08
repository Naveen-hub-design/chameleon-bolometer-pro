export function createPlayer(x = 640, y = 555) {
  return {
    x,
    y,
    startX: x,
    startY: y,
    targetX: x,
    targetY: y,
    activeZoneIndex: 0,
    idlePhase: 0,
    scanRecoil: 0,
    switchFlash: 0,
    dangerReaction: 0,
    victoryCelebration: 0,
    facing: 1,
    eyeAngle: 0,
    tailCurl: 0,
  };
}
