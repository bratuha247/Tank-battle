window.TankAchievements = (function () {
  var LIST = [
    { id: 'first_blood', name: 'First Blood', description: 'Destroy your first enemy tank.', metric: 'totalKills', target: 1, rewardCoins: 100, rewardGems: 1 },
    { id: 'tank_hunter', name: 'Tank Hunter', description: 'Destroy 25 enemy tanks.', metric: 'totalKills', target: 25, rewardCoins: 250, rewardGems: 2 },
    { id: 'destroyer', name: 'Destroyer', description: 'Destroy 100 enemy tanks.', metric: 'totalKills', target: 100, rewardCoins: 600, rewardGems: 5 },
    { id: 'war_machine', name: 'War Machine', description: 'Destroy 500 enemy tanks.', metric: 'totalKills', target: 500, rewardCoins: 1500, rewardGems: 10 },
    { id: 'annihilator', name: 'Annihilator', description: 'Destroy 1,000 enemy tanks.', metric: 'totalKills', target: 1000, rewardCoins: 3000, rewardGems: 20 },
    { id: 'recruit', name: 'Boot Camp Graduate', description: 'Complete Mission 1.', metric: 'completedMissions', target: 1, rewardCoins: 120, rewardGems: 1 },
    { id: 'corporal', name: 'Frontline Corporal', description: 'Complete 10 campaign missions.', metric: 'completedMissions', target: 10, rewardCoins: 400, rewardGems: 3 },
    { id: 'veteran', name: 'Campaign Veteran', description: 'Complete 25 campaign missions.', metric: 'completedMissions', target: 25, rewardCoins: 900, rewardGems: 6 },
    { id: 'commander', name: 'Battalion Commander', description: 'Complete 50 campaign missions.', metric: 'completedMissions', target: 50, rewardCoins: 1800, rewardGems: 12 },
    { id: 'general', name: 'Five-Star General', description: 'Complete 75 campaign missions.', metric: 'completedMissions', target: 75, rewardCoins: 2800, rewardGems: 18 },
    { id: 'conqueror', name: 'Supreme Conqueror', description: 'Complete all 100 campaign missions.', metric: 'completedMissions', target: 100, rewardCoins: 5000, rewardGems: 35 },
    { id: 'boss_breaker', name: 'Boss Breaker', description: 'Defeat your first Boss tank.', metric: 'bossesDefeated', target: 1, rewardCoins: 350, rewardGems: 3 },
    { id: 'giant_slayer', name: 'Giant Slayer', description: 'Defeat 5 Boss tanks.', metric: 'bossesDefeated', target: 5, rewardCoins: 1200, rewardGems: 8 },
    { id: 'boss_slayer', name: 'Boss Slayer', description: 'Defeat all 10 Boss tanks.', metric: 'bossesDefeated', target: 10, rewardCoins: 3000, rewardGems: 25 },
    { id: 'star_collector', name: 'Star Collector', description: 'Earn 3 stars on 5 missions.', metric: 'threeStarMissions', target: 5, rewardCoins: 300, rewardGems: 2 },
    { id: 'perfectionist', name: 'Perfectionist', description: 'Earn 3 stars on 20 missions.', metric: 'threeStarMissions', target: 20, rewardCoins: 1000, rewardGems: 8 },
    { id: 'master_tactician', name: 'Master Tactician', description: 'Earn 3 stars on 50 missions.', metric: 'threeStarMissions', target: 50, rewardCoins: 2500, rewardGems: 18 },
    { id: 'flawless_campaign', name: 'Flawless Legend', description: 'Earn 3 stars on all 100 missions.', metric: 'threeStarMissions', target: 100, rewardCoins: 6000, rewardGems: 50 },
    { id: 'survivor', name: 'Survivor', description: 'Complete 10 missions in a row without dying.', metric: 'bestWinStreakNoDeath', target: 10, rewardCoins: 800, rewardGems: 6 },
    { id: 'iron_wall', name: 'Iron Wall', description: 'Finish a mission with full HP.', metric: 'fullHpFinishes', target: 1, rewardCoins: 250, rewardGems: 2 },
    { id: 'untouchable', name: 'Untouchable', description: 'Complete a mission without taking damage.', metric: 'zeroDamageFinishes', target: 1, rewardCoins: 500, rewardGems: 5 },
    { id: 'ghost_armor', name: 'Ghost Armor', description: 'Complete 5 missions with zero damage.', metric: 'zeroDamageFinishes', target: 5, rewardCoins: 1500, rewardGems: 12 },
    { id: 'speedrun', name: 'Speedrun', description: 'Complete a mission in under 60 seconds.', metric: 'fastFinishesUnder60', target: 1, rewardCoins: 200, rewardGems: 2 },
    { id: 'blitzkrieg', name: 'Lightning Blitz', description: 'Complete a mission in under 40 seconds.', metric: 'fastFinishesUnder40', target: 1, rewardCoins: 450, rewardGems: 4 },
    { id: 'coin_hoarder', name: 'War Chest', description: 'Collect 2,500 total coins.', metric: 'totalCoinsEarned', target: 2500, rewardCoins: 300, rewardGems: 2 },
    { id: 'rich', name: 'Rich Commander', description: 'Collect 10,000 total coins.', metric: 'totalCoinsEarned', target: 10000, rewardCoins: 800, rewardGems: 5 },
    { id: 'tycoon', name: 'Armored Tycoon', description: 'Collect 50,000 total coins.', metric: 'totalCoinsEarned', target: 50000, rewardCoins: 2500, rewardGems: 15 },
    { id: 'fleet_starter', name: 'Garage Builder', description: 'Own 3 different tanks.', metric: 'tanksOwned', target: 3, rewardCoins: 400, rewardGems: 3 },
    { id: 'collector', name: 'Collector', description: 'Own 5 different tanks.', metric: 'tanksOwned', target: 5, rewardCoins: 1000, rewardGems: 8 },
    { id: 'arsenal_king', name: 'Full Arsenal', description: 'Own all 8 tanks.', metric: 'tanksOwned', target: 8, rewardCoins: 3000, rewardGems: 20 },
    { id: 'camo_artist', name: 'Camouflage Specialist', description: 'Own all 5 cosmetic skins.', metric: 'skinsOwned', target: 5, rewardCoins: 700, rewardGems: 6 },
    { id: 'demolition', name: 'Demolition Crew', description: 'Destroy 50 crates or barrels.', metric: 'cratesDestroyed', target: 50, rewardCoins: 300, rewardGems: 3 },
    { id: 'field_medic', name: 'Field Tactician', description: 'Use 10 tactical power-ups.', metric: 'powerUpsUsed', target: 10, rewardCoins: 350, rewardGems: 3 },
    { id: 'daily_loyal', name: 'Daily Duty', description: 'Claim 3 Daily Rewards.', metric: 'dailyRewardsClaimed', target: 3, rewardCoins: 400, rewardGems: 4 }
  ];

  function getProgress(save, ach) {
    if (ach.metric === 'tanksOwned') return save.ownedTanks.length;
    if (ach.metric === 'skinsOwned') return save.ownedSkins.length;
    if (ach.metric === 'completedMissions') return Object.keys(save.missionStars).length;
    if (ach.metric === 'threeStarMissions') {
      return Object.values(save.missionStars).filter(function (s) { return s >= 3; }).length;
    }
    return Number((save.stats && save.stats[ach.metric]) || 0);
  }

  function isClaimable(save, ach) {
    return getProgress(save, ach) >= ach.target && save.claimedAchievements.indexOf(ach.id) === -1;
  }

  function claim(save, id) {
    var ach = LIST.find(function (a) { return a.id === id; });
    if (!ach || !isClaimable(save, ach)) return null;
    save.coins += ach.rewardCoins;
    save.gems += ach.rewardGems;
    save.stats.totalCoinsEarned += ach.rewardCoins;
    save.claimedAchievements.push(ach.id);
    window.TankSave.persist(save);
    return ach;
  }

  return { LIST: LIST, getProgress: getProgress, isClaimable: isClaimable, claim: claim };
})();
