export type BulletTeam = 'player' | 'enemy';
export type BulletKind = 'shell' | 'rocket' | 'sniper' | 'boss_orb';

export interface Bullet {
  active: boolean;
  team: BulletTeam;
  kind: BulletKind;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  splashRadius: number;
  life: number;
  color: string;
}

const BULLET_POOL_SIZE = 160;

export class BulletPool {
  public readonly items: Bullet[];
  private cursor = 0;

  constructor() {
    this.items = Array.from({ length: BULLET_POOL_SIZE }, () => ({
      active: false,
      team: 'player',
      kind: 'shell',
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      vx: 0,
      vy: 0,
      damage: 20,
      radius: 5,
      splashRadius: 0,
      life: 1.8,
      color: '#fde047',
    }));
  }

  public clear(): void {
    for (let i = 0; i < BULLET_POOL_SIZE; i++) {
      this.items[i].active = false;
    }
  }

  public spawn(opts: {
    team: BulletTeam;
    kind: BulletKind;
    x: number;
    y: number;
    angle: number;
    speed: number;
    damage: number;
    radius?: number;
    splashRadius?: number;
    life?: number;
    color?: string;
  }): void {
    const b = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % BULLET_POOL_SIZE;
    b.active = true;
    b.team = opts.team;
    b.kind = opts.kind;
    b.x = opts.x;
    b.y = opts.y;
    b.prevX = opts.x;
    b.prevY = opts.y;
    b.vx = Math.cos(opts.angle) * opts.speed;
    b.vy = Math.sin(opts.angle) * opts.speed;
    b.damage = opts.damage;
    b.radius = opts.radius ?? (opts.kind === 'rocket' ? 7 : opts.kind === 'boss_orb' ? 8 : 4.5);
    b.splashRadius = opts.splashRadius ?? (opts.kind === 'rocket' ? 78 : 0);
    b.life = opts.life ?? 2.2;
    b.color =
      opts.color ??
      (opts.team === 'player'
        ? opts.kind === 'rocket'
          ? '#fb923c'
          : '#fde047'
        : opts.kind === 'sniper'
        ? '#f43f5e'
        : '#ef4444');
  }

  public update(dt: number, worldWidth: number, worldHeight: number): void {
    for (let i = 0; i < BULLET_POOL_SIZE; i++) {
      const b = this.items[i];
      if (!b.active) continue;
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (
        b.life <= 0 ||
        b.x < -20 ||
        b.y < -20 ||
        b.x > worldWidth + 20 ||
        b.y > worldHeight + 20
      ) {
        b.active = false;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < BULLET_POOL_SIZE; i++) {
      const b = this.items[i];
      if (!b.active) continue;

      // Motion trail
      ctx.save();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.radius * 1.15;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(b.prevX - b.vx * 0.015, b.prevY - b.vy * 0.015);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Core projectile
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
