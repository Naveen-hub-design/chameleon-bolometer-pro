import { WORLD_WIDTH, WORLD_HEIGHT } from '../config.js';

export class CanvasViewport {
  constructor(canvas, container) {
    this.canvas = canvas;
    this.container = container;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.cssWidth = WORLD_WIDTH;
    this.cssHeight = WORLD_HEIGHT;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    this.handleResize = this.resize.bind(this);
  }

  init() {
    this.resize();
    window.addEventListener('resize', this.handleResize);
    document.addEventListener('fullscreenchange', this.handleResize);
  }

  destroy() {
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('fullscreenchange', this.handleResize);
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    this.cssWidth = Math.max(320, rect.width || window.innerWidth);
    this.cssHeight = Math.max(240, rect.height || window.innerHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this.canvas.width = Math.round(this.cssWidth * this.dpr);
    this.canvas.height = Math.round(this.cssHeight * this.dpr);

    const scaleX = this.cssWidth / WORLD_WIDTH;
    const scaleY = this.cssHeight / WORLD_HEIGHT;
    this.scale = Math.min(scaleX, scaleY);
    this.offsetX = (this.cssWidth - WORLD_WIDTH * this.scale) * 0.5;
    this.offsetY = (this.cssHeight - WORLD_HEIGHT * this.scale) * 0.5;
  }

  beginFrame() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#030a0d';
    ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);
    return ctx;
  }

  endFrame() {
    this.ctx.restore();
  }

  clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const cssX = clientX - rect.left;
    const cssY = clientY - rect.top;
    const safeScale = this.scale > 0 ? this.scale : 1;
    return {
      x: Math.max(0, Math.min(WORLD_WIDTH, (cssX - this.offsetX) / safeScale)),
      y: Math.max(0, Math.min(WORLD_HEIGHT, (cssY - this.offsetY) / safeScale)),
    };
  }

  isFullscreen() {
    return Boolean(document.fullscreenElement);
  }

  async toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        if (this.container.requestFullscreen) {
          await this.container.requestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback safely in restricted iframe/headless contexts
    }
    this.resize();
  }
}
