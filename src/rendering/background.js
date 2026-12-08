import { WORLD_WIDTH, WORLD_HEIGHT } from '../config.js';

export class JungleBackground {
  constructor() {
    this.time = 0;
    this.spores = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 197) % WORLD_WIDTH,
      y: (i * 113) % WORLD_HEIGHT,
      r: 1.4 + (i % 4) * 0.85,
      speedY: 8 + (i % 5) * 4,
      drift: 10 + (i % 3) * 8,
      phase: i * 0.7,
    }));

    this.vines = Array.from({ length: 11 }, (_, i) => ({
      x: 55 + i * 118 + ((i % 2) * 24 - 12),
      length: 145 + (i % 4) * 58,
      thickness: 3.5 + (i % 3) * 1.4,
      swayAmp: 12 + (i % 3) * 6,
      phase: i * 0.9,
      leaves: 4 + (i % 3),
    }));

    this.flora = [
      { x: 115, y: 630, scale: 1.0, phase: 0.2 },
      { x: 265, y: 650, scale: 0.85, phase: 1.1 },
      { x: 440, y: 655, scale: 0.75, phase: 2.0 },
      { x: 840, y: 652, scale: 0.82, phase: 0.7 },
      { x: 985, y: 635, scale: 1.05, phase: 1.6 },
      { x: 1185, y: 625, scale: 1.1, phase: 2.5 },
    ];
  }

  update(dt, paused = false) {
    if (paused) return;
    this.time += dt;
    for (const s of this.spores) {
      s.y -= s.speedY * dt;
      s.x += Math.sin(this.time * 0.8 + s.phase) * s.drift * dt;
      if (s.y < -10) {
        s.y = WORLD_HEIGHT + 10;
        s.x = (s.x + 170) % WORLD_WIDTH;
      }
    }
  }

  draw(ctx, theme, aimOffsetX = 0, aimOffsetY = 0) {
    // 1. Deep chamber sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // 2. Ambient radial glow
    const px = aimOffsetX * 16;
    const py = aimOffsetY * 10;
    const glow = ctx.createRadialGradient(
      WORLD_WIDTH * 0.5 + px,
      WORLD_HEIGHT * 0.42 + py,
      40,
      WORLD_WIDTH * 0.5,
      WORLD_HEIGHT * 0.5,
      620
    );
    glow.addColorStop(0, theme.ambientGlow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // 3. Far parallax silhouettes (giant jungle trunks)
    ctx.save();
    ctx.fillStyle = 'rgba(2, 10, 12, 0.55)';
    const trunkPositions = [90, 310, 560, 810, 1040, 1210];
    for (let i = 0; i < trunkPositions.length; i++) {
      const tx = trunkPositions[i] - aimOffsetX * 10;
      const w = 48 + (i % 3) * 22;
      ctx.fillRect(tx, 0, w, WORLD_HEIGHT);
    }
    ctx.restore();

    // 4. Mid parallax canopy arches
    ctx.save();
    ctx.fillStyle = 'rgba(4, 18, 22, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= WORLD_WIDTH; x += 160) {
      const archY = 72 + Math.sin(x * 0.01 + 0.5) * 32 - aimOffsetY * 6;
      ctx.quadraticCurveTo(x + 80, archY + 35, x + 160, archY);
    }
    ctx.lineTo(WORLD_WIDTH, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 5. Swaying bioluminescent vines
    for (let i = 0; i < this.vines.length; i++) {
      const v = this.vines[i];
      const sway = Math.sin(this.time * 1.15 + v.phase) * v.swayAmp;
      const vx = v.x - aimOffsetX * 18;
      ctx.save();
      ctx.strokeStyle = theme.vineColor;
      ctx.lineWidth = v.thickness;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(vx, -8);
      ctx.quadraticCurveTo(vx + sway * 0.5, v.length * 0.5, vx + sway, v.length);
      ctx.stroke();

      // Leaves & glowing tips along vine
      for (let l = 1; l <= v.leaves; l++) {
        const t = l / (v.leaves + 0.3);
        const lx = vx + sway * t * t;
        const ly = v.length * t;
        const leafDir = l % 2 === 0 ? 1 : -1;
        ctx.fillStyle = theme.vineColor;
        ctx.beginPath();
        ctx.ellipse(lx + leafDir * 9, ly, 10, 4.5, leafDir * 0.45, 0, Math.PI * 2);
        ctx.fill();

        if (l === v.leaves) {
          const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.4 + v.phase);
          const color = theme.floraColors[i % theme.floraColors.length];
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.45 + pulse * 0.45;
          ctx.shadowColor = color;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(vx + sway, v.length, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 6. Floating spores
    ctx.save();
    for (let i = 0; i < this.spores.length; i++) {
      const s = this.spores[i];
      const flicker = 0.45 + 0.55 * Math.sin(this.time * 2.8 + s.phase);
      ctx.globalAlpha = flicker * 0.75;
      ctx.fillStyle = theme.floraColors[i % theme.floraColors.length];
      ctx.shadowColor = theme.floraColors[i % theme.floraColors.length];
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(s.x - aimOffsetX * 8, s.y - aimOffsetY * 5, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 7. Canopy floor ridge & glowing plants
    const floorGrad = ctx.createLinearGradient(0, 560, 0, WORLD_HEIGHT);
    floorGrad.addColorStop(0, '#072226');
    floorGrad.addColorStop(1, '#02090b');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(0, 620);
    ctx.quadraticCurveTo(320, 585, 640, 595);
    ctx.quadraticCurveTo(960, 605, WORLD_WIDTH, 575);
    ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
    ctx.lineTo(0, WORLD_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Glowing bottom flora
    for (let i = 0; i < this.flora.length; i++) {
      const f = this.flora[i];
      const color = theme.floraColors[i % theme.floraColors.length];
      const sway = Math.sin(this.time * 1.6 + f.phase) * 5;
      const glowPulse = 0.55 + 0.45 * Math.sin(this.time * 2.5 + f.phase);

      ctx.save();
      ctx.translate(f.x - aimOffsetX * 14, f.y);
      ctx.scale(f.scale, f.scale);
      ctx.strokeStyle = theme.vineHighlight;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 30);
      ctx.quadraticCurveTo(sway * 0.4, 5, sway, -24);
      ctx.stroke();

      ctx.globalAlpha = glowPulse;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(sway, -28, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
