window.TankSave = (function () {
  var STORAGE_KEY = 'tank_battle_2d_apk_save_v1';

  function createDefault() {
    return {
      version: 1,
      coins: 250,
      gems: 5,
      highestUnlockedMission: 1,
      missionStars: {},
      missionBestTimes: {},
      equippedTank: 'ranger',
      ownedTanks: ['ranger'],
      equippedSkin: 'forest',
      ownedSkins: ['forest'],
      upgrades: {
        cannon_damage: 0,
        fire_rate: 0,
        rocket_pod: 0,
        mine_rack: 0,
        hull_armor: 0,
        energy_shield: 0,
        auto_repair: 0
      },
      powerUps: {
        repair_kit: 2,
        shield_boost: 1,
        damage_boost: 1,
        speed_boost: 1,
        extra_life: 0
      },
      claimedAchievements: [],
      stats: {
        totalKills: 0,
        bossesDefeated: 0,
        missionsCompleted: 0,
        winStreakNoDeath: 0,
        bestWinStreakNoDeath: 0,
        fullHpFinishes: 0,
        zeroDamageFinishes: 0,
        fastFinishesUnder60: 0,
        fastFinishesUnder40: 0,
        totalCoinsEarned: 250,
        totalShotsFired: 0,
        totalDamageDealt: 0,
        powerUpsUsed: 0,
        cratesDestroyed: 0,
        dailyRewardsClaimed: 0,
        adsWatched: 0
      },
      settings: { sound: true, music: true, vibration: true },
      lastDailyRewardAt: 0,
      adCooldowns: {}
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefault();
      var parsed = JSON.parse(raw);
      var base = createDefault();
      return {
        version: base.version,
        coins: typeof parsed.coins === 'number' ? parsed.coins : base.coins,
        gems: typeof parsed.gems === 'number' ? parsed.gems : base.gems,
        highestUnlockedMission: parsed.highestUnlockedMission || 1,
        missionStars: Object.assign({}, base.missionStars, parsed.missionStars || {}),
        missionBestTimes: Object.assign({}, base.missionBestTimes, parsed.missionBestTimes || {}),
        equippedTank: parsed.equippedTank || base.equippedTank,
        ownedTanks: Array.isArray(parsed.ownedTanks) && parsed.ownedTanks.length ? parsed.ownedTanks : base.ownedTanks,
        equippedSkin: parsed.equippedSkin || base.equippedSkin,
        ownedSkins: Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length ? parsed.ownedSkins : base.ownedSkins,
        upgrades: Object.assign({}, base.upgrades, parsed.upgrades || {}),
        powerUps: Object.assign({}, base.powerUps, parsed.powerUps || {}),
        claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
        stats: Object.assign({}, base.stats, parsed.stats || {}),
        settings: Object.assign({}, base.settings, parsed.settings || {}),
        lastDailyRewardAt: parsed.lastDailyRewardAt || 0,
        adCooldowns: Object.assign({}, base.adCooldowns, parsed.adCooldowns || {})
      };
    } catch (e) {
      return createDefault();
    }
  }

  function persist(save) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {}
  }

  function reset() {
    var fresh = createDefault();
    persist(fresh);
    return fresh;
  }

  function applyResult(save, res) {
    save.stats.totalKills += res.kills;
    save.stats.bossesDefeated += res.bossesKilled;
    save.stats.totalShotsFired += res.shotsFired;
    save.stats.totalDamageDealt += Math.round(res.damageDealt);
    save.stats.cratesDestroyed += res.cratesDestroyed;

    if (!res.victory) {
      save.stats.winStreakNoDeath = 0;
      persist(save);
      return save;
    }

    var prevStars = save.missionStars[res.missionId] || 0;
    if (prevStars === 0) save.stats.missionsCompleted += 1;
    save.missionStars[res.missionId] = Math.max(prevStars, res.starsEarned);
    var prevBest = save.missionBestTimes[res.missionId];
    save.missionBestTimes[res.missionId] = prevBest ? Math.min(prevBest, res.timeElapsed) : res.timeElapsed;

    save.highestUnlockedMission = Math.min(100, Math.max(save.highestUnlockedMission, res.missionId + 1));
    save.coins += res.coinsEarned;
    save.gems += res.gemsEarned;
    save.stats.totalCoinsEarned += res.coinsEarned;
    save.stats.winStreakNoDeath = res.revivedUsed ? 0 : save.stats.winStreakNoDeath + 1;
    save.stats.bestWinStreakNoDeath = Math.max(save.stats.bestWinStreakNoDeath, save.stats.winStreakNoDeath);
    if (res.damageTaken === 0) {
      save.stats.zeroDamageFinishes += 1;
      save.stats.fullHpFinishes += 1;
    } else if (res.damageTaken <= res.maxHp * 0.02) {
      save.stats.fullHpFinishes += 1;
    }
    if (res.timeElapsed < 60) save.stats.fastFinishesUnder60 += 1;
    if (res.timeElapsed < 40) save.stats.fastFinishesUnder40 += 1;

    persist(save);
    return save;
  }

  function canClaimDaily(save) {
    return Date.now() - (save.lastDailyRewardAt || 0) >= 86400000;
  }

  function claimDaily(save) {
    if (!canClaimDaily(save)) return false;
    save.coins += 300;
    save.gems += 2;
    save.lastDailyRewardAt = Date.now();
    save.stats.dailyRewardsClaimed += 1;
    save.stats.totalCoinsEarned += 300;
    persist(save);
    return true;
  }

  return {
    createDefault: createDefault,
    load: load,
    persist: persist,
    reset: reset,
    applyResult: applyResult,
    canClaimDaily: canClaimDaily,
    claimDaily: claimDaily
  };
})();
