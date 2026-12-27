import { TOTAL_LEVELS } from '../config.js';
import { loadProgress, saveProgress } from './saveManager.js';

export { TOTAL_LEVELS };

/** Returns true when the given 1-based level ID is unlocked. */
export function isLevelUnlocked(saveData, levelId) {
  if (!Number.isInteger(levelId) || levelId < 1 || levelId > TOTAL_LEVELS) {
    return false;
  }
  return levelId <= (saveData?.unlockedLevel || 1);
}

export function isLevelCompleted(saveData, levelId) {
  return Array.isArray(saveData?.completedLevels) && saveData.completedLevels.includes(levelId);
}

export function completeLevelProgress(
  saveData,
  levelId,
  elapsedTime,
  storageOrOptions,
  maybeStats
) {
  // Support both completeLevelProgress(save, id, time, storage) and completeLevelProgress(save, id, time, storage, stats)
  const storage = storageOrOptions;
  const runStats = maybeStats || {};

  const next = {
    unlockedLevel: Math.max(saveData.unlockedLevel || 1, Math.min(TOTAL_LEVELS, levelId + 1)),
    completedLevels: Array.isArray(saveData.completedLevels) ? [...saveData.completedLevels] : [],
    bestTimes: { ...(saveData.bestTimes || {}) },
    campaignStats: {
      totalScans: (saveData.campaignStats?.totalScans || 0) + (runStats.scansSucceeded || 0),
      bestMinStability: { ...(saveData.campaignStats?.bestMinStability || {}) },
    },
    settings: { ...(saveData.settings || { soundEnabled: true, volume: 0.75 }) },
  };

  if (!next.completedLevels.includes(levelId)) {
    next.completedLevels.push(levelId);
  }

  const prevBest = next.bestTimes[levelId];
  if (
    Number.isFinite(elapsedTime) &&
    elapsedTime >= 0 &&
    (typeof prevBest !== 'number' || elapsedTime < prevBest)
  ) {
    next.bestTimes[levelId] = Number(elapsedTime.toFixed(2));
  }

  if (typeof runStats.minStability === 'number') {
    const prevStab = next.campaignStats.bestMinStability[levelId];
    if (typeof prevStab !== 'number' || runStats.minStability > prevStab) {
      next.campaignStats.bestMinStability[levelId] = Math.round(runStats.minStability);
    }
  }

  saveProgress(next, storage);
  return {
    saveData: next,
    isCampaignComplete: levelId >= TOTAL_LEVELS,
  };
}

export function updateSettingsProgress(saveData, settingsPatch, storage) {
  const next = {
    ...saveData,
    settings: {
      ...saveData.settings,
      ...settingsPatch,
    },
  };
  saveProgress(next, storage);
  return next;
}

export function getInitialProgression(storage) {
  return loadProgress(storage);
}
