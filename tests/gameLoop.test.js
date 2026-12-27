import test from 'node:test';
import assert from 'node:assert/strict';
import { GameLoop } from '../src/core/gameLoop.js';

test('GameLoop clamps dt, guards against NaN timestamps, and handles missing tickFn', () => {
  const prevRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 1;

  try {
    const dts = [];
    const loop = new GameLoop((dt) => dts.push(dt));
    loop.running = true;
    loop.lastTime = 1000;

    loop.loop(1016);
    loop.loop(1500);
    loop.loop(Number.NaN);
    loop.loop(900);

    assert.equal(dts.length, 4);
    assert.ok(Math.abs(dts[0] - 0.016) < 1e-6);
    assert.equal(dts[1], 0.05);
    assert.equal(dts[2], 0);
    assert.equal(dts[3], 0);

    const noTickLoop = new GameLoop(null);
    noTickLoop.running = true;
    noTickLoop.lastTime = 1000;
    assert.doesNotThrow(() => noTickLoop.loop(1016));
  } finally {
    globalThis.requestAnimationFrame = prevRaf;
  }
});
