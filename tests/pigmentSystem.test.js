import test from 'node:test';
import assert from 'node:assert/strict';
import { createBolometer } from '../src/entities/bolometer.js';
import { createHeatSource } from '../src/entities/heatSource.js';
import {
  selectSpectrum,
  cycleSpectrum,
  isSpectrumMatch,
  isValidSpectrum,
} from '../src/systems/pigmentSystem.js';

test('pigment spectrum selection validates and updates active spectrum', () => {
  const bolometer = createBolometer({ activeSpectrum: 'cyan' });

  assert.equal(isValidSpectrum('magenta'), true);
  assert.equal(isValidSpectrum('ultraviolet'), false);

  assert.equal(selectSpectrum(bolometer, 'amber'), true);
  assert.equal(bolometer.activeSpectrum, 'amber');
  assert.equal(bolometer.spectrumTransition, 1);

  assert.equal(selectSpectrum(bolometer, 'invalid'), false);
  assert.equal(bolometer.activeSpectrum, 'amber');
});

test('cycleSpectrum wraps smoothly forward and backward across all 4 spectra', () => {
  const bolometer = createBolometer({ activeSpectrum: 'cyan' });

  assert.equal(cycleSpectrum(bolometer, 1), 'green');
  assert.equal(cycleSpectrum(bolometer, 1), 'amber');
  assert.equal(cycleSpectrum(bolometer, 1), 'magenta');
  assert.equal(cycleSpectrum(bolometer, 1), 'cyan');
  assert.equal(cycleSpectrum(bolometer, -1), 'magenta');
});

test('isSpectrumMatch only succeeds when bolometer and heat source spectra match', () => {
  const bolometer = createBolometer({ activeSpectrum: 'green' });
  const greenNode = createHeatSource({ id: 'g', x: 500, y: 300, spectrum: 'green' });
  const amberNode = createHeatSource({ id: 'a', x: 500, y: 300, spectrum: 'amber' });

  assert.equal(isSpectrumMatch(bolometer, greenNode), true);
  assert.equal(isSpectrumMatch(bolometer, amberNode), false);
});

test('selectSpectrum and cycleSpectrum safely handle null or undefined bolometer', () => {
  assert.equal(selectSpectrum(null, 'cyan'), false);
  assert.equal(selectSpectrum(undefined, 'green'), false);
  assert.equal(cycleSpectrum(null, 1), null);
  assert.equal(cycleSpectrum(undefined, -1), null);
});
