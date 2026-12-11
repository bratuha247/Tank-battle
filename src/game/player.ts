import { ComputedPlayerStats } from './shop';

export interface PlayerTank {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bodyAngle: number;
  turretAngle: number;
  radius: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldRegenDelay: number;
  ammo: number;
  maxAmmo: number;
  reloadTimer: number;
  reloadDuration: number;
  fireCooldown: number;
  rocketCooldown: number;
  rocketMaxCooldown: number;
  empCooldown: number;
  empMaxCooldown: number;
  invulnTimer: number;
  hitFlash: number;
  recoilOffset: number;
  damageBoostTimer: number;
  speedBoostTimer: number;
  shieldBoostTimer: number;
  dustTimer: number;
  twinSide: number;
}

export function createPlayerTank(
  x: number,
  y: number,
  stats: ComputedPlayerStats
): PlayerTank {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    bodyAngle: 0,
    turretAngle: 0,
    radius: 22,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    shield: stats.maxShield,
    maxShield: stats.maxShield,
    shieldRegenDelay: 0,
    ammo: 12,
    maxAmmo: 12,
    reloadTimer: 0,
    reloadDuration: 1.1,
    fireCooldown: 0,
    rocketCooldown: 0,
    rocketMaxCooldown: 4.5,
    empCooldown: 0,
    empMaxCooldown: 8.0,
    invulnTimer: 1.5,
    hitFlash: 0,
    recoilOffset: 0,
    damageBoostTimer: 0,
    speedBoostTimer: 0,
    shieldBoostTimer: 0,
    dustTimer: 0,
    twinSide: 1,
  };
}

export function renderPlayerTank(
  ctx: CanvasRenderingContext2D,
  p: PlayerTank,
  stats: ComputedPlayerStats
): void {
  ctx.save();
  ctx.translate(p.x, p.y);

  // Blink gently if invulnerable
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0) {
    ctx.globalAlpha = 0.72;
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(3, 5, 26, 20, p.bodyAngle, 0, Math.PI * 2);
  ctx.fill();

  const primary = p.hitFlash > 0 ? '#ffffff' : stats.skin.id === 'forest' ? stats.tank.hullColor : stats.skin.primaryColor;
  const secondary = p.hitFlash > 0 ? '#ffffff' : stats.skin.id === 'forest' ? stats.tank.accentColor : stats.skin.secondaryColor;

  // Hull + Tracks
  ctx.save();
  ctx.rotate(p.bodyAngle);

  // Treads
  ctx.fillStyle = '#111827';
  ctx.fillRect(-25, -21, 50, 8);
  ctx.fillRect(-25, 13, 50, 8);

  // Tread links
  ctx.fillStyle = '#374151';
  for (let tx = -22; tx <= 18; tx += 8) {
    ctx.fillRect(tx, -20, 4, 6);
    ctx.fillRect(tx, 14, 4, 6);
  }

  // Main hull armor
  ctx.fillStyle = primary;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-23, -15, 46, 30, 5);
  ctx.fill();
  ctx.stroke();

  // Camo / Trim
  ctx.fillStyle = secondary;
  if (stats.skin.pattern === 'stripes') {
    ctx.fillRect(-10, -13, 6, 26);
    ctx.fillRect(4, -13, 6, 26);
  } else if (stats.skin.pattern === 'gold') {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-19, -11, 38, 22);
  } else {
    ctx.fillRect(-16, -10, 12, 8);
    ctx.fillRect(4, 2, 11, 8);
  }

  // Front headlights
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(20, -11, 3, 4);
  ctx.fillRect(20, 7, 3, 4);
  ctx.restore();

  // Turret
  ctx.save();
  ctx.rotate(p.turretAngle);
  const recoil = p.recoilOffset;

  ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : '#1e293b';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.8;

  if (stats.tank.turretStyle === 'twin') {
    ctx.fillRect(4 - recoil, -8, 28, 5);
    ctx.strokeRect(4 - recoil, -8, 28, 5);
    ctx.fillRect(4 - recoil, 3, 28, 5);
    ctx.strokeRect(4 - recoil, 3, 28, 5);
  } else if (stats.tank.turretStyle === 'titan') {
    ctx.fillRect(2 - recoil, -6.5, 34, 13);
    ctx.strokeRect(2 - recoil, -6.5, 34, 13);
    ctx.fillStyle = stats.tank.accentColor;
    ctx.fillRect(28 - recoil, -8, 8, 16);
  } else if (stats.tank.turretStyle === 'rail') {
    ctx.fillRect(4 - recoil, -3.5, 36, 7);
    ctx.strokeRect(4 - recoil, -3.5, 36, 7);
  } else {
    const barrelW = stats.tank.turretStyle === 'heavy' ? 10 : 7.5;
    ctx.fillRect(4 - recoil, -barrelW / 2, 30, barrelW);
    ctx.strokeRect(4 - recoil, -barrelW / 2, 30, barrelW);
  }

  // Turret dome
  ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : secondary;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-recoil * 0.25, 0, stats.tank.turretStyle === 'heavy' || stats.tank.turretStyle === 'titan' ? 14 : 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hatch star emblem
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(-recoil * 0.25, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Active energy shield aura
  if (p.shieldBoostTimer > 0 || (p.shield > 0 && p.hitFlash > 0)) {
    ctx.strokeStyle = p.shieldBoostTimer > 0 ? '#38bdf8' : 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = p.shieldBoostTimer > 0 ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Damage boost aura
  if (p.damageBoostTimer > 0) {
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, p.radius + 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}
