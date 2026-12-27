export class GameLoop {
  constructor(tickFn) {
    this.tickFn = tickFn;
    this.rafId = null;
    this.lastTime = 0;
    this.running = false;
    this.frame = this.loop.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  loop(now) {
    if (!this.running) return;
    const rawDt =
      Number.isFinite(now) && Number.isFinite(this.lastTime) ? (now - this.lastTime) / 1000 : 0;
    this.lastTime = Number.isFinite(now) ? now : this.lastTime;
    const dt = Number.isFinite(rawDt) ? Math.min(0.05, Math.max(0, rawDt)) : 0;
    if (typeof this.tickFn === 'function') {
      this.tickFn(dt);
    }
    this.rafId = requestAnimationFrame(this.frame);
  }
}
