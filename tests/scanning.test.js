import test from 'node:test';
import assert from 'node:assert/strict';
import { createBolometer } from '../src/entities/bolometer.js';
import { createHeatSource } from '../src/entities/heatSource.js';
import {
  aimBolometer,
  isPointInRange,
  segmentIntersectsRect,
  updateScanning,
  updateObstacles,
  countDiscovered,
  allHeatSourcesDiscovered,
  findBlockingObstacle,
} from '../src/systems/scanning.js';

test('correct pigment scan locks onto and discovers heat source within range', () => {
  const bolometer = createBolometer({ originX: 640, originY: 515, range: 600, activeSpectrum: 'cyan' });
  const sources = [
    createHeatSource({ id: 's1', x: 400, y: 300, spectrum: 'cyan', heatIntensity: 1.0 }),
    createHeatSource({ id: 's2', x: 800, y: 300, spectrum: 'amber', heatIntensity: 1.0 }),
  ];

  aimBolometer(bolometer, 400, 300);

  const lockResult = updateScanning(bolometer, sources, 0.2, { isScanning: true });
  assert.equal(lockResult.event, 'locking');
  assert.equal(sources[0].discovered, false);
  assert.ok(sources[0].scanProgress > 0);

  const discResult = updateScanning(bolometer, sources, 0.5, { isScanning: true });
  assert.equal(discResult.event, 'discovered');
  assert.equal(sources[0].discovered, true);
  assert.equal(countDiscovered(sources), 1);
  assert.equal(allHeatSourcesDiscovered(sources), false);
});

test('incorrect pigment does not reveal or advance scan progress on target', () => {
  const bolometer = createBolometer({ originX: 640, originY: 515, range: 600, activeSpectrum: 'cyan' });
  const amberSource = createHeatSource({ id: 's1', x: 500, y: 300, spectrum: 'amber' });

  aimBolometer(bolometer, 500, 300);
  const result = updateScanning(bolometer, [amberSource], 0.5, { isScanning: true });

  assert.equal(result.event, 'mismatch');
  assert.equal(amberSource.discovered, false);
  assert.equal(amberSource.scanProgress, 0);
  assert.equal(bolometer.feedbackState, 'mismatch');
});

test('scanning range validation rejects out-of-range aims and targets', () => {
  const bolometer = createBolometer({ originX: 640, originY: 515, range: 300, activeSpectrum: 'cyan' });
  const farSource = createHeatSource({ id: 'far', x: 100, y: 100, spectrum: 'cyan' });

  assert.equal(isPointInRange(bolometer, 100, 100), false);
  aimBolometer(bolometer, 100, 100);

  const result = updateScanning(bolometer, [farSource], 0.4, { isScanning: true });
  assert.equal(result.event, 'out_of_range');
  assert.equal(farSource.discovered, false);
  assert.equal(farSource.scanProgress, 0);
});

test('solid obstacles block scanning line-of-sight until player moves to clear scanning zone', () => {
  const bolometer = createBolometer({ originX: 640, originY: 515, range: 660, activeSpectrum: 'cyan' });
  const source = createHeatSource({ id: 'behind', x: 175, y: 250, spectrum: 'cyan' });
  const obstacles = [{ id: 'wall', type: 'ruin', x: 385, y: 205, w: 46, h: 245 }];

  aimBolometer(bolometer, 175, 250);
  const blockedRes = updateScanning(bolometer, [source], 0.4, { isScanning: true, obstacles });

  assert.equal(blockedRes.event, 'blocked');
  assert.equal(bolometer.beamBlocked, true);
  assert.equal(source.discovered, false);
  assert.equal(source.scanProgress, 0);
  assert.ok(findBlockingObstacle(640, 515, 175, 250, obstacles) !== null);

  // Move bolometer to West Alcove scanning zone (245, 515) for unobstructed angle
  bolometer.originX = 245;
  bolometer.originY = 515;
  aimBolometer(bolometer, 175, 250);
  const clearRes = updateScanning(bolometer, [source], 0.8, { isScanning: true, obstacles });
  assert.equal(clearRes.event, 'discovered');
  assert.equal(source.discovered, true);
});

