window.TankPlayer = (function () {
  function create(x, y, stats) {
    return {
      x: x, y: y, vx: 0, vy: 0, bodyAngle: 0, turretAngle: 0, radius: 22,
      hp: stats.maxHp, maxHp: stats.maxHp, shield: stats.maxShield, maxShield: stats.maxShield,
      shieldRegenDelay: 0, ammo: 12, maxAmmo: 12, reloadTimer: 0, reloadDuration: 1.1,
      fireCooldown: 0, rocketCooldown: 0, rocketMaxCooldown: 4.5, empCooldown: 0, empMaxCooldown: 8.0,
      invulnTimer: 1.5, hitFlash: 0, recoilOffset: 0,
      damageBoostTimer: 0, speedBoostTimer: 0, shieldBoostTimer: 0, dustTimer: 0, twinSide: 1
    };
  }

  function render(ctx, p, stats) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0) ctx.globalAlpha = 0.72;

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(3, 5, 26, 20, p.bodyAngle, 0, Math.PI * 2);
    ctx.fill();

    var primary = p.hitFlash > 0 ? '#ffffff' : (stats.skin.id === 'forest' ? stats.tank.hullColor : stats.skin.primaryColor);
    var secondary = p.hitFlash > 0 ? '#ffffff' : (stats.skin.id === 'forest' ? stats.tank.accentColor : stats.skin.secondaryColor);

    ctx.save();
    ctx.rotate(p.bodyAngle);
    ctx.fillStyle = '#111827';
    ctx.fillRect(-25, -21, 50, 8);
    ctx.fillRect(-25, 13, 50, 8);
    ctx.fillStyle = primary;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-23, -15, 46, 30);
    ctx.strokeRect(-23, -15, 46, 30);
    ctx.fillStyle = secondary;
    ctx.fillRect(-14, -9, 12, 8);
    ctx.fillRect(4, 2, 11, 8);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(20, -11, 3, 4);
    ctx.fillRect(20, 7, 3, 4);
    ctx.restore();

    ctx.save();
    ctx.rotate(p.turretAngle);
    var r = p.recoilOffset;
    ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : '#1e293b';
    if (stats.tank.turretStyle === 'twin') {
      ctx.fillRect(4 - r, -8, 28, 5);
      ctx.fillRect(4 - r, 3, 28, 5);
    } else {
      ctx.fillRect(4 - r, -4.5, 32, 9);
    }
    ctx.fillStyle = secondary;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-r * 0.25, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (p.shieldBoostTimer > 0 || (p.shield > 0 && p.hitFlash > 0)) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  return { create: create, render: render };
})();
