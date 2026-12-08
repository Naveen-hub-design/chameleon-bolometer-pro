import test from 'node:test';
import assert from 'node:assert/strict';
import { ToastManager, easeOutBack } from '../src/rendering/animations.js';

test('ToastManager caps active toasts, pauses cleanly, and expires after duration', () => {
  assert.ok(easeOutBack(1) >= 0.99);
  const tm = new ToastManager();
  for (let i = 0; i < 8; i++) {
    tm.push(100, 100, `Toast ${i}`, '#00f0ff', 1.0);
  }
  assert.equal(tm.toasts.length, 6);

  const yBefore = tm.toasts[0].y;
  tm.update(0.2, true);
  assert.equal(tm.toasts[0].y, yBefore);

  tm.update(1.2, false);
  assert.equal(tm.toasts.length, 0);
});
