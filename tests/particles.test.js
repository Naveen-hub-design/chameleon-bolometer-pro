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

test('ParticleSystem validates invalid maxParticles, count, size, and life values', () => {
  const psInvalidCap = new ParticleSystem(-5);
  assert.equal(psInvalidCap.maxParticles, 180);

  const psNaNCap = new ParticleSystem(Number.NaN);
  assert.equal(psNaNCap.maxParticles, 180);

  const ps = new ParticleSystem(20);
  ps.emitBurst(50, 50, { count: 0 });
  ps.emitBurst(50, 50, { count: -3 });
  assert.equal(ps.particles.length, 0);

  ps.emitBurst(50, 50, { count: 2, size: -1, life: 0 });
  assert.equal(ps.particles.length, 2);
  assert.equal(ps.particles[0].maxLife, 0.85);
  assert.ok(ps.particles[0].size > 0);
});
