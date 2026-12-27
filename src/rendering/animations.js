export function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export class ToastManager {
  constructor() {
    this.toasts = [];
  }

  clear() {
    this.toasts.length = 0;
  }

  push(x, y, text, color = '#00f0ff', duration = 1.3) {
    const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 1.3;
    if (this.toasts.length >= 6) {
      this.toasts.shift();
    }
    this.toasts.push({
      x,
      y,
      text,
      color,
      life: safeDuration,
      maxLife: safeDuration,
    });
  }

  update(dt, paused = false) {
    if (paused) return;
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      const t = this.toasts[i];
      t.life -= dt;
      t.y -= dt * 26;
      if (t.life <= 0) {
        this.toasts.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    for (const t of this.toasts) {
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 13px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#041216';
      ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.shadowColor = t.color;
      ctx.shadowBlur = 10;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}
