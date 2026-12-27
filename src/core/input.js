import { SPECTRUM_ORDER } from '../config.js';

export class InputManager {
  constructor(canvas, viewport, callbacks = {}) {
    this.canvas = canvas;
    this.viewport = viewport;
    this.callbacks = callbacks && typeof callbacks === 'object' ? callbacks : {};
    this.keys = new Set();
    this.pointerWorld = { x: 640, y: 280 };
    this.pointerDown = false;
    this.exitTriggered = false;

    this.onKeyDown = this.handleKeyDown.bind(this);
    this.onKeyUp = this.handleKeyUp.bind(this);
    this.onMouseMove = this.handleMouseMove.bind(this);
    this.onMouseDown = this.handleMouseDown.bind(this);
    this.onMouseUp = this.handleMouseUp.bind(this);
    this.onWheel = this.handleWheel.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
  }

  invokeCallback(name, ...args) {
    const fn = this.callbacks[name];
    if (typeof fn === 'function') {
      return fn(...args);
    }
    return undefined;
  }

  resetInputState() {
    this.keys.clear();
    this.pointerDown = false;
    this.exitTriggered = false;
  }

  handleKeyDown(e) {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      e.preventDefault();
    }

    this.invokeCallback('onUserGesture');

    const wasDown = this.keys.has(code);
    this.keys.add(code);

    if (wasDown) return;

    if (code === 'Digit1') this.invokeCallback('onSelectSpectrum', 'cyan');
    else if (code === 'Digit2') this.invokeCallback('onSelectSpectrum', 'green');
    else if (code === 'Digit3') this.invokeCallback('onSelectSpectrum', 'amber');
    else if (code === 'Digit4') this.invokeCallback('onSelectSpectrum', 'magenta');
    else if (code === 'KeyQ') this.invokeCallback('onMoveZone', -1);
    else if (code === 'KeyE') this.invokeCallback('onMoveZone', 1);
    else if (code === 'Escape' || code === 'KeyP') this.invokeCallback('onTogglePause');
    else if (code === 'KeyR') this.invokeCallback('onRestart');
    else if (code === 'KeyF') this.invokeCallback('onToggleFullscreen');
    else if (code === 'KeyM') this.invokeCallback('onToggleSound');
    else if (code === 'KeyW' || code === 'ArrowUp' || code === 'Enter') {
      this.exitTriggered = true;
    }
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  handleMouseMove(e) {
    this.pointerWorld = this.viewport.clientToWorld(e.clientX, e.clientY);
  }

  handleMouseDown(e) {
    if (e.button !== 0) return;
    this.callbacks.onUserGesture?.();
    this.pointerWorld = this.viewport.clientToWorld(e.clientX, e.clientY);
    const handledClick = this.callbacks.onCanvasClick?.(this.pointerWorld);
    if (!handledClick) {
      this.pointerDown = true;
    }
  }

  handleMouseUp(e) {
    if (e.button === 0) {
      this.pointerDown = false;
    }
  }

  handleWheel(e) {
    e.preventDefault();
    const dir = e.deltaY > 0 ? 1 : -1;
    this.callbacks.onCycleSpectrum?.(dir);
  }

  getBalanceDirection() {
    let dir = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dir -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dir += 1;
    return dir;
  }

  isScanHeld() {
    return this.pointerDown || this.keys.has('Space');
  }

  consumeExitTrigger() {
    const val = this.exitTriggered;
    this.exitTriggered = false;
    return val;
  }
}

export { SPECTRUM_ORDER };
