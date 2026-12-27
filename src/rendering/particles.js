export class ParticleSystem {
  constructor(maxParticles = 180) {
    this.maxParticles = Number.isFinite(maxParticles) && maxParticles > 0 ? Math.floor(maxParticles) : 180;
    this.particles = [];
  }

  clear() {
    this.particles.length = 0;
  }

  emitBurst(x, y, { color = '#00f0ff', count = 18, speedMin = 40, speedMax = 170, size = 3.5, life = 0.85 } = {}) {
    const safeCount = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
    if (safeCount === 0) return;
    const safeSize = Number.isFinite(size) && size > 0 ? size : 3.5;
    const safeLife = Number.isFinite(life) && life > 0 ? life : 0.85;

    for (let i = 0; i < safeCount; i++) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      const angle = (Math.PI * 2 * i) / safeCount + (Math.random() - 0.5) * 0.4;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: safeSize * (0.7 + Math.random() * 0.6),
        life: safeLife * (0.75 + Math.random() * 0.45),
        maxLife: safeLife,
        color,
        gravity: 35,
      });
    }
  }

  emitSpark(x, y, color = '#ff4466') {
    this.emitBurst(x, y, {
      color,
      count: 6,
      speedMin: 30,
      speedMax: 100,
      size: 2.5,
      life: 0.38,
    });
  }

  update(dt, paused = false) {
    if (paused) return;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
