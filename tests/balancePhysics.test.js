import test from 'node:test';
import assert from 'node:assert/strict';
import { createBalanceBeam } from '../src/entities/balanceBeam.js';
import { createCrystal } from '../src/entities/crystal.js';
import { computeStabilityPercent, updateBalancePhysics } from '../src/systems/balancePhysics.js';

test('tilting beam causes gravity-based crystal movement and left/right balancing counters it', () => {
  const beam = createBalanceBeam({ gustStrength: 0 });
  const crystal = createCrystal();

  // Tilt right (+1) -> beam angle becomes positive -> crystal slides right (+position)
  for (let i = 0; i < 20; i++) {
    updateBalancePhysics(beam, crystal, 1, 0.02);
  }
  assert.ok(beam.angle > 0);
  assert.ok(crystal.position > 0);

  const initialTiltPos = crystal.position;
  let maxPosDuringReversal = initialTiltPos;
  // Counter-tilt left (-1) -> slows, reverses velocity, and returns crystal back toward center
  for (let i = 0; i < 75; i++) {
    updateBalancePhysics(beam, crystal, -1, 0.02);
    if (crystal.position > maxPosDuringReversal) {
      maxPosDuringReversal = crystal.position;
    }
  }
  assert.ok(beam.angle < 0);
  assert.ok(crystal.velocity < 0);
  assert.ok(crystal.position < maxPosDuringReversal);
  assert.ok(crystal.position < initialTiltPos);
});

test('crystal falling beyond beam edge triggers failure condition and zero stability', () => {
  const beam = createBalanceBeam({ gustStrength: 0, angle: 0.5 });
  const crystal = createCrystal({ position: 0.9, velocity: 1.5 });

  const result = updateBalancePhysics(beam, crystal, 1, 0.15);
  assert.equal(crystal.fallen, true);
  assert.equal(result.fallen, true);
  assert.equal(result.justFell, true);
  assert.equal(computeStabilityPercent(crystal), 0);
});

test('pausing freezes balance beam angle and crystal position', () => {
  const beam = createBalanceBeam({ angle: 0.25, gustStrength: 0.2 });
  const crystal = createCrystal({ position: 0.3, velocity: 0.5 });

  const result = updateBalancePhysics(beam, crystal, 1, 0.2, { paused: true });
  assert.equal(beam.angle, 0.25);
  assert.equal(crystal.position, 0.3);
  assert.equal(crystal.velocity, 0.5);
  assert.equal(result.fallen, false);
});

test('beam angle clamps cleanly within [-maxAngle, +maxAngle]', () => {
  const beam = createBalanceBeam({ maxAngle: 0.45, gustStrength: 0 });
  const crystal = createCrystal();
  for (let i = 0; i < 100; i++) {
    updateBalancePhysics(beam, crystal, 1, 0.02);
  }
  assert.ok(beam.angle <= 0.45);
  assert.ok(beam.angle >= -0.45);
});

test('balancePhysics safely handles null or undefined beam/crystal inputs', () => {
  assert.equal(computeStabilityPercent(null), 0);
  assert.equal(computeStabilityPercent(undefined), 0);
  assert.deepEqual(updateBalancePhysics(null, null, 0, 0.016), {
    stability: 0,
    warning: false,
    fallen: false,
  });
});

test('createBalanceBeam enforces positive halfLength and maxAngle', () => {
  const beam = createBalanceBeam({ halfLength: -10, maxAngle: 0 });
  assert.equal(beam.halfLength, 155);
  assert.equal(beam.maxAngle, 0.48);
});

test('createCrystal enforces positive radius and finite position/velocity', () => {
  const c = createCrystal({ radius: -5, position: Number.NaN, velocity: Number.POSITIVE_INFINITY });
  assert.equal(c.radius, 18);
  assert.equal(c.position, 0);
  assert.equal(c.velocity, 0);
});
