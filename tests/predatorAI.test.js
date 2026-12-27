import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState } from '../src/state.js';
import { createPredator } from '../src/entities/predator.js';
import { updatePredators } from '../src/systems/predatorAI.js';

test('predators escalate fairly through peeking, tracking, warning, and raise danger during sustained scanning', () => {
  const gameState = createInitialGameState();
  const predator = createPredator({
    id: 'p1',
    x: 200,
    y: 200,
    initialDelay: 0.2,
    sensitivity: 1.2,
    aggressionRate: 1.2,
    warningDuration: 1.0,
  });

  let sawWarning = false;
  let sawAttack = false;

  for (let i = 0; i < 120; i++) {
    const res = updatePredators(
      [predator],
      gameState,
      { isScanning: true, aimX: 250, aimY: 220, elapsedTime: i * 0.05 },
      0.05
    );
    if (res.warningTriggered) sawWarning = true;
    if (res.attackTriggered) sawAttack = true;
  }

  assert.equal(sawWarning, true);
  assert.equal(sawAttack, true);
  assert.ok(gameState.dangerMeter > 0);
});

test('pausing scan during predator warning allows predator to cool down and danger to decay', () => {
  const gameState = createInitialGameState();
  gameState.dangerMeter = 40;
  const predator = createPredator({ id: 'p1', x: 200, y: 200, warningDuration: 2.5 });
  predator.state = 'warning';
  predator.suspicion = 0.9;
  predator.warningTimer = 2.0;

  for (let i = 0; i < 30; i++) {
    updatePredators([predator], gameState, { isScanning: false, elapsedTime: 5 }, 0.05);
  }

  assert.notEqual(predator.state, 'warning');
  assert.ok(gameState.dangerMeter < 40);
});

test('predator danger reaches 100 triggers dangerFull and pause freezes AI', () => {
  const gameState = createInitialGameState();
  gameState.dangerMeter = 96;
  const predator = createPredator({ id: 'p1', x: 200, y: 200, warningDuration: 1.5, aggressionRate: 1.0 });
  predator.state = 'warning';
  predator.warningTimer = 1.0;

  const pausedRes = updatePredators([predator], gameState, { isScanning: true, paused: true }, 0.5);
  assert.equal(pausedRes.dangerFull, false);
  assert.equal(gameState.dangerMeter, 96);

  const activeRes = updatePredators([predator], gameState, { isScanning: true, paused: false }, 0.5);
  assert.equal(activeRes.dangerFull, true);
  assert.equal(gameState.dangerMeter, 100);
});

test('retreating predator returns to hidden state with fresh cooldown', () => {
  const gameState = createInitialGameState();
  const predator = createPredator({ id: 'p2', x: 300, y: 200 });
  predator.state = 'retreating';
  predator.visibility = 0.3;

  for (let i = 0; i < 25; i++) {
    updatePredators([predator], gameState, { isScanning: false, elapsedTime: 2 }, 0.05);
  }
  assert.equal(predator.state, 'hidden');
  assert.ok(predator.cooldownTimer > 0);
});

test('updatePredators safely ignores invalid dt and missing predators/gameState', () => {
  const resultNoPreds = updatePredators(null, null, {}, 0.016);
  assert.deepEqual(resultNoPreds, {
    warningTriggered: false,
    attackTriggered: false,
    dangerFull: false,
  });

  const predators = [
    {
      id: 'p1',
      anchorX: 100,
      anchorY: 100,
      x: 100,
      y: 100,
      patrolRadius: 10,
      phase: 0,
      sensitivity: 0.5,
      aggressionRate: 1,
      warningDuration: 2,
      state: 'hidden',
      visibility: 0,
      attackPulse: 0,
      gazeAngle: 0,
      cooldown: 1,
    },
  ];
  const gameState = { dangerMeter: 10 };

  updatePredators(predators, gameState, {}, -0.5);
  updatePredators(predators, gameState, {}, Number.NaN);
  assert.equal(predators[0].phase, 0);
  assert.equal(gameState.dangerMeter, 10);
});

test('createPredator enforces positive warningDuration and non-negative cooldownTimer', async () => {
  const { createPredator } = await import('../src/entities/predator.js');
  const p = createPredator({
    id: 'p-test',
    x: 100,
    y: 100,
    warningDuration: 0,
    initialDelay: -2,
  });
  assert.equal(p.warningDuration, 2.5);
  assert.equal(p.cooldownTimer, 3.0);
});
