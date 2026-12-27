import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, getLevelConfig, buildLevelInstance } from '../src/levels/levelData.js';
import { isValidSpectrum } from '../src/systems/pigmentSystem.js';

test('all 5 levels have unique IDs, valid spectra, and valid beam/exit configs', () => {
  const ids = new Set();
  for (const lvl of LEVELS) {
    assert.equal(ids.has(lvl.id), false);
    ids.add(lvl.id);
    assert.ok(lvl.name.length > 0);
    assert.ok(lvl.beam.halfLength > 100);
    assert.ok(lvl.exit.radius > 20);
    for (const src of lvl.heatSources) {
      assert.equal(isValidSpectrum(src.spectrum), true);
    }
  }
  assert.equal(getLevelConfig(999).id, 1);
  assert.equal(buildLevelInstance(5).config.hasHeartCore, true);
});

test('getLevelConfig falls back to Level 1 for unknown level IDs', () => {
  const fallback = getLevelConfig(-1);
  assert.equal(fallback.id, 1);
  assert.equal(fallback.name, 'The Sleeping Canopy');
});

test('buildLevelInstance clamps out-of-range defaultZoneIndex safely', () => {
  const instance = buildLevelInstance(1);
  assert.ok(instance.player.activeZoneIndex >= 0);
  assert.ok(instance.player.activeZoneIndex < instance.scanningZones.length);
});
