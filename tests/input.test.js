import test from 'node:test';
import assert from 'node:assert/strict';
import { InputManager } from '../src/core/input.js';

test('InputManager safely handles missing, null, or non-function callbacks on keydown', () => {
  const inputNull = new InputManager(null, null, null);
  assert.doesNotThrow(() => {
    inputNull.handleKeyDown({ code: 'Digit1', preventDefault() {} });
    inputNull.handleKeyDown({ code: 'KeyR', preventDefault() {} });
  });

  const inputInvalid = new InputManager(null, null, {
    onUserGesture: 'not-a-function',
    onSelectSpectrum: 123,
    onRestart: null,
  });
  assert.doesNotThrow(() => {
    inputInvalid.handleKeyDown({ code: 'Digit2', preventDefault() {} });
    inputInvalid.handleKeyDown({ code: 'KeyR', preventDefault() {} });
  });
});

test('InputManager invokes valid keyboard callbacks and tracks balance/exit keys', () => {
  const calls = [];
  const input = new InputManager(null, null, {
    onSelectSpectrum: (id) => calls.push(['spectrum', id]),
    onMoveZone: (dir) => calls.push(['zone', dir]),
    onToggleSound: () => calls.push(['sound']),
  });

  input.handleKeyDown({ code: 'Digit3', preventDefault() {} });
  input.handleKeyDown({ code: 'KeyQ', preventDefault() {} });
  input.handleKeyDown({ code: 'KeyM', preventDefault() {} });
  input.handleKeyDown({ code: 'KeyA', preventDefault() {} });
  input.handleKeyDown({ code: 'Enter', preventDefault() {} });

  assert.deepEqual(calls, [
    ['spectrum', 'amber'],
    ['zone', -1],
    ['sound'],
  ]);
  assert.equal(input.getBalanceDirection(), -1);
  assert.equal(input.consumeExitTrigger(), true);
  assert.equal(input.consumeExitTrigger(), false);
});
