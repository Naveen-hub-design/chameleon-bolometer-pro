import { GAME_STATES } from './config.js';

export function createInitialGameState() {
  return {
    screen: GAME_STATES.MAIN_MENU,
    currentLevelId: 1,
    elapsedTime: 0,
    remainingTime: null,
    failureReason: '',
    heartActivated: false,
    exitUnlocked: false,
    exitProgress: 0,
    playerTravelingToExit: false,
    cameraTransition: 1, // 1 -> 0 smooth level entry fade/zoom
    victoryTimer: 0,
    dangerMeter: 0,
    lastFeedback: null,
    guidanceMessage: '',
    stats: {
      scansSucceeded: 0,
      scansFailed: 0,
      minStability: 100,
    },
  };
}
