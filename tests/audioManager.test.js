import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioManager } from '../src/audio/audioManager.js';

test('AudioManager clamps volume and safely no-ops in headless Node without window', () => {
  const audio = new AudioManager({ soundEnabled: true, volume: 0.75 });
  audio.setSettings({ soundEnabled: false, volume: 1.8 });
  assert.equal(audio.soundEnabled, false);
  assert.equal(audio.volume, 1);

  audio.setSettings({ soundEnabled: true, volume: -0.4 });
  assert.equal(audio.volume, 0);

  // Should not throw when window/AudioContext is absent
  assert.doesNotThrow(() => {
    audio.playBolometerActivate();
    audio.playPigmentSwitch('cyan');
    audio.playDiscovery();
    audio.playVictory();
  });
});

test('AudioManager clamps out-of-range and NaN volume in constructor and setSettings', () => {
  const high = new AudioManager({ volume: 2.5 });
  assert.equal(high.volume, 1);

  const low = new AudioManager({ volume: -0.4 });
  assert.equal(low.volume, 0);

  const nan = new AudioManager({ volume: Number.NaN });
  assert.equal(nan.volume, 0.75);

  nan.setSettings({ volume: Number.NaN });
  assert.equal(nan.volume, 0.75);
});
