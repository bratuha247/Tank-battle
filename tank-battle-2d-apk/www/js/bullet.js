window.TankBullets = (function () {
  var POOL_SIZE = 160;
  var items = [];
  var cursor = 0;

  for (var i = 0; i < POOL_SIZE; i++) {
    items.push({
      active: false, team: 'player', kind: 'shell',
      x: 0, y: 0, prevX: 0, prevY: 0, vx: 0, vy: 0,
      damage: 20, radius: 5, splashRadius: 0, life: 2, color: '#fde047'
    });
  }

  function clear() {
    for (var i = 0; i < POOL_SIZE; i++) items[i].active = false;
  }

  function spawn(opts) {
    var b = items[cursor];
    cursor = (cursor + 1) % POOL_SIZE;
    b.active = true;
    b.team = opts.team;
    b.kind = opts.kind || 'shell';
    b.x = opts.x;
    b.y = opts.y;
    b.prevX = opts.x;
    b.prevY = opts.y;
    b.vx = Math.cos(opts.angle) * opts.speed;
    b.vy = Math.sin(opts.angle) * opts.speed;
    b.damage = opts.damage;
    b.radius = opts.radius || (b.kind === 'rocket' ? 7 : b.kind === 'boss_orb' ? 8 : 4.5);
    b.splashRadius = opts.splashRadius || (b.kind === 'rocket' ? 90 : 0);
    b.life = opts.life || 2.1;
    b.color = opts.color || (b.team === 'player' ? (b.kind === 'rocket' ? '#fb923c' : '#fde047') : '#ef4444');
  }

  function update(dt, worldW, worldH) {
    for (var i = 0; i < POOL_SIZE; i++) {
      var b = items[i];
      if (!b.active) continue;
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.y < -20 || b.x > worldW + 20 || b.y > worldH + 20) {
        b.active = false;
      }
    }
  }

  function render(ctx) {
    for (var i = 0; i < POOL_SIZE; i++) {
      var b = items[i];
      if (!b.active) continue;
      ctx.save();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.radius * 1.15;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(b.prevX - b.vx * 0.015, b.prevY - b.vy * 0.015);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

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

  return { items: items, clear: clear, spawn: spawn, update: update, render: render };
})();
