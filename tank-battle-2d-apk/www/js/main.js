(function () {
  var save = window.TankSave.load();
  var activeMission = window.TankMissions.getById(save.highestUnlockedMission);

  window.TankAudio.setSettings(save.settings);
  window.TankAds.init();

  function el(id) { return document.getElementById(id); }

  // Animated intro background tank loop
  (function startIntroBackdrop() {
    var c = el('intro-canvas');
    var ctx = c.getContext('2d');
    var tankX = -100, last = performance.now();
    function resize() { c.width = window.innerWidth; c.height = window.innerHeight; }
    resize();
    window.addEventListener('resize', resize);
    function tick(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (window.TankUI.getScreen() !== 'playing') {
        tankX += dt * 58;
        if (tankX > c.width + 120) tankX = -120;
        var g = ctx.createLinearGradient(0, 0, 0, c.height);
        g.addColorStop(0, '#070b14'); g.addColorStop(0.6, '#172030'); g.addColorStop(1, '#111827');
        ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#0f141d'; ctx.fillRect(0, c.height - 40, c.width, 40);
        ctx.save(); ctx.translate(tankX, c.height - 62);
        ctx.fillStyle = '#5a7438'; ctx.fillRect(-40, -12, 80, 22);
        ctx.fillStyle = '#111827'; ctx.fillRect(-44, 6, 88, 16);
        ctx.fillStyle = '#6f8f45'; ctx.fillRect(-20, -26, 40, 14);
        ctx.fillStyle = '#364622'; ctx.fillRect(16, -21, 48, 6);
        ctx.restore();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  function deploy(m) {
    activeMission = m;
    window.TankAudio.unlock();
    window.TankAudio.playUiClick();
    window.TankUI.hideModal();
    window.TankUI.showScreen('playing');
    el('hud-mission-title').textContent = 'Mission ' + m.id + ': ' + m.name;
    if (save.settings.music) window.TankAudio.startMusic();
    window.TankGame.start(m, window.TankShop.computeStats(save), (save.powerUps.extra_life || 0) > 0);
  }

  window.TankGame.init(el('game-canvas'), {
    onHud: function (h) { window.TankUI.updateHud(h, save); },
    onExtraLifeUsed: function () { save.powerUps.extra_life = Math.max(0, (save.powerUps.extra_life || 0) - 1); window.TankSave.persist(save); },
    onEnd: function (res) {
      save = window.TankSave.applyResult(save, res);
      if (res.victory) {
        var nextBtn = res.missionId < 100 ? '<button id="v-next" class="rivet-btn btn-green">NEXT MISSION</button>' : '';
        window.TankUI.showModal('<h2 style="color:#34d399;">MISSION COMPLETE</h2><div style="font-size:28px;color:#fbbf24;">' + '★'.repeat(res.starsEarned) + '☆'.repeat(3 - res.starsEarned) + '</div><p>Time: ' + res.timeElapsed + 's · Kills: ' + res.kills + '</p><p style="color:#fbbf24;font-weight:bold;">+' + res.coinsEarned + ' Coins' + (res.gemsEarned ? (' · +' + res.gemsEarned + ' Gems') : '') + '</p>' + nextBtn + '<button id="v-map" class="rivet-btn btn-blue">RETURN TO MAP</button>');
        if (res.missionId < 100) el('v-next').onclick = function () { deploy(window.TankMissions.getById(res.missionId + 1)); };
        el('v-map').onclick = function () { window.TankUI.hideModal(); window.TankAudio.stopMusic(); window.TankUI.showScreen('missions'); window.TankUI.renderMissions(save, deploy); };
      } else {
        var reviveBtn = (window.TankGame.canRevive() && window.TankAds.isOnline()) ? '<button id="g-revive" class="rivet-btn btn-green">WATCH AD TO REVIVE (FULL HP)</button>' : '';
        window.TankUI.showModal('<h2 style="color:#f43f5e;">MISSION FAILED</h2><p>Kills: ' + res.kills + ' · Survived: ' + res.timeElapsed + 's</p>' + reviveBtn + '<button id="g-retry" class="rivet-btn btn-amber">TRY AGAIN</button><button id="g-map" class="rivet-btn btn-slate">RETURN TO MAP</button>');
        if (el('g-revive')) {
          el('g-revive').onclick = async function () {
            el('g-revive').disabled = true;
            var r = await window.TankAds.showRewarded('revive');
            if (r.rewarded) {
              save.stats.adsWatched += 1; window.TankSave.persist(save);
              window.TankUI.hideModal(); window.TankGame.revivePlayer();
            } else {
              window.TankUI.toast(r.reason || 'Ad not available');
              el('g-revive').remove();
            }
          };
        }
        el('g-retry').onclick = function () { deploy(activeMission); };
        el('g-map').onclick = function () { window.TankUI.hideModal(); window.TankAudio.stopMusic(); window.TankUI.showScreen('missions'); window.TankUI.renderMissions(save, deploy); };
      }
    }
  });

  // Loading progress bar before intro
  var pct = 0;
  var loadInt = setInterval(function () {
    pct += 16;
    if (pct >= 100) {
      pct = 100;
      clearInterval(loadInt);
      el('loading-pct').textContent = '100%';
      el('loading-bar').style.width = '100%';
      setTimeout(function () { window.TankUI.renderMenu(save); window.TankUI.showScreen('title'); }, 180);
    } else {
      el('loading-pct').textContent = pct + '%';
      el('loading-bar').style.width = pct + '%';
    }
  }, 75);

  // Menu Navigation
  el('btn-play').onclick = function () { deploy(window.TankMissions.getById(save.highestUnlockedMission)); };
  el('btn-missions').onclick = function () { window.TankAudio.playUiClick(); window.TankUI.showScreen('missions'); window.TankUI.renderMissions(save, deploy); };
  el('btn-shop').onclick = function () {
    window.TankAudio.playUiClick(); window.TankUI.showScreen('shop');
    var refreshShop = function () { window.TankUI.renderShop(save, refreshShop, handleShopAd); };
    refreshShop();
  };
  el('btn-achievements').onclick = function () {
    window.TankAudio.playUiClick(); window.TankUI.showScreen('achievements');
    var refreshAch = function () { window.TankUI.renderAchievements(save, refreshAch); };
    refreshAch();
  };
  el('btn-settings').onclick = function () {
    window.TankAudio.playUiClick(); window.TankUI.showScreen('settings');
    var refreshSet = function () {
      window.TankAudio.setSettings(save.settings);
      window.TankUI.renderSettings(save, refreshSet, function () { save = window.TankSave.reset(); refreshSet(); window.TankUI.toast('Progress reset.'); });
    };
    refreshSet();
  };
  el('btn-daily').onclick = function () {
    if (window.TankSave.claimDaily(save)) {
      window.TankAudio.playPowerUp(); window.TankUI.renderMenu(save); window.TankUI.toast('+300 Coins & +2 Gems!');
    }
  };

  function backToMenu() { window.TankAudio.playUiClick(); window.TankUI.renderMenu(save); window.TankUI.showScreen('title'); }
  el('btn-missions-back').onclick = backToMenu;
  el('btn-shop-back').onclick = backToMenu;
  el('btn-ach-back').onclick = backToMenu;
  el('btn-settings-back').onclick = backToMenu;

  async function handleShopAd(placement) {
    var r = await window.TankAds.showRewarded(placement);
    if (!r.rewarded) { window.TankUI.toast(r.reason || 'Ad not available'); return; }
    save.adCooldowns[placement] = Date.now();
    save.stats.adsWatched += 1;
    if (placement === 'bonus_coins') { save.coins += 500; save.stats.totalCoinsEarned += 500; window.TankUI.toast('+500 Coins!'); }
    else if (placement === 'free_repair') { save.powerUps.repair_kit = (save.powerUps.repair_kit || 0) + 1; window.TankUI.toast('+1 Free Repair Kit!'); }
    else { save.powerUps.shield_boost = (save.powerUps.shield_boost || 0) + 1; window.TankUI.toast('+1 Free Shield!'); }
    window.TankSave.persist(save);
    window.TankAudio.playPowerUp();
    window.TankUI.renderShop(save, function () { window.TankUI.renderShop(save, arguments.callee, handleShopAd); }, handleShopAd);
  }

  // Gameplay HUD & Multitouch Controls
  el('btn-hud-mute').onclick = function () {
    save.settings.sound = !save.settings.sound; window.TankSave.persist(save); window.TankAudio.setSettings(save.settings);
    el('btn-hud-mute').textContent = save.settings.sound ? 'SFX' : 'MUTE';
  };
  el('btn-hud-pause').onclick = function () {
    window.TankGame.setPaused(true);
    window.TankUI.showModal('<h3>MISSION PAUSED</h3><button id="p-res" class="rivet-btn btn-green">RESUME</button><button id="p-rst" class="rivet-btn btn-amber">RESTART</button><button id="p-map" class="rivet-btn btn-red">RETURN TO MAP</button>');
    el('p-res').onclick = function () { window.TankUI.hideModal(); window.TankGame.setPaused(false); };
    el('p-rst').onclick = function () { deploy(activeMission); };
    el('p-map').onclick = function () { window.TankUI.hideModal(); window.TankGame.stop(); window.TankAudio.stopMusic(); window.TankUI.showScreen('missions'); window.TankUI.renderMissions(save, deploy); };
  };

  var joyBase = el('joy-base'), joyKnob = el('joy-knob'), joyId = null;
  function updateJoy(cx, cy) {
    var r = joyBase.getBoundingClientRect(), maxR = r.width * 0.38;
    var dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
    var d = Math.hypot(dx, dy); if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    joyKnob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    window.TankGame.setJoy(dx / maxR, dy / maxR);
  }
  joyBase.addEventListener('pointerdown', function (e) { joyBase.setPointerCapture(e.pointerId); joyId = e.pointerId; updateJoy(e.clientX, e.clientY); });
  joyBase.addEventListener('pointermove', function (e) { if (joyId === e.pointerId) updateJoy(e.clientX, e.clientY); });
  joyBase.addEventListener('pointerup', function (e) { if (joyId === e.pointerId) { joyId = null; joyKnob.style.transform = ''; window.TankGame.setJoy(0, 0); } });

  var fireBtn = el('btn-fire-main');
  fireBtn.addEventListener('pointerdown', function (e) { fireBtn.setPointerCapture(e.pointerId); window.TankGame.setFire(true); });
  fireBtn.addEventListener('pointerup', function () { window.TankGame.setFire(false); });
  el('btn-fire-rocket').onclick = function () { window.TankGame.fireRocket(); };
  el('btn-fire-emp').onclick = function () { window.TankGame.fireEmp(); };
  el('btn-use-repair').onclick = function () {
    if ((save.powerUps.repair_kit || 0) > 0 && window.TankGame.usePowerUp('repair_kit')) {
      save.powerUps.repair_kit -= 1; save.stats.powerUpsUsed += 1; window.TankSave.persist(save);
    }
  };
  el('btn-use-shield').onclick = function () {
    if ((save.powerUps.shield_boost || 0) > 0 && window.TankGame.usePowerUp('shield_boost')) {
      save.powerUps.shield_boost -= 1; save.stats.powerUpsUsed += 1; window.TankSave.persist(save);
    }
  };

  // Capacitor Android Hardware Back Button Handling
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    window.Capacitor.Plugins.App.addListener('backButton', function () {
      var scr = window.TankUI.getScreen();
      if (scr === 'playing') el('btn-hud-pause').click();
      else if (scr === 'missions' || scr === 'shop' || scr === 'achievements' || scr === 'settings') backToMenu();
      else if (scr === 'title') window.Capacitor.Plugins.App.exitApp();
    });
  }
})();
