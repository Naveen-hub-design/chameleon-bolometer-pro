import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_STATES } from '../src/config.js';
import { createInitialGameState } from '../src/state.js';

test('createInitialGameState initializes clean default campaign state', () => {
  const s = createInitialGameState();
  assert.equal(s.screen, GAME_STATES.MAIN_MENU);
  assert.equal(s.currentLevelId, 1);
  assert.equal(s.exitUnlocked, false);
  assert.equal(s.heartActivated, false);
  assert.equal(s.dangerMeter, 0);
  assert.equal(s.stats.minStability, 100);
});
