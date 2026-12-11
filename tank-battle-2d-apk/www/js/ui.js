window.TankUI = (function () {
  var currentScreen = 'loading';
  var selectedChapter = 1;
  var selectedMissionId = 1;
  var selectedShopTab = 'tanks';

  function el(id) { return document.getElementById(id); }

  function showScreen(name) {
    currentScreen = name;
    document.body.dataset.state = name;
    document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
    var target = el('screen-' + name);
    if (target) target.classList.add('active');
    var introCanvas = el('intro-canvas');
    var gameCanvas = el('game-canvas');
    if (name === 'playing') {
      introCanvas.classList.add('hidden');
      gameCanvas.classList.remove('hidden');
    } else {
      introCanvas.classList.remove('hidden');
      gameCanvas.classList.add('hidden');
    }
  }

  function toast(msg) {
    var box = el('toast-box');
    box.textContent = msg;
    box.classList.remove('hidden');
    clearTimeout(box._timer);
    box._timer = setTimeout(function () { box.classList.add('hidden'); }, 2200);
  }

  function showModal(html) {
    el('modal-box').innerHTML = html;
    el('modal-overlay').classList.remove('hidden');
  }

  function hideModal() {
    el('modal-overlay').classList.add('hidden');
  }

  function renderMenu(save) {
    var stats = window.TankShop.computeStats(save);
    var stars = Object.values(save.missionStars).reduce(function (a, b) { return a + b; }, 0);
    el('menu-active-tank').textContent = stats.tank.name;
    el('menu-coins').textContent = save.coins;
    el('menu-gems').textContent = save.gems;
    el('menu-stars').textContent = stars;
    el('menu-next-mission').textContent = save.highestUnlockedMission;
    var dailyBtn = el('btn-daily');
    var ready = window.TankSave.canClaimDaily(save);
    dailyBtn.disabled = !ready;
    dailyBtn.textContent = ready ? 'DAILY REWARD (+300)' : 'DAILY REWARD CLAIMED';
  }

  function renderMissions(save, onDeploy) {
    var totalStars = Object.values(save.missionStars).reduce(function (a, b) { return a + b; }, 0);
    el('missions-star-total').textContent = totalStars + ' / 300 Stars';

    var tabs = el('chapter-tabs');
    tabs.innerHTML = '';
    for (var ch = 1; ch <= 10; ch++) {
      (function (chapterNum) {
        var b = document.createElement('button');
        b.className = 'rivet-btn ' + (selectedChapter === chapterNum ? 'btn-amber' : 'btn-slate');
        b.textContent = 'Ch.' + chapterNum;
        b.onclick = function () { selectedChapter = chapterNum; selectedMissionId = (chapterNum - 1) * 10 + 1; renderMissions(save, onDeploy); };
        tabs.appendChild(b);
      })(ch);
    }

    var grid = el('missions-grid');
    grid.innerHTML = '';
    window.TankMissions.MISSIONS.filter(function (m) { return m.chapter === selectedChapter; }).forEach(function (m) {
      var unlocked = m.id <= save.highestUnlockedMission;
      var stars = save.missionStars[m.id] || 0;
      var btn = document.createElement('button');
      btn.className = 'steel-panel mission-node' + (selectedMissionId === m.id ? ' selected' : '') + (unlocked ? '' : ' locked');
      btn.innerHTML = '<strong>#' + m.id + (m.type === 'boss' ? ' BOSS' : '') + '</strong><span>' + m.name + '</span><span class="star-text">' + (unlocked ? ('★'.repeat(stars) + '☆'.repeat(3 - stars)) : 'LOCKED') + '</span>';
      btn.onclick = function () { selectedMissionId = m.id; renderMissions(save, onDeploy); };
      grid.appendChild(btn);
    });

    var m = window.TankMissions.getById(selectedMissionId);
    var unlocked = m.id <= save.highestUnlockedMission;
    var brief = el('mission-briefing');
    brief.innerHTML =
      '<div><div class="kicker">Chapter ' + m.chapter + ' · ' + m.chapterName + '</div><h3>Mission ' + m.id + ': ' + m.name + '</h3><p style="font-size:13px;color:#cbd5e1;margin-top:8px;">' + m.description + '</p><p style="font-size:13px;color:#34d399;margin-top:8px;font-weight:bold;">Objective: ' + m.objectiveText + '</p><p style="font-size:13px;color:#fbbf24;margin-top:6px;">Reward: +' + m.rewards.coins + ' Coins' + (m.rewards.gems ? ' · +' + m.rewards.gems + ' Gems' : '') + '</p></div>' +
      '<button id="btn-deploy-selected" class="rivet-btn btn-green" ' + (unlocked ? '' : 'disabled') + '>' + (unlocked ? ('DEPLOY MISSION ' + m.id) : 'LOCKED') + '</button>';
    if (unlocked) el('btn-deploy-selected').onclick = function () { onDeploy(m); };
  }

  function renderShop(save, onMutate, onWatchAd) {
    el('shop-coins').textContent = save.coins;
    el('shop-gems').textContent = save.gems;
    document.querySelectorAll('[data-shop-tab]').forEach(function (btn) {
      var tab = btn.getAttribute('data-shop-tab');
      btn.className = 'rivet-btn ' + (tab === selectedShopTab ? 'btn-amber' : 'btn-slate');
      btn.onclick = function () { selectedShopTab = tab; renderShop(save, onMutate, onWatchAd); };
    });

    var adStrip = el('shop-ad-strip');
    if (window.TankAds.isOnline()) {
      adStrip.classList.remove('hidden');
      adStrip.innerHTML =
        '<span style="font-size:12px;font-weight:bold;">Optional Rewarded Supply Drops:</span>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button id="ad-coins" class="rivet-btn btn-green" ' + (window.TankAds.isReady(save, 'bonus_coins') ? '' : 'disabled') + '>+500 Coins (Ad)</button>' +
        '<button id="ad-repair" class="rivet-btn btn-blue" ' + (window.TankAds.isReady(save, 'free_repair') ? '' : 'disabled') + '>Free Repair (Ad)</button>' +
        '<button id="ad-shield" class="rivet-btn btn-purple" ' + (window.TankAds.isReady(save, 'free_shield') ? '' : 'disabled') + '>Free Shield (Ad)</button>' +
        '</div>';
      el('ad-coins').onclick = function () { onWatchAd('bonus_coins'); };
      el('ad-repair').onclick = function () { onWatchAd('free_repair'); };
      el('ad-shield').onclick = function () { onWatchAd('free_shield'); };
    } else {
      adStrip.classList.add('hidden');
    }

    var grid = el('shop-grid');
    grid.innerHTML = '';
    if (selectedShopTab === 'tanks') {
      window.TankShop.TANKS.forEach(function (t) {
        var owned = save.ownedTanks.indexOf(t.id) !== -1;
        var eq = save.equippedTank === t.id;
        var card = document.createElement('div');
        card.className = 'steel-panel card-item';
        card.innerHTML = '<div><div class="kicker">' + t.role + '</div><h3>' + t.name + '</h3><p style="font-size:12px;color:#cbd5e1;">' + t.description + '</p><p style="font-size:12px;margin-top:6px;">HP:' + t.armor + ' DMG:' + t.damage + ' SPD:' + t.speed + '</p></div><button class="rivet-btn ' + (eq ? 'btn-slate' : owned ? 'btn-blue' : 'btn-green') + '">' + (eq ? 'EQUIPPED' : owned ? 'EQUIP' : (t.priceCoins + ' Coins' + (t.priceGems ? ' + ' + t.priceGems + 'G' : ''))) + '</button>';
        card.querySelector('button').onclick = function () {
          if (owned) { save.equippedTank = t.id; window.TankSave.persist(save); onMutate(); }
          else if (save.coins >= t.priceCoins && save.gems >= t.priceGems) {
            save.coins -= t.priceCoins; save.gems -= t.priceGems; save.ownedTanks.push(t.id); save.equippedTank = t.id;
            window.TankSave.persist(save); toast('Purchased ' + t.name + '!'); onMutate();
          } else toast('Not enough Coins or Gems');
        };
        grid.appendChild(card);
      });
    } else if (selectedShopTab === 'weapons' || selectedShopTab === 'armor') {
      window.TankShop.UPGRADES.filter(function (u) { return u.category === selectedShopTab; }).forEach(function (u) {
        var lvl = save.upgrades[u.id] || 0;
        var max = lvl >= u.maxLevel;
        var price = window.TankShop.getUpgradePrice(u, lvl);
        var card = document.createElement('div');
        card.className = 'steel-panel card-item';
        card.innerHTML = '<div><h3>' + u.name + ' (Lv.' + lvl + '/' + u.maxLevel + ')</h3><p style="font-size:12px;color:#cbd5e1;">' + u.description + '</p></div><button class="rivet-btn ' + (max ? 'btn-slate' : 'btn-amber') + '" ' + (max ? 'disabled' : '') + '>' + (max ? 'MAX LEVEL' : ('UPGRADE · ' + price + ' Coins')) + '</button>';
        card.querySelector('button').onclick = function () {
          if (!max && save.coins >= price) {
            save.coins -= price; save.upgrades[u.id] = lvl + 1;
            window.TankSave.persist(save); toast(u.name + ' Lv.' + (lvl + 1)); onMutate();
          } else if (!max) toast('Not enough Coins');
        };
        grid.appendChild(card);
      });
    } else if (selectedShopTab === 'skins') {
      window.TankShop.SKINS.forEach(function (s) {
        var owned = save.ownedSkins.indexOf(s.id) !== -1;
        var eq = save.equippedSkin === s.id;
        var card = document.createElement('div');
        card.className = 'steel-panel card-item';
        card.innerHTML = '<div><h3>' + s.name + '</h3><div style="height:28px;border-radius:6px;margin:8px 0;background:linear-gradient(90deg,' + s.primaryColor + ' 65%,' + s.secondaryColor + ' 65%)"></div><p style="font-size:12px;color:#cbd5e1;">' + s.description + '</p></div><button class="rivet-btn ' + (eq ? 'btn-slate' : owned ? 'btn-blue' : 'btn-green') + '">' + (eq ? 'ACTIVE' : owned ? 'APPLY' : (s.priceCoins + ' Coins')) + '</button>';
        card.querySelector('button').onclick = function () {
          if (owned) { save.equippedSkin = s.id; window.TankSave.persist(save); onMutate(); }
          else if (save.coins >= s.priceCoins && save.gems >= s.priceGems) {
            save.coins -= s.priceCoins; save.gems -= s.priceGems; save.ownedSkins.push(s.id); save.equippedSkin = s.id;
            window.TankSave.persist(save); toast('Unlocked ' + s.name); onMutate();
          } else toast('Not enough Coins or Gems');
        };
        grid.appendChild(card);
      });
    } else {
      window.TankShop.POWERUPS.forEach(function (p) {
        var card = document.createElement('div');
        card.className = 'steel-panel card-item';
        card.innerHTML = '<div><h3>' + p.name + ' (Owned: ' + (save.powerUps[p.id] || 0) + ')</h3><p style="font-size:12px;color:#cbd5e1;">' + p.description + '</p></div><button class="rivet-btn btn-green">BUY · ' + p.priceCoins + ' Coins</button>';
        card.querySelector('button').onclick = function () {
          if (save.coins >= p.priceCoins) {
            save.coins -= p.priceCoins; save.powerUps[p.id] = (save.powerUps[p.id] || 0) + 1;
            window.TankSave.persist(save); toast('Bought 1x ' + p.name); onMutate();
          } else toast('Not enough Coins');
        };
        grid.appendChild(card);
      });
    }
  }

  function renderAchievements(save, onMutate) {
    var list = window.TankAchievements.LIST;
    var done = list.filter(function (a) { return window.TankAchievements.getProgress(save, a) >= a.target; }).length;
    el('ach-count').textContent = done + ' / ' + list.length;
    var grid = el('ach-grid');
    grid.innerHTML = '';
    list.forEach(function (a) {
      var prog = Math.min(a.target, window.TankAchievements.getProgress(save, a));
      var claimed = save.claimedAchievements.indexOf(a.id) !== -1;
      var claimable = window.TankAchievements.isClaimable(save, a);
      var card = document.createElement('div');
      card.className = 'steel-panel card-item';
      card.innerHTML = '<div><h3>' + a.name + '</h3><p style="font-size:12px;color:#cbd5e1;">' + a.description + '</p><p class="tabular" style="font-size:12px;color:#fbbf24;margin-top:6px;">' + prog + ' / ' + a.target + ' · +' + a.rewardCoins + 'C +' + a.rewardGems + 'G</p></div><button class="rivet-btn ' + (claimable ? 'btn-green' : 'btn-slate') + '" ' + (claimable ? '' : 'disabled') + '>' + (claimed ? 'CLAIMED' : claimable ? 'CLAIM REWARD' : 'IN PROGRESS') + '</button>';
      if (claimable) {
        card.querySelector('button').onclick = function () {
          window.TankAchievements.claim(save, a.id);
          window.TankAudio.playPowerUp();
          toast('Claimed +' + a.rewardCoins + ' Coins!');
          onMutate();
        };
      }
      grid.appendChild(card);
    });
  }

  function renderSettings(save, onMutate, onReset) {
    var body = el('settings-body');
    body.innerHTML =
      '<div class="steel-panel card-item"><div style="display:flex;justify-content:space-between;align-items:center;"><strong>Sound Effects</strong><button id="tog-sfx" class="rivet-btn ' + (save.settings.sound ? 'btn-green' : 'btn-slate') + '">' + (save.settings.sound ? 'ON' : 'OFF') + '</button></div></div>' +
      '<div class="steel-panel card-item"><div style="display:flex;justify-content:space-between;align-items:center;"><strong>Battle Music</strong><button id="tog-mus" class="rivet-btn ' + (save.settings.music ? 'btn-green' : 'btn-slate') + '">' + (save.settings.music ? 'ON' : 'OFF') + '</button></div></div>' +
      '<div class="steel-panel card-item"><div style="display:flex;justify-content:space-between;align-items:center;"><strong>Vibration</strong><button id="tog-vib" class="rivet-btn ' + (save.settings.vibration ? 'btn-green' : 'btn-slate') + '">' + (save.settings.vibration ? 'ON' : 'OFF') + '</button></div></div>' +
      '<div class="steel-panel card-item"><div style="display:flex;justify-content:space-between;align-items:center;"><strong>Reset Campaign Progress</strong><button id="btn-reset-save" class="rivet-btn btn-red">RESET</button></div></div>';

    el('tog-sfx').onclick = function () { save.settings.sound = !save.settings.sound; window.TankSave.persist(save); onMutate(); };
    el('tog-mus').onclick = function () { save.settings.music = !save.settings.music; window.TankSave.persist(save); onMutate(); };
    el('tog-vib').onclick = function () { save.settings.vibration = !save.settings.vibration; window.TankSave.persist(save); onMutate(); };
    el('btn-reset-save').onclick = function () {
      showModal('<h3>Reset All Progress?</h3><p style="font-size:13px;color:#cbd5e1;">This clears all 100 missions, tanks, coins, and achievements.</p><div style="display:flex;gap:10px;"><button id="m-cancel" class="rivet-btn btn-slate" style="flex:1;">Cancel</button><button id="m-confirm" class="rivet-btn btn-red" style="flex:1;">Reset</button></div>');
      el('m-cancel').onclick = hideModal;
      el('m-confirm').onclick = function () { hideModal(); onReset(); };
    };
  }

  function updateHud(h, save) {
    el('hud-hp-fill').style.width = Math.max(0, Math.round((h.hp / h.maxHp) * 100)) + '%';
    el('hud-hp-text').textContent = h.hp;
    el('hud-shield-row').style.display = h.maxShield > 0 ? 'flex' : 'none';
    if (h.maxShield > 0) {
      el('hud-shield-fill').style.width = Math.max(0, Math.round((h.shield / h.maxShield) * 100)) + '%';
      el('hud-shield-text').textContent = h.shield;
    }
    el('hud-ammo-fill').style.width = (h.reloading ? 100 : Math.round((h.ammo / h.maxAmmo) * 100)) + '%';
    el('hud-ammo-text').textContent = h.reloading ? 'RLD' : (h.ammo + '/' + h.maxAmmo);
    el('hud-objective-text').textContent = h.objectiveText;
    el('hud-rep-cnt').textContent = save.powerUps.repair_kit || 0;
    el('hud-shd-cnt').textContent = save.powerUps.shield_boost || 0;
  }

  return {
    getScreen: function () { return currentScreen; },
    showScreen: showScreen,
    toast: toast,
    showModal: showModal,
    hideModal: hideModal,
    renderMenu: renderMenu,
    renderMissions: renderMissions,
    renderShop: renderShop,
    renderAchievements: renderAchievements,
    renderSettings: renderSettings,
    updateHud: updateHud
  };
})();
