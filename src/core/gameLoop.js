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
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0, rawDt));
    this.tickFn(dt);
    this.rafId = requestAnimationFrame(this.frame);
  }
}
