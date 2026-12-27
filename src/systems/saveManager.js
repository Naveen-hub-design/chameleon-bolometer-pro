import { SAVE_STORAGE_KEY, TOTAL_LEVELS } from '../config.js';

export function createDefaultSaveData() {
  return {
    unlockedLevel: 1,
    completedLevels: [],
    bestTimes: {},
    campaignStats: {
      totalScans: 0,
      bestMinStability: {},
    },
    settings: {
      soundEnabled: true,
      volume: 0.75,
    },
  };
}

function getDefaultStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore restricted storage errors
  }
  return null;
}

/** Loads campaign progress and audio settings from storage with safe fallback. */
export function loadProgress(storage = getDefaultStorage()) {
  const fallback = createDefaultSaveData();
  if (!storage) return fallback;

  try {
    const raw = storage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      unlockedLevel: Math.max(1, Number(parsed.unlockedLevel) || 1),
      completedLevels: Array.isArray(parsed.completedLevels)
        ? [...new Set(parsed.completedLevels)].filter(
            (id) => Number.isInteger(id) && id >= 1 && id <= TOTAL_LEVELS
          )
        : [],
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? { ...parsed.bestTimes } : {},
      campaignStats: {
        totalScans: Number(parsed.campaignStats?.totalScans) || 0,
        bestMinStability:
          parsed.campaignStats?.bestMinStability && typeof parsed.campaignStats.bestMinStability === 'object'
            ? { ...parsed.campaignStats.bestMinStability }
            : {},
      },
      settings: {
        soundEnabled: parsed.settings?.soundEnabled !== false,
        volume:
          typeof parsed.settings?.volume === 'number'
            ? Math.max(0, Math.min(1, parsed.settings.volume))
            : 0.75,
      },
    };
  } catch {
    return fallback;
  }
}

export function saveProgress(data, storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function resetProgress(storage = getDefaultStorage()) {
  const fresh = createDefaultSaveData();
  saveProgress(fresh, storage);
  return fresh;
}
