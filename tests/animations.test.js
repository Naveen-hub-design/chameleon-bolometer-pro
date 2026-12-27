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

test('ToastManager falls back to default positive duration for invalid durations', () => {
  const manager = new ToastManager();
  manager.push(100, 100, 'Zero', '#fff', 0);
  manager.push(100, 100, 'Negative', '#fff', -2);
  manager.push(100, 100, 'NaN', '#fff', Number.NaN);

  assert.equal(manager.toasts.length, 3);
  for (const t of manager.toasts) {
    assert.equal(t.life, 1.3);
    assert.equal(t.maxLife, 1.3);
  }
});