test('moving vine barriers oscillate over time and temporary signatures honor active windows', () => {
  const vine = {
    id: 'vine',
    type: 'moving_vine',
    baseX: 600,
    baseY: 225,
    x: 600,
    y: 225,
    w: 70,
    h: 28,
    ampX: 120,
    ampY: 0,
    speed: 1.5,
    phase: 0,
  };
  updateObstacles([vine], Math.PI / (2 * 1.5), false);
  assert.ok(Math.abs(vine.x - 720) < 0.01);

  const bolometer = createBolometer({ originX: 640, originY: 515, range: 660, activeSpectrum: 'green' });
  const tempSource = createHeatSource({
    id: 'temp',
    x: 500,
    y: 200,
    spectrum: 'green',
    visibilityPattern: 'temporary',
    activeDuration: 4,
    dormantDuration: 2,
  });
  aimBolometer(bolometer, 500, 200);

  // During dormant phase (t = 4.5 in 6s cycle) -> cannot scan
  const dormantRes = updateScanning(bolometer, [tempSource], 0.4, {
    isScanning: true,
    elapsedTime: 4.5,
  });
  assert.equal(dormantRes.event, 'dormant');
  assert.equal(tempSource.scanProgress, 0);

  // During active phase (t = 1.0) -> scans normally
  const activeRes = updateScanning(bolometer, [tempSource], 0.8, {
    isScanning: true,
    elapsedTime: 1.0,
  });
  assert.equal(activeRes.event, 'discovered');
  assert.equal(tempSource.discovered, true);
});

test('paused scanning freezes progress and pulse animations', () => {
  const bolometer = createBolometer({ originX: 640, originY: 515, range: 600, activeSpectrum: 'green' });
  const src = createHeatSource({ id: 'g1', x: 640, y: 250, spectrum: 'green' });
  aimBolometer(bolometer, 640, 250);

  updateScanning(bolometer, [src], 0.2, { isScanning: true, paused: false });
  const savedProgress = src.scanProgress;

  const pausedResult = updateScanning(bolometer, [src], 0.5, { isScanning: true, paused: true });
  assert.equal(pausedResult.event, 'paused');
  assert.equal(src.scanProgress, savedProgress);
});

test('discovered heat source remains marked across subsequent idle and mismatch scans', () => {
  const bolometer = createBolometer({ originX: 640, originY: 515, range: 600, activeSpectrum: 'cyan' });
  const src = createHeatSource({ id: 'persist', x: 640, y: 260, spectrum: 'cyan' });
  aimBolometer(bolometer, 640, 260);
  updateScanning(bolometer, [src], 0.8, { isScanning: true });
  assert.equal(src.discovered, true);

  bolometer.activeSpectrum = 'amber';
  updateScanning(bolometer, [src], 0.5, { isScanning: true });
  assert.equal(src.discovered, true);
});

test('aimBolometer ignores non-finite coordinates and null bolometer', () => {
  const bolometer = {
    originX: 640,
    originY: 515,
    aimX: 300,
    aimY: 200,
    aimAngle: -1,
  };

  aimBolometer(bolometer, Number.NaN, 100);
  aimBolometer(bolometer, 100, Number.POSITIVE_INFINITY);
  aimBolometer(null, 100, 100);

  assert.equal(bolometer.aimX, 300);
  assert.equal(bolometer.aimY, 200);
  assert.equal(bolometer.aimAngle, -1);
});

test('segmentIntersectsRect returns null for degenerate or missing rectangles', () => {
  assert.equal(segmentIntersectsRect(0, 0, 100, 100, null), null);
  assert.equal(segmentIntersectsRect(0, 0, 100, 100, { x: 10, y: 10, w: 0, h: 20 }), null);
  assert.equal(segmentIntersectsRect(0, 0, 100, 100, { x: 10, y: 10, w: 20, h: -5 }), null);
});

test('createBolometer falls back to safe positive range and reticleRadius', () => {
  const b = createBolometer({ range: -100, reticleRadius: 0 });
  assert.equal(b.range, 660);
  assert.equal(b.reticleRadius, 38);
});

test('createHeatSource falls back to positive activeDuration and dormantDuration', () => {
  const hs = createHeatSource({
    id: 'test-hs',
    x: 100,
    y: 100,
    activeDuration: 0,
    dormantDuration: -1,
  });
  assert.equal(hs.activeDuration, 5.5);
  assert.equal(hs.dormantDuration, 2.5);
});
