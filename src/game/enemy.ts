import { EnemyType } from './types';

export interface EnemyTank {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  bodyAngle: number;
  turretAngle: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  fireCooldown: number;
  fireInterval: number;
  windupTimer: number;
  isWindingUp: boolean;
  hitFlash: number;
  koTimer: number; // > 0 when dying (topple/dissolve animation)
  aiState: 'patrol' | 'chase' | 'retreat' | 'snipe' | 'rush';
  patrolAngle: number;
  patrolTimer: number;
  calledReinforcements: boolean;
  bossPhase: number;
  dustTimer: number;
  empStunTimer: number;
}

export function createEnemyTank(
  id: number,
  type: EnemyType,
  x: number,
  y: number,
  missionId: number
): EnemyTank {
  const scale = 1 + (missionId - 1) * 0.045;
  let radius = 21;
  let maxHp = Math.round(52 * scale);
  let speed = 115;
  let damage = Math.round(11 * scale);
  let fireInterval = 1.75;

  if (type === 'heavy') {
    radius = 27;
    maxHp = Math.round(135 * scale);
    speed = 74;
    damage = Math.round(20 * scale);
    fireInterval = 2.3;
  } else if (type === 'sniper') {
    radius = 20;
    maxHp = Math.round(62 * scale);
    speed = 92;
    damage = Math.round(24 * scale);
    fireInterval = 2.9;
  } else if (type === 'bomber') {
    radius = 19;
    maxHp = Math.round(44 * scale);
    speed = 152;
    damage = Math.round(36 * scale);
    fireInterval = 99;
  } else if (type === 'boss') {
    radius = 40;
    maxHp = Math.round((460 + missionId * 18) * 1.0);
    speed = 86;
    damage = Math.round(24 * scale);
    fireInterval = 1.45;
  }

  return {
    id,
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    bodyAngle: Math.PI,
    turretAngle: Math.PI,
    radius,
    hp: maxHp,
    maxHp,
    speed,
    damage,
    fireCooldown: 0.6 + Math.random() * 1.1,
    fireInterval,
    windupTimer: 0,
    isWindingUp: false,
    hitFlash: 0,
    koTimer: 0,
    aiState: type === 'sniper' ? 'snipe' : type === 'bomber' ? 'rush' : 'patrol',
    patrolAngle: Math.random() * Math.PI * 2,
    patrolTimer: 1.5 + Math.random() * 2,
    calledReinforcements: false,
    bossPhase: 1,
    dustTimer: 0,
    empStunTimer: 0,
  };
}

export function renderEnemyTank(ctx: CanvasRenderingContext2D, e: EnemyTank): void {
  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.koTimer > 0) {
    const t = Math.min(1, e.koTimer / 0.35);
    ctx.globalAlpha = 1 - t;
    ctx.scale(1 + t * 0.25, 1 - t * 0.25);
  }

  // Sniper / Boss laser telegraph
  if (e.isWindingUp && (e.type === 'sniper' || e.type === 'boss')) {
    ctx.save();
    ctx.rotate(e.turretAngle);
    ctx.strokeStyle = e.type === 'boss' ? 'rgba(249, 115, 22, 0.7)' : 'rgba(244, 63, 94, 0.75)';
    ctx.lineWidth = e.type === 'boss' ? 3 : 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(e.radius, 0);
    ctx.lineTo(480, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Bomber fuse warning ring
  if (e.type === 'bomber') {
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.015);
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.35 + pulse * 0.45})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 8 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(3, 5, e.radius * 1.08, e.radius * 0.88, e.bodyAngle, 0, Math.PI * 2);
  ctx.fill();

  const hullPrimary =
    e.hitFlash > 0
      ? '#ffffff'
      : e.type === 'light'
      ? '#b45309'
      : e.type === 'heavy'
      ? '#475569'
      : e.type === 'sniper'
      ? '#7c2d12'
      : e.type === 'bomber'
      ? '#991b1b'
      : '#3b0764';

  const hullAccent =
    e.hitFlash > 0
      ? '#ffffff'
      : e.type === 'light'
      ? '#f59e0b'
      : e.type === 'heavy'
      ? '#94a3b8'
      : e.type === 'sniper'
      ? '#fb7185'
      : e.type === 'bomber'
      ? '#ef4444'
      : '#f97316';

  // Hull + tracks
  ctx.save();
  ctx.rotate(e.bodyAngle);
  const hw = e.radius * 1.15;
  const hh = e.radius * 0.85;

  // Treads
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-hw, -hh - 4, hw * 2, 7);
  ctx.fillRect(-hw, hh - 3, hw * 2, 7);

  // Armor body
  ctx.fillStyle = hullPrimary;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-hw + 2, -hh + 1, hw * 2 - 4, hh * 2 - 2, 5);
  ctx.fill();
  ctx.stroke();

  // Accent stripe
  ctx.fillStyle = hullAccent;
  ctx.fillRect(-hw * 0.4, -hh * 0.45, hw * 0.35, hh * 0.9);
  ctx.restore();

  // Turret
  ctx.save();
  ctx.rotate(e.turretAngle);
  ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#1e293b';
  if (e.type === 'boss') {
    ctx.fillRect(0, -10, e.radius * 1.45, 7);
    ctx.fillRect(0, 3, e.radius * 1.45, 7);
  } else if (e.type === 'sniper') {
    ctx.fillRect(0, -3.2, e.radius * 1.75, 6.4);
  } else if (e.type !== 'bomber') {
    ctx.fillRect(0, -4.5, e.radius * 1.35, 9);
  }

  ctx.fillStyle = hullAccent;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, e.radius * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Stun indicator
  if (e.empStunTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // HP bar above damaged enemy or boss
  if (e.koTimer <= 0 && (e.hp < e.maxHp || e.type === 'boss')) {
    const bw = e.type === 'boss' ? 76 : 38;
    const bh = e.type === 'boss' ? 7 : 5;
    const by = -e.radius - 14;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(-bw / 2 - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = e.type === 'boss' ? '#f97316' : '#ef4444';
    ctx.fillRect(-bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), bh);
  }

  ctx.restore();
}
