export type ParticleKind = 'spark' | 'smoke' | 'fire' | 'dust' | 'debris' | 'ring';

export interface Particle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  endSize: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  rotation: number;
  vRot: number;
}

const POOL_SIZE = 420;

export class ParticlePool {
  public readonly items: Particle[];
  private cursor = 0;

  constructor() {
    this.items = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      kind: 'spark',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      endSize: 0,
      life: 0,
      maxLife: 0.4,
      color: '#f59e0b',
      alpha: 1,
      rotation: 0,
      vRot: 0,
    }));
  }

  public clear(): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      this.items[i].active = false;
    }
  }

  public spawn(
    kind: ParticleKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    endSize: number,
    maxLife: number,
    color: string,
    alpha = 1
  ): void {
    const p = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_SIZE;
    p.active = true;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.endSize = endSize;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.color = color;
    p.alpha = alpha;
    p.rotation = Math.random() * Math.PI * 2;
    p.vRot = (Math.random() - 0.5) * 6;
  }

  public emitMuzzleFlash(x: number, y: number, angle: number): void {
    for (let i = 0; i < 6; i++) {
      const spread = angle + (Math.random() - 0.5) * 0.55;
      const spd = 90 + Math.random() * 140;
      this.spawn(
        i < 3 ? 'fire' : 'spark',
        x,
        y,
        Math.cos(spread) * spd,
        Math.sin(spread) * spd,
        i < 3 ? 8 : 3,
        1,
        0.16 + Math.random() * 0.08,
        i < 3 ? '#fbbf24' : '#fef08a',
        1
      );
    }
  }

  public emitExplosion(x: number, y: number, scale = 1): void {
    // Shockwave ring
    this.spawn('ring', x, y, 0, 0, 10 * scale, 62 * scale, 0.34, '#fb923c', 0.9);
    const count = Math.min(26, Math.round(14 * scale));
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (40 + Math.random() * 170) * scale;
      const isFire = i % 3 !== 0;
      this.spawn(
        isFire ? 'fire' : 'smoke',
        x + (Math.random() - 0.5) * 8,
        y + (Math.random() - 0.5) * 8,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        (isFire ? 10 : 12) * scale,
        (isFire ? 2 : 22) * scale,
        isFire ? 0.28 + Math.random() * 0.2 : 0.48 + Math.random() * 0.28,
        isFire ? (i % 2 === 0 ? '#f97316' : '#fde047') : '#334155',
        isFire ? 0.95 : 0.65
      );
    }
    for (let i = 0; i < 6; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (70 + Math.random() * 140) * scale;
      this.spawn(
        'debris',
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        4 * scale,
        2 * scale,
        0.4 + Math.random() * 0.2,
        '#475569',
        0.9
      );
    }
  }

  public emitImpactSparks(x: number, y: number, color = '#fbbf24'): void {
    for (let i = 0; i < 5; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 120;
      this.spawn('spark', x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, 3, 0.5, 0.2, color, 1);
    }
  }

  public emitTrackDust(x: number, y: number, color = 'rgba(148, 134, 108, 0.45)'): void {
    this.spawn(
      'dust',
      x + (Math.random() - 0.5) * 8,
      y + (Math.random() - 0.5) * 8,
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 14,
      5,
      11,
      0.38,
      color,
      0.45
    );
  }

  public update(dt: number): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.rotation += p.vRot * dt;
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      const t = 1 - p.life / p.maxLife;
      const radius = p.size + (p.endSize - p.size) * t;
      const alpha = p.alpha * (1 - t);
      if (alpha <= 0.01 || radius <= 0.2) continue;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 4 * (1 - t));
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'debris') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-radius, -radius * 0.6, radius * 2, radius * 1.2);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
