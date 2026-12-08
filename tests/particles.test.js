import test from 'node:test';
import assert from 'node:assert/strict';
import { ParticleSystem } from '../src/rendering/particles.js';

test('ParticleSystem respects maxParticles cap, updates lifecycle, and pauses cleanly', () => {
  const ps = new ParticleSystem(10);
  ps.emitBurst(100, 100, { count: 15, life: 0.5 });
  assert.equal(ps.particles.length, 10);

  const firstX = ps.particles[0].x;
  ps.update(0.1, true);
  assert.equal(ps.particles[0].x, firstX);

  ps.update(1.0, false);
  assert.equal(ps.particles.length, 0);
});
