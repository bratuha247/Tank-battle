window.TankParticles = (function () {
  var POOL_SIZE = 380;
  var items = [];
  var cursor = 0;

  for (var i = 0; i < POOL_SIZE; i++) {
    items.push({
      active: false, kind: 'spark', x: 0, y: 0, vx: 0, vy: 0,
      size: 4, endSize: 0, life: 0, maxLife: 0.4, color: '#f59e0b', alpha: 1
    });
  }

  function clear() {
    for (var i = 0; i < POOL_SIZE; i++) items[i].active = false;
  }

  function spawn(kind, x, y, vx, vy, size, endSize, maxLife, color, alpha) {
    var p = items[cursor];
    cursor = (cursor + 1) % POOL_SIZE;
    p.active = true;
    p.kind = kind;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.size = size; p.endSize = endSize;
    p.life = maxLife; p.maxLife = maxLife;
    p.color = color; p.alpha = alpha == null ? 1 : alpha;
  }

  function emitMuzzleFlash(x, y, angle) {
    for (var i = 0; i < 6; i++) {
      var a = angle + (Math.random() - 0.5) * 0.5;
      var spd = 90 + Math.random() * 140;
      spawn(i < 3 ? 'fire' : 'spark', x, y, Math.cos(a) * spd, Math.sin(a) * spd, i < 3 ? 8 : 3, 1, 0.18, i < 3 ? '#fbbf24' : '#fef08a', 1);
    }
  }

  function emitExplosion(x, y, scale) {
    var s = scale || 1;
    spawn('ring', x, y, 0, 0, 10 * s, 60 * s, 0.34, '#fb923c', 0.9);
    var count = Math.min(24, Math.round(14 * s));
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = (40 + Math.random() * 165) * s;
      var isFire = i % 3 !== 0;
      spawn(
        isFire ? 'fire' : 'smoke',
        x, y, Math.cos(ang) * spd, Math.sin(ang) * spd,
        (isFire ? 10 : 12) * s, (isFire ? 2 : 20) * s,
        isFire ? 0.32 : 0.55,
        isFire ? (i % 2 === 0 ? '#f97316' : '#fde047') : '#334155',
        isFire ? 0.95 : 0.65
      );
    }
  }

  function emitImpactSparks(x, y, color) {
    for (var i = 0; i < 5; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 60 + Math.random() * 110;
      spawn('spark', x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, 3, 0.5, 0.2, color || '#fbbf24', 1);
    }
  }

  function emitDust(x, y, color) {
    spawn('dust', x, y, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, 5, 11, 0.36, color || 'rgba(148,134,108,0.45)', 0.45);
  }

  function update(dt) {
    for (var i = 0; i < POOL_SIZE; i++) {
      var p = items[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
  }

  function render(ctx) {
    for (var i = 0; i < POOL_SIZE; i++) {
      var p = items[i];
      if (!p.active) continue;
      var t = 1 - p.life / p.maxLife;
      var r = p.size + (p.endSize - p.size) * t;
      var a = p.alpha * (1 - t);
      if (a <= 0.01 || r <= 0.2) continue;
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 4 * (1 - t));
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  return {
    clear: clear,
    spawn: spawn,
    emitMuzzleFlash: emitMuzzleFlash,
    emitExplosion: emitExplosion,
    emitImpactSparks: emitImpactSparks,
    emitDust: emitDust,
    update: update,
    render: render
  };
})();
