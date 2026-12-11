import { CombatResult, SaveData } from './types';

export const SAVE_STORAGE_KEY = 'tank_battle_2d_save_v1';

export function createDefaultSave(): SaveData {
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
      auto_repair: 0,
    },
    powerUps: {
      repair_kit: 2,
      shield_boost: 1,
      damage_boost: 1,
      speed_boost: 1,
      extra_life: 0,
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
      adsWatched: 0,
    },
    settings: {
      sound: true,
      music: true,
      vibration: true,
    },
    lastDailyRewardAt: 0,
    adCooldowns: {},
  };
}

export function loadSaveData(): SaveData {
  try {
    if (typeof localStorage === 'undefined') {
      return createDefaultSave();
    }
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = createDefaultSave();
    return {
      ...base,
      ...parsed,
      missionStars: { ...base.missionStars, ...(parsed.missionStars || {}) },
      missionBestTimes: { ...base.missionBestTimes, ...(parsed.missionBestTimes || {}) },
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      powerUps: { ...base.powerUps, ...(parsed.powerUps || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      adCooldowns: { ...base.adCooldowns, ...(parsed.adCooldowns || {}) },
      ownedTanks: Array.isArray(parsed.ownedTanks) && parsed.ownedTanks.length > 0 ? parsed.ownedTanks : base.ownedTanks,
      ownedSkins: Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length > 0 ? parsed.ownedSkins : base.ownedSkins,
      claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(save: SaveData): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetSaveData(): SaveData {
  const fresh = createDefaultSave();
  persistSaveData(fresh);
  return fresh;
}

export function applyCombatResultToSave(save: SaveData, result: CombatResult): SaveData {
  const prevStars = save.missionStars[result.missionId] || 0;
  const nextStats = {
    ...save.stats,
    totalKills: save.stats.totalKills + result.kills,
    bossesDefeated: save.stats.bossesDefeated + result.bossesKilled,
    totalShotsFired: save.stats.totalShotsFired + result.shotsFired,
    totalDamageDealt: save.stats.totalDamageDealt + Math.round(result.damageDealt),
    cratesDestroyed: save.stats.cratesDestroyed + result.cratesDestroyed,
  };

  if (!result.victory) {
    nextStats.winStreakNoDeath = 0;
    return {
      ...save,
      stats: nextStats,
    };
  }

  const isFirstClear = prevStars === 0;
  const newStars = Math.max(prevStars, result.starsEarned);
  const prevBest = save.missionBestTimes[result.missionId];
  const newBest = prevBest ? Math.min(prevBest, result.timeElapsed) : result.timeElapsed;

  nextStats.missionsCompleted = isFirstClear
    ? save.stats.missionsCompleted + 1
    : save.stats.missionsCompleted;
  nextStats.winStreakNoDeath = result.revivedUsed ? 0 : save.stats.winStreakNoDeath + 1;
  nextStats.bestWinStreakNoDeath = Math.max(
    save.stats.bestWinStreakNoDeath,
    nextStats.winStreakNoDeath
  );
  if (result.damageTaken === 0) {
    nextStats.zeroDamageFinishes += 1;
    nextStats.fullHpFinishes += 1;
  } else if (result.damageTaken <= result.maxHp * 0.02) {
    nextStats.fullHpFinishes += 1;
  }
  if (result.timeElapsed < 60) nextStats.fastFinishesUnder60 += 1;
  if (result.timeElapsed < 40) nextStats.fastFinishesUnder40 += 1;
  nextStats.totalCoinsEarned += result.coinsEarned;

  return {
    ...save,
    coins: save.coins + result.coinsEarned,
    gems: save.gems + result.gemsEarned,
    highestUnlockedMission: Math.min(
      100,
      Math.max(save.highestUnlockedMission, result.missionId + 1)
    ),
    missionStars: {
      ...save.missionStars,
      [result.missionId]: newStars,
    },
    missionBestTimes: {
      ...save.missionBestTimes,
      [result.missionId]: Number(newBest.toFixed(1)),
    },
    stats: nextStats,
  };
}

export function canClaimDailyReward(save: SaveData, now = Date.now()): boolean {
  const oneDayMs = 24 * 60 * 60 * 1000;
  return now - save.lastDailyRewardAt >= oneDayMs;
}

export function getDailyRewardRemainingMs(save: SaveData, now = Date.now()): number {
  const oneDayMs = 24 * 60 * 60 * 1000;
  return Math.max(0, oneDayMs - (now - save.lastDailyRewardAt));
}

export function claimDailyReward(
  save: SaveData,
  now = Date.now()
): { success: boolean; save: SaveData; coins: number; gems: number } {
  if (!canClaimDailyReward(save, now)) {
    return { success: false, save, coins: 0, gems: 0 };
  }
  const coins = 300;
  const gems = 2;
  return {
    success: true,
    coins,
    gems,
    save: {
      ...save,
      coins: save.coins + coins,
      gems: save.gems + gems,
      lastDailyRewardAt: now,
      stats: {
        ...save.stats,
        dailyRewardsClaimed: save.stats.dailyRewardsClaimed + 1,
        totalCoinsEarned: save.stats.totalCoinsEarned + coins,
      },
    },
  };
}
