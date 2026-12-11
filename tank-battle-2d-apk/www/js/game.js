window.TankGame = (function () {
  var canvas = null, ctx = null, callbacks = null;
  var mission = null, stats = null, arena = null, player = null;
  var enemies = [], pendingQueue = [], nextEnemyId = 1;
  var rafId = null, lastTime = 0, running = false, paused = false, ended = false;
  var pendingDefeat = false, deathDelay = 0, hitstop = 0, trauma = 0;
  var camX = 0, camY = 0, viewW = 1280, viewH = 720;
  var timeElapsed = 0, kills = 0, bossesKilled = 0, damageDealt = 0, damageTaken = 0;
  var shotsFired = 0, cratesDestroyed = 0, totalEnemies = 0, revivedUsed = false, hasExtraLife = false;
  var keys = {}, joyVec = { x: 0, y: 0 }, touchFiring = false, mouseDown = false, mouseX = 0, mouseY = 0, mouseActive = false;

  var BIOMES = {
    forest: { ground: '#2a3a26', patch: '#22301f' },
    desert: { ground: '#6d5736', patch: '#5d492c' },
    urban: { ground: '#30363f', patch: '#262b33' },
    arctic: { ground: '#6f8596', patch: '#5c7282' },
    volcanic: { ground: '#2d2326', patch: '#23191c' }
  };

  function seededRng(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  function buildArena(m) {
    var w = 1800, h = 1300, rng = seededRng(m.mapSeed);
    var spawn = { x: m.type === 'protect_target' ? w * 0.5 : 220, y: m.type === 'protect_target' ? h * 0.5 + 120 : h * 0.5 };
    var zone = m.type === 'reach_extraction' ? { x: w - 170, y: h * 0.5, radius: 74 } :
      m.type === 'escort' ? { x: w - 190, y: h * 0.5, radius: 70 } : null;
    var ally = m.type === 'protect_target' ? { x: w * 0.5, y: h * 0.5, hp: 450 + m.id * 5, maxHp: 450 + m.id * 5, radius: 38, mobile: false, angle: 0 } :
      m.type === 'escort' ? { x: 240, y: h * 0.5 - 90, targetX: w - 190, targetY: h * 0.5, hp: 400 + m.id * 4, maxHp: 400 + m.id * 4, radius: 26, mobile: true, angle: 0 } : null;

    var obs = [], count = 26 + Math.min(18, Math.floor(m.id * 0.2));
    for (var i = 0; i < count; i++) {
      var r = rng(), kind = 'crate', ow = 48, oh = 48, dest = true, hp = 45, exp = false;
      if (r < 0.28) { kind = 'crate'; }
      else if (r < 0.46) { kind = 'barrel'; ow = 36; oh = 36; hp = 25; exp = true; }
      else if (r < 0.62) { kind = 'sandbag'; ow = 78; oh = 36; hp = 90; }
      else if (r < 0.82) { kind = 'rock'; ow = 66; oh = 60; dest = false; hp = 9999; }
      else { kind = 'building'; ow = 102; oh = 86; dest = false; hp = 9999; }

      var x = 140 + rng() * (w - 280 - ow);
      var y = 120 + rng() * (h - 240 - oh);
      var cx = x + ow / 2, cy = y + oh / 2;
      if (Math.hypot(cx - spawn.x, cy - spawn.y) < 190) continue;
      if (zone && Math.hypot(cx - zone.x, cy - zone.y) < 140) continue;
      if (ally && Math.hypot(cx - ally.x, cy - ally.y) < 150) continue;
      obs.push({ kind: kind, x: x, y: y, w: ow, h: oh, destructible: dest, hp: hp, explosive: exp });
    }
    return { width: w, height: h, biome: m.biome, spawn: spawn, obstacles: obs, zone: zone, ally: ally };
  }

  function init(canvasEl, cb) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    callbacks = cb;
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', function (e) { keys[e.code] = true; if (e.code === 'KeyQ') fireRocket(); if (e.code === 'KeyF') fireEmp(); });
    window.addEventListener('keyup', function (e) { keys[e.code] = false; });
    window.addEventListener('blur', clearInputs);
    canvas.addEventListener('mousemove', function (e) { var r = canvas.getBoundingClientRect(); mouseX = e.clientX - r.left; mouseY = e.clientY - r.top; mouseActive = true; });
    canvas.addEventListener('mousedown', function () { mouseDown = true; });
    window.addEventListener('mouseup', function () { mouseDown = false; });
  }

  function resize() {
    if (!canvas) return;
    var r = canvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    viewW = Math.max(320, Math.round(r.width || window.innerWidth));
    viewH = Math.max(240, Math.round(r.height || window.innerHeight));
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function clearInputs() { keys = {}; mouseDown = false; touchFiring = false; joyVec = { x: 0, y: 0 }; }

  function start(m, playerStats, extraLife) {
    mission = m; stats = playerStats; arena = buildArena(m);
    player = window.TankPlayer.create(arena.spawn.x, arena.spawn.y, stats);
    window.TankBullets.clear();
    window.TankParticles.clear();
    enemies = []; pendingQueue = []; nextEnemyId = 1;
    timeElapsed = 0; kills = 0; bossesKilled = 0; damageDealt = 0; damageTaken = 0;
    shotsFired = 0; cratesDestroyed = 0; revivedUsed = false; hasExtraLife = extraLife;
    ended = false; paused = false; pendingDefeat = false; deathDelay = 0; hitstop = 0; trauma = 0;

    var q = [];
    ['light', 'heavy', 'sniper', 'bomber', 'boss'].forEach(function (t) {
      for (var i = 0; i < (m.enemies[t] || 0); i++) q.push(t);
    });
    totalEnemies = q.length;
    var first = q.splice(0, Math.min(6, q.length));
    pendingQueue = q;
    first.forEach(spawnEnemy);

    camX = Math.max(0, player.x - viewW / 2);
    camY = Math.max(0, player.y - viewH / 2);
    running = true;
    lastTime = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function spawnEnemy(type) {
    for (var i = 0; i < 16; i++) {
      var x = 450 + Math.random() * (arena.width - 580);
      var y = 120 + Math.random() * (arena.height - 240);
      if (Math.hypot(x - player.x, y - player.y) > 320 && !collidesObs(x, y, 30)) {
        enemies.push(window.TankEnemies.create(nextEnemyId++, type, x, y, mission.id));
        return;
      }
    }
    enemies.push(window.TankEnemies.create(nextEnemyId++, type, arena.width - 160, arena.height * 0.5, mission.id));
  }

  function collidesObs(x, y, rad) {
    for (var i = 0; i < arena.obstacles.length; i++) {
      var o = arena.obstacles[i];
      if (o.hp <= 0) continue;
      var cx = Math.max(o.x, Math.min(x, o.x + o.w));
      var cy = Math.max(o.y, Math.min(y, o.y + o.h));
      if (Math.hypot(x - cx, y - cy) < rad) return true;
    }
    return false;
  }

  function moveWithObs(a, dx, dy) {
    a.x += dx; if (collidesObs(a.x, a.y, a.radius)) a.x -= dx;
    a.y += dy; if (collidesObs(a.x, a.y, a.radius)) a.y -= dy;
    a.x = Math.max(a.radius + 8, Math.min(arena.width - a.radius - 8, a.x));
    a.y = Math.max(a.radius + 8, Math.min(arena.height - a.radius - 8, a.y));
  }

  function lerpAngle(a, b, t) {
    var d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * Math.min(1, t);
  }

  function fireRocket() {
    if (!running || paused || ended || !player || player.rocketCooldown > 0) return;
    player.rocketCooldown = player.rocketMaxCooldown;
    var mx = player.x + Math.cos(player.turretAngle) * 32;
    var my = player.y + Math.sin(player.turretAngle) * 32;
    window.TankBullets.spawn({ team: 'player', kind: 'rocket', x: mx, y: my, angle: player.turretAngle, speed: 460, damage: stats.rocketDamage * (player.damageBoostTimer > 0 ? 2 : 1), splashRadius: 92 });
    window.TankParticles.emitMuzzleFlash(mx, my, player.turretAngle);
    window.TankAudio.playRocket();
    shotsFired += 1;
  }

  function fireEmp() {
    if (!running || paused || ended || !player || player.empCooldown > 0) return;
    player.empCooldown = player.empMaxCooldown;
    window.TankParticles.spawn('ring', player.x, player.y, 0, 0, 20, 210, 0.38, '#38bdf8', 0.95);
    window.TankAudio.playPowerUp();
    enemies.forEach(function (e) {
      if (e.koTimer <= 0 && Math.hypot(e.x - player.x, e.y - player.y) <= 210) {
        e.empStunTimer = 2.6;
        damageEnemy(e, stats.empDamage);
      }
    });
  }

  function usePowerUp(id) {
    if (!running || paused || ended || !player) return false;
    if (id === 'repair_kit') { if (player.hp >= player.maxHp) return false; player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.6)); }
    else if (id === 'shield_boost') player.shieldBoostTimer = 8;
    else if (id === 'damage_boost') player.damageBoostTimer = 10;
    else if (id === 'speed_boost') player.speedBoostTimer = 10;
    else return false;
    window.TankAudio.playPowerUp();
    return true;
  }

  function revivePlayer() {
    if (revivedUsed || !player) return;
    revivedUsed = true;
    ended = false; pendingDefeat = false; deathDelay = 0;
    player.hp = player.maxHp; player.shield = player.maxShield; player.invulnTimer = 3.0; player.ammo = player.maxAmmo;
    window.TankParticles.emitExplosion(player.x, player.y, 1.3);
    window.TankAudio.playPowerUp();
    lastTime = performance.now();
    if (!running) { running = true; rafId = requestAnimationFrame(loop); }
  }

  function damageEnemy(e, amt) {
    e.hp -= amt; e.hitFlash = 0.08; damageDealt += amt;
    window.TankParticles.emitImpactSparks(e.x, e.y);
    window.TankAudio.playHitMetal();
    if (e.hp <= 0 && e.koTimer <= 0) {
      e.koTimer = 0.01; kills += 1; if (e.type === 'boss') bossesKilled += 1;
      hitstop = e.type === 'boss' ? 0.075 : 0.035;
      trauma = Math.min(1, trauma + 0.35);
      window.TankParticles.emitExplosion(e.x, e.y, e.type === 'boss' ? 2 : 1.1);
      window.TankAudio.playExplosion(e.type === 'boss' ? 1.8 : 1);
    }
  }

  function damagePlayer(amt) {
    if (player.invulnTimer > 0 || player.shieldBoostTimer > 0) return;
    var rem = amt;
    if (player.shield > 0) { var abs = Math.min(player.shield, rem); player.shield -= abs; rem -= abs; }
    player.shieldRegenDelay = 3.5;
    if (rem > 0) {
      player.hp = Math.max(0, player.hp - rem);
      damageTaken += rem; player.hitFlash = 0.1; trauma = Math.min(1, trauma + 0.32);
      window.TankAudio.playHitMetal();
      window.TankAudio.vibrate(35);
    }
    if (player.hp <= 0) {
      if (hasExtraLife) {
        hasExtraLife = false; player.hp = Math.round(player.maxHp * 0.6); player.invulnTimer = 2.5;
        callbacks.onExtraLifeUsed();
      } else {
        window.TankParticles.emitExplosion(player.x, player.y, 1.6);
        window.TankAudio.playExplosion(1.5);
        pendingDefeat = true; deathDelay = 0.55;
      }
    }
  }

  function update(dt) {
    trauma = Math.max(0, trauma - dt * 1.9);
    window.TankParticles.update(dt);
    if (pendingDefeat) { deathDelay -= dt; if (deathDelay <= 0 && !ended) finish(false); return; }
    if (ended) return;
    if (hitstop > 0) { hitstop -= dt; return; }

    timeElapsed += dt;
    var p = player;
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.recoilOffset = Math.max(0, p.recoilOffset - dt * 36);
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    p.rocketCooldown = Math.max(0, p.rocketCooldown - dt);
    p.empCooldown = Math.max(0, p.empCooldown - dt);
    p.shieldBoostTimer = Math.max(0, p.shieldBoostTimer - dt);
    p.damageBoostTimer = Math.max(0, p.damageBoostTimer - dt);
    p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
    p.shieldRegenDelay = Math.max(0, p.shieldRegenDelay - dt);
    if (stats.autoRepairPerSec > 0 && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + stats.autoRepairPerSec * dt);
    if (p.maxShield > 0 && p.shieldRegenDelay <= 0 && p.shield < p.maxShield) p.shield = Math.min(p.maxShield, p.shield + 12 * dt);
    if (p.reloadTimer > 0) { p.reloadTimer -= dt; if (p.reloadTimer <= 0) p.ammo = p.maxAmmo; }

    var mx = joyVec.x, my = joyVec.y;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1;
    if (keys.KeyD || keys.ArrowRight) mx += 1;
    if (keys.KeyW || keys.ArrowUp) my -= 1;
    if (keys.KeyS || keys.ArrowDown) my += 1;
    var mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    var spd = stats.speed * (p.speedBoostTimer > 0 ? 1.45 : 1);
    if (mag > 0.08) {
      p.bodyAngle = lerpAngle(p.bodyAngle, Math.atan2(my, mx), 12 * dt);
      moveWithObs(p, mx * spd * dt, my * spd * dt);
    }

    if (mouseActive && !touchFiring && Math.hypot(joyVec.x, joyVec.y) < 0.05) {
      p.turretAngle = Math.atan2(mouseY + camY - p.y, mouseX + camX - p.x);
    } else {
      var near = null, bd = 560;
      enemies.forEach(function (e) { if (e.koTimer <= 0) { var d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; near = e; } } });
      if (near && (touchFiring || keys.Space)) p.turretAngle = Math.atan2(near.y - p.y, near.x - p.x);
      else if (mag > 0.15) p.turretAngle = lerpAngle(p.turretAngle, p.bodyAngle, 14 * dt);
    }

    if ((mouseDown || keys.Space || touchFiring) && p.fireCooldown <= 0 && p.reloadTimer <= 0) {
      if (p.ammo <= 0) p.reloadTimer = p.reloadDuration;
      else {
        p.ammo -= 1; if (p.ammo === 0) p.reloadTimer = p.reloadDuration;
        p.fireCooldown = 1 / stats.fireRate; p.recoilOffset = 6; shotsFired += 1;
        var fx = p.x + Math.cos(p.turretAngle) * 32, fy = p.y + Math.sin(p.turretAngle) * 32;
        window.TankBullets.spawn({ team: 'player', kind: 'shell', x: fx, y: fy, angle: p.turretAngle, speed: 560, damage: stats.damage * (p.damageBoostTimer > 0 ? 2 : 1) });
        window.TankParticles.emitMuzzleFlash(fx, fy, p.turretAngle);
        window.TankAudio.playCannon(false);
      }
    }

    if (arena.ally && arena.ally.mobile && arena.ally.hp > 0) {
      var adx = arena.ally.targetX - arena.ally.x, ady = arena.ally.targetY - arena.ally.y;
      if (Math.hypot(adx, ady) > 16) {
        var ang = Math.atan2(ady, adx);
        arena.ally.angle = ang;
        arena.ally.x += Math.cos(ang) * 44 * dt;
        arena.ally.y += Math.sin(ang) * 44 * dt;
      }
    }

    var attackers = 0;
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.koTimer > 0) { e.koTimer += dt; if (e.koTimer >= 0.35) enemies.splice(i, 1); continue; }
      if (e.empStunTimer > 0) { e.empStunTimer -= dt; continue; }

      var tgt = arena.ally && Math.hypot(e.x - arena.ally.x, e.y - arena.ally.y) < Math.hypot(e.x - p.x, e.y - p.y) ? arena.ally : p;
      var dist = Math.hypot(tgt.x - e.x, tgt.y - e.y) || 1;
      var angT = Math.atan2(tgt.y - e.y, tgt.x - e.x);
      e.turretAngle = lerpAngle(e.turretAngle, angT, 6 * dt);

      var emx = 0, emy = 0;
      if (e.type === 'bomber') {
        emx = Math.cos(angT); emy = Math.sin(angT);
        if (dist < e.radius + p.radius + 10) { e.koTimer = 0.01; kills += 1; window.TankParticles.emitExplosion(e.x, e.y, 1.4); window.TankAudio.playExplosion(1.3); damagePlayer(e.damage); continue; }
      } else if (e.type === 'sniper' && dist < 260) { emx = -Math.cos(angT); emy = -Math.sin(angT); }
      else if (dist > 220) { emx = Math.cos(angT); emy = Math.sin(angT); }

      if (Math.hypot(emx, emy) > 0.05) {
        e.bodyAngle = lerpAngle(e.bodyAngle, Math.atan2(emy, emx), 8 * dt);
        moveWithObs(e, emx * e.speed * dt, emy * e.speed * dt);
      }

      if (e.type !== 'bomber' && dist < 560) {
        if (e.isWindingUp) {
          e.windupTimer -= dt;
          if (e.windupTimer <= 0) {
            e.isWindingUp = false; e.fireCooldown = e.fireInterval;
            var emx2 = e.x + Math.cos(e.turretAngle) * (e.radius + 8), emy2 = e.y + Math.sin(e.turretAngle) * (e.radius + 8);
            if (e.type === 'boss') {
              [-0.2, 0, 0.2].forEach(function (off) { window.TankBullets.spawn({ team: 'enemy', kind: 'boss_orb', x: emx2, y: emy2, angle: e.turretAngle + off, speed: 330, damage: e.damage }); });
            } else {
              window.TankBullets.spawn({ team: 'enemy', kind: 'sniper', x: emx2, y: emy2, angle: e.turretAngle, speed: 500, damage: e.damage });
            }
          }
        } else {
          e.fireCooldown -= dt;
          if (e.fireCooldown <= 0 && attackers < 4) {
            attackers += 1;
            if (e.type === 'sniper' || e.type === 'boss') { e.isWindingUp = true; e.windupTimer = 0.5; }
            else {
              e.fireCooldown = e.fireInterval;
              var bx = e.x + Math.cos(e.turretAngle) * (e.radius + 8), by = e.y + Math.sin(e.turretAngle) * (e.radius + 8);
              window.TankBullets.spawn({ team: 'enemy', kind: 'shell', x: bx, y: by, angle: e.turretAngle, speed: 340, damage: e.damage });
            }
          }
        }
      }
    }

    window.TankBullets.update(dt, arena.width, arena.height);
    resolveCollisions();

    var alive = enemies.filter(function (e) { return e.koTimer <= 0; }).length;
    if (pendingQueue.length > 0 && alive <= 2) {
      pendingQueue.splice(0, 6).forEach(spawnEnemy);
    }

    if ((mission.type === 'survive' || mission.type === 'protect_target') && timeElapsed >= mission.targetDuration) finish(true);
    else if ((mission.type === 'destroy_all' || mission.type === 'boss' || mission.type === 'defend_waves') && alive === 0 && pendingQueue.length === 0) finish(true);
    else if (mission.type === 'timed_elimination') {
      if (alive === 0 && pendingQueue.length === 0) finish(true);
      else if (timeElapsed >= mission.timeLimit) finish(false);
    } else if (mission.type === 'reach_extraction' && arena.zone && Math.hypot(p.x - arena.zone.x, p.y - arena.zone.y) <= arena.zone.radius) finish(true);
    else if (mission.type === 'escort' && arena.ally && arena.zone && Math.hypot(arena.ally.x - arena.zone.x, arena.ally.y - arena.zone.y) <= arena.zone.radius) finish(true);

    camX = Math.max(0, Math.min(arena.width - viewW, camX + (p.x - viewW / 2 - camX) * (1 - Math.exp(-8 * dt))));
    camY = Math.max(0, Math.min(arena.height - viewH, camY + (p.y - viewH / 2 - camY) * (1 - Math.exp(-8 * dt))));
    callbacks.onHud({
      hp: Math.round(p.hp), maxHp: p.maxHp, shield: Math.round(p.shield), maxShield: p.maxShield,
      ammo: p.ammo, maxAmmo: p.maxAmmo, reloading: p.reloadTimer > 0,
      rocketReadyPct: 1 - p.rocketCooldown / p.rocketMaxCooldown, empReadyPct: 1 - p.empCooldown / p.empMaxCooldown,
      objectiveText: mission.objectiveText + ' · ' + Math.floor(timeElapsed) + 's'
    });
  }

  function resolveCollisions() {
    var bullets = window.TankBullets.items;
    for (var i = 0; i < bullets.length; i++) {
      var b = bullets[i];
      if (!b.active) continue;
      var hitObs = null;
      for (var j = 0; j < arena.obstacles.length; j++) {
        var o = arena.obstacles[j];
        if (o.hp > 0 && b.x + b.radius > o.x && b.x - b.radius < o.x + o.w && b.y + b.radius > o.y && b.y - b.radius < o.y + o.h) { hitObs = o; break; }
      }
      if (hitObs) {
        b.active = false;
        window.TankParticles.emitImpactSparks(b.x, b.y);
        if (hitObs.destructible) {
          hitObs.hp -= b.damage;
          if (hitObs.hp <= 0) {
            cratesDestroyed += 1;
            window.TankParticles.emitExplosion(hitObs.x + hitObs.w / 2, hitObs.y + hitObs.h / 2, hitObs.explosive ? 1.5 : 0.7);
            if (hitObs.explosive) window.TankAudio.playExplosion(1.2);
          }
        }
        continue;
      }
      if (b.team === 'player') {
        for (var k = 0; k < enemies.length; k++) {
          var e = enemies[k];
          if (e.koTimer <= 0 && Math.hypot(b.x - e.x, b.y - e.y) <= b.radius + e.radius) {
            b.active = false;
            if (b.splashRadius > 0) {
              window.TankParticles.emitExplosion(b.x, b.y, 1.2);
              enemies.forEach(function (e2) { if (e2.koTimer <= 0 && Math.hypot(e2.x - b.x, e2.y - b.y) <= b.splashRadius) damageEnemy(e2, b.damage); });
            } else damageEnemy(e, b.damage);
            break;
          }
        }
      } else if (Math.hypot(b.x - player.x, b.y - player.y) <= b.radius + player.radius) {
        b.active = false; damagePlayer(b.damage);
      } else if (arena.ally && arena.ally.hp > 0 && Math.hypot(b.x - arena.ally.x, b.y - arena.ally.y) <= b.radius + arena.ally.radius) {
        b.active = false; arena.ally.hp -= b.damage; if (arena.ally.hp <= 0) { pendingDefeat = true; deathDelay = 0.5; }
      }
    }
  }

  function finish(victory) {
    if (ended) return;
    ended = true; clearInputs();
    var stars = window.TankMissions.calculateStars(mission, { victory: victory, timeElapsed: timeElapsed, damageTaken: damageTaken, maxHp: player.maxHp, revivedUsed: revivedUsed });
    var mult = stars === 3 ? 1.25 : stars === 2 ? 1.1 : 1;
    var coins = victory ? Math.round(mission.rewards.coins * mult + kills * 6) : Math.round(kills * 4);
    var gems = victory ? mission.rewards.gems : 0;
    if (victory) window.TankAudio.playVictory(); else window.TankAudio.playDefeat();
    callbacks.onEnd({
      missionId: mission.id, victory: victory, timeElapsed: Number(timeElapsed.toFixed(1)),
      kills: kills, bossesKilled: bossesKilled, damageDealt: Math.round(damageDealt),
      damageTaken: Math.round(damageTaken), maxHp: player.maxHp, shotsFired: shotsFired,
      cratesDestroyed: cratesDestroyed, revivedUsed: revivedUsed, starsEarned: stars,
      coinsEarned: coins, gemsEarned: gems
    });
  }

  function render() {
    var b = BIOMES[arena.biome] || BIOMES.forest;
    var sm = trauma * trauma * 14;
    ctx.save();
    ctx.fillStyle = b.ground;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.translate(-camX + (Math.random() * 2 - 1) * sm, -camY + (Math.random() * 2 - 1) * sm);
    ctx.fillStyle = b.patch;
    for (var gx = 120; gx < arena.width; gx += 280) for (var gy = 100; gy < arena.height; gy += 240) ctx.fillRect(gx, gy, 90, 58);

    if (arena.zone) {
      ctx.strokeStyle = '#10b981'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(arena.zone.x, arena.zone.y, arena.zone.radius, 0, Math.PI * 2); ctx.stroke();
    }
    if (arena.ally) {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(arena.ally.x - 24, arena.ally.y - 24, 48, 48);
    }
    arena.obstacles.forEach(function (o) {
      if (o.hp <= 0) return;
      ctx.fillStyle = o.kind === 'barrel' ? '#dc2626' : o.kind === 'crate' ? '#92400e' : o.kind === 'sandbag' ? '#a18867' : '#475569';
      ctx.fillRect(o.x, o.y, o.w, o.h);
    });
    enemies.forEach(function (e) { window.TankEnemies.render(ctx, e); });
    window.TankPlayer.render(ctx, player, stats);
    window.TankBullets.render(ctx);
    window.TankParticles.render(ctx);
    ctx.restore();
  }

  function loop(now) {
    if (!running) return;
    var dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    if (!paused) update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  return {
    init: init, start: start,
    setPaused: function (p) { paused = p; if (!p) lastTime = performance.now(); else clearInputs(); },
    stop: function () { running = false; if (rafId) cancelAnimationFrame(rafId); },
    setJoy: function (x, y) { joyVec = { x: x, y: y }; },
    setFire: function (f) { touchFiring = f; },
    fireRocket: fireRocket, fireEmp: fireEmp, usePowerUp: usePowerUp,
    canRevive: function () { return !revivedUsed; },
    revivePlayer: revivePlayer
  };
})();
