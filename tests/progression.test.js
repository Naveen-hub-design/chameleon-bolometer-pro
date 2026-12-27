import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOTAL_LEVELS,
  getInitialProgression,
  completeLevelProgress,
  isLevelUnlocked,
  isLevelCompleted,
  updateSettingsProgress,
} from '../src/systems/progression.js';
import { resetProgress } from '../src/systems/saveManager.js';
import { LEVELS, buildLevelInstance } from '../src/levels/levelData.js';
import { distanceBetween, findBlockingObstacle, updateObstacles } from '../src/systems/scanning.js';

function createMockStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

test('all five level definitions are valid and every heat source is reachable from at least one scanning zone', () => {
  assert.equal(TOTAL_LEVELS, 5);
  assert.equal(LEVELS.length, 5);

  const expectedCounts = [3, 5, 6, 7, 7];

  for (let i = 0; i < LEVELS.length; i++) {
    const levelId = i + 1;
    const instance = buildLevelInstance(levelId);
    assert.equal(instance.config.id, levelId);
    assert.equal(instance.heatSources.length, expectedCounts[i]);
    assert.ok(instance.scanningZones.length >= 1);
    assert.ok(instance.predators.length >= 1);

    for (const src of instance.heatSources) {
      let hasClearShot = false;
      for (const zone of instance.scanningZones) {
        const originX = zone.x;
        const originY = zone.y - 40;
        if (distanceBetween(originX, originY, src.x, src.y) > instance.bolometer.range) {
          continue;
        }
        // Sample across 24 phases of moving vine oscillation to confirm a clear timing window exists
        for (let step = 0; step < 24; step++) {
          const obsCopy = instance.obstacles.map((o) => ({ ...o }));
          updateObstacles(obsCopy, step * 0.25, false);
          if (!findBlockingObstacle(originX, originY, src.x, src.y, obsCopy)) {
            hasClearShot = true;
            break;
          }
        }
        if (hasClearShot) break;
      }
      assert.equal(
        hasClearShot,
        true,
        `Level ${levelId} heat source ${src.id} must be reachable without permanent obstacle block`
      );
    }
  }
});

test('progression unlocks levels sequentially 1 through 5 and persists to storage', () => {
  const storage = createMockStorage();
  let saveData = getInitialProgression(storage);

  assert.equal(isLevelUnlocked(saveData, 1), true);
  for (let lvl = 2; lvl <= 5; lvl++) {
    assert.equal(isLevelUnlocked(saveData, lvl), false);
  }

  for (let lvl = 1; lvl <= 4; lvl++) {
    const res = completeLevelProgress(saveData, lvl, 35 + lvl * 5, storage, {
      scansSucceeded: lvl + 2,
      minStability: 90 - lvl * 3,
    });
    saveData = res.saveData;
    assert.equal(res.isCampaignComplete, false);
    assert.equal(isLevelUnlocked(saveData, lvl + 1), true);
    assert.equal(isLevelCompleted(saveData, lvl), true);
  }

  const reloaded = getInitialProgression(storage);
  assert.equal(isLevelUnlocked(reloaded, 5), true);
  assert.equal(reloaded.completedLevels.length, 4);

  const finalRes = completeLevelProgress(reloaded, 5, 88.4, storage, {
    scansSucceeded: 7,
    minStability: 78,
  });
  assert.equal(finalRes.isCampaignComplete, true);
  assert.equal(isLevelCompleted(finalRes.saveData, 5), true);
  assert.equal(finalRes.saveData.bestTimes[5], 88.4);
  assert.equal(finalRes.saveData.campaignStats.bestMinStability[5], 78);
});

test('settings updates and resetProgress persist cleanly to storage', () => {
  const storage = createMockStorage();
  let saveData = getInitialProgression(storage);

  saveData = updateSettingsProgress(saveData, { soundEnabled: false, volume: 0.4 }, storage);
  const reloaded = getInitialProgression(storage);
  assert.equal(reloaded.settings.soundEnabled, false);
  assert.equal(reloaded.settings.volume, 0.4);

  const fresh = resetProgress(storage);
  assert.equal(fresh.unlockedLevel, 1);
  assert.deepEqual(fresh.completedLevels, []);
});

test('loadProgress recovers safely when storage contains corrupted JSON', () => {
  const brokenStorage = {
    getItem: () => '{not-valid-json',
    setItem: () => {},
  };
  const data = getInitialProgression(brokenStorage);
  assert.equal(data.unlockedLevel, 1);
  assert.deepEqual(data.completedLevels, []);
  assert.equal(data.settings.soundEnabled, true);
});

test('isLevelUnlocked rejects out-of-range IDs and completeLevelProgress ignores invalid times', () => {
  const storage = createMockStorage();
  const saveData = getInitialProgression(storage);

  assert.equal(isLevelUnlocked(saveData, 0), false);
  assert.equal(isLevelUnlocked(saveData, -1), false);
  assert.equal(isLevelUnlocked(saveData, 99), false);
  assert.equal(isLevelUnlocked(saveData, 1.5), false);

  const res = completeLevelProgress(saveData, 1, -5, storage);
  assert.equal(res.saveData.bestTimes[1], undefined);

  const resNaN = completeLevelProgress(res.saveData, 1, Number.NaN, storage);
  assert.equal(resNaN.saveData.bestTimes[1], undefined);
});

test('loadProgress filters invalid entries from completedLevels', () => {
  const storage = createMockStorage();
  storage.setItem(
    'chameleon_bolometer_save_v1',
    JSON.stringify({ unlockedLevel: 2, completedLevels: [1, 'bad', -1, 99, 1] })
  );
  const loaded = getInitialProgression(storage);
  assert.deepEqual(loaded.completedLevels, [1]);
});
