window.TankEnemies = (function () {
  function create(id, type, x, y, missionId) {
    var scale = 1 + (missionId - 1) * 0.045;
    var radius = 21, maxHp = Math.round(52 * scale), speed = 115, damage = Math.round(11 * scale), fireInterval = 1.75;
    if (type === 'heavy') { radius = 27; maxHp = Math.round(135 * scale); speed = 74; damage = Math.round(20 * scale); fireInterval = 2.3; }
    else if (type === 'sniper') { radius = 20; maxHp = Math.round(62 * scale); speed = 92; damage = Math.round(24 * scale); fireInterval = 2.9; }
    else if (type === 'bomber') { radius = 19; maxHp = Math.round(44 * scale); speed = 152; damage = Math.round(36 * scale); fireInterval = 99; }
    else if (type === 'boss') { radius = 40; maxHp = Math.round(460 + missionId * 18); speed = 86; damage = Math.round(24 * scale); fireInterval = 1.45; }

    return {
      id: id, type: type, x: x, y: y, bodyAngle: Math.PI, turretAngle: Math.PI,
      radius: radius, hp: maxHp, maxHp: maxHp, speed: speed, damage: damage,
      fireCooldown: 0.6 + Math.random(), fireInterval: fireInterval,
      windupTimer: 0, isWindingUp: false, hitFlash: 0, koTimer: 0,
      patrolAngle: Math.random() * Math.PI * 2, patrolTimer: 1.5,
      calledReinforcements: false, dustTimer: 0, empStunTimer: 0
    };
  }

  function render(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.koTimer > 0) {
      var t = Math.min(1, e.koTimer / 0.35);
      ctx.globalAlpha = 1 - t;
      ctx.scale(1 + t * 0.25, 1 - t * 0.25);
    }

    if (e.isWindingUp && (e.type === 'sniper' || e.type === 'boss')) {
      ctx.save();
      ctx.rotate(e.turretAngle);
      ctx.strokeStyle = e.type === 'boss' ? 'rgba(249,115,22,0.75)' : 'rgba(244,63,94,0.75)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(e.radius, 0);
      ctx.lineTo(480, 0);
      ctx.stroke();
      ctx.restore();
    }

    var hull = e.hitFlash > 0 ? '#ffffff' : e.type === 'light' ? '#b45309' : e.type === 'heavy' ? '#475569' : e.type === 'sniper' ? '#7c2d12' : e.type === 'bomber' ? '#991b1b' : '#3b0764';
    var acc = e.hitFlash > 0 ? '#ffffff' : e.type === 'light' ? '#f59e0b' : e.type === 'heavy' ? '#94a3b8' : e.type === 'sniper' ? '#fb7185' : e.type === 'bomber' ? '#ef4444' : '#f97316';

    ctx.save();
    ctx.rotate(e.bodyAngle);
    var hw = e.radius * 1.15, hh = e.radius * 0.85;
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-hw, -hh - 4, hw * 2, 7);
    ctx.fillRect(-hw, hh - 3, hw * 2, 7);
    ctx.fillStyle = hull;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.fillRect(-hw + 2, -hh + 1, hw * 2 - 4, hh * 2 - 2);
    ctx.strokeRect(-hw + 2, -hh + 1, hw * 2 - 4, hh * 2 - 2);
    ctx.restore();

    ctx.save();
    ctx.rotate(e.turretAngle);
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#1e293b';
    if (e.type === 'boss') {
      ctx.fillRect(0, -10, e.radius * 1.45, 7);
      ctx.fillRect(0, 3, e.radius * 1.45, 7);
    } else if (e.type !== 'bomber') {
      ctx.fillRect(0, -4, e.radius * 1.4, 8);
    }
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (e.koTimer <= 0 && (e.hp < e.maxHp || e.type === 'boss')) {
      var bw = e.type === 'boss' ? 76 : 38;
      var by = -e.radius - 14;
      ctx.fillStyle = 'rgba(15,23,42,0.85)';
      ctx.fillRect(-bw / 2 - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = e.type === 'boss' ? '#f97316' : '#ef4444';
      ctx.fillRect(-bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), 5);
    }
    ctx.restore();
  }

  return { create: create, render: render };
})();
