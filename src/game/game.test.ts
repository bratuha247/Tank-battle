import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS,
  claimAchievementReward,
  isAchievementClaimable,
} from './achievements';
import { buildArena } from './map';
import { calculateMissionStars, getMissionById, MISSIONS } from './missions';
import {
  applyCombatResultToSave,
  claimDailyReward,
  createDefaultSave,
} from './save';
import {
  computePlayerStats,
  purchasePowerUp,
  purchaseTank,
  purchaseUpgrade,
  SKINS,
  TANKS,
} from './shop';

test('campaign has exactly 100 missions with bosses every 10 levels', () => {
  assert.equal(MISSIONS.length, 100);
  for (let i = 0; i < 100; i++) {
    const m = MISSIONS[i];
    assert.equal(m.id, i + 1);
    if ((i + 1) % 10 === 0) {
      assert.equal(m.type, 'boss');
      assert.equal(m.enemies.boss, 1);
    }
  }
});

test('star rating awards 1-3 stars based on time, damage, and revive status', () => {
  const m1 = getMissionById(1);
  assert.equal(
    calculateMissionStars(m1, {
      victory: true,
      timeElapsed: 20,
      damageTaken: 0,
      maxHp: 120,
      revivedUsed: false,
    }),
    3
  );
  assert.equal(
    calculateMissionStars(m1, {
      victory: true,
      timeElapsed: 20,
      damageTaken: 0,
      maxHp: 120,
      revivedUsed: true,
    }),
    1
  );
  assert.equal(
    calculateMissionStars(m1, {
      victory: false,
      timeElapsed: 20,
      damageTaken: 0,
      maxHp: 120,
      revivedUsed: false,
    }),
    0
  );
});

test('shop includes 8 tanks, 5 skins, purchases deduct coins, and updates stats', () => {
  assert.equal(TANKS.length, 8);
  assert.equal(SKINS.length, 5);

  let save = createDefaultSave();
  save.coins = 1000;

  const failTitan = purchaseTank(save, 'titan');
  assert.equal(failTitan.success, false);

  const buyViper = purchaseTank(save, 'viper');
  assert.equal(buyViper.success, true);
  save = buyViper.save;
  assert.equal(save.equippedTank, 'viper');
  assert.equal(save.coins, 550);

  const upg = purchaseUpgrade(save, 'cannon_damage');
  assert.equal(upg.success, true);
  save = upg.save;

  const stats = computePlayerStats(save);
  assert.equal(stats.damage, 25 + 8);
  assert.equal(stats.speed, 245);

  const pwr = purchasePowerUp(save, 'repair_kit');
  assert.equal(pwr.success, true);
  assert.equal(pwr.save.powerUps.repair_kit, 3);
});

test('achievements count >= 30 and reward claim prevents double claiming', () => {
  assert.ok(ACHIEVEMENTS.length >= 30);
  let save = createDefaultSave();
  save.stats.totalKills = 5;

  const firstBlood = ACHIEVEMENTS.find((a) => a.id === 'first_blood')!;
  assert.equal(isAchievementClaimable(save, firstBlood), true);

  const claim1 = claimAchievementReward(save, 'first_blood');
  assert.equal(claim1.success, true);
  assert.equal(claim1.save.coins, save.coins + firstBlood.rewardCoins);
  assert.equal(claim1.save.gems, save.gems + firstBlood.rewardGems);

  const claim2 = claimAchievementReward(claim1.save, 'first_blood');
  assert.equal(claim2.success, false);
});

test('combat completion unlocks next mission and daily reward enforces 24h cooldown', () => {
  let save = createDefaultSave();
  const res = applyCombatResultToSave(save, {
    missionId: 1,
    victory: true,
    timeElapsed: 28.4,
    kills: 3,
    bossesKilled: 0,
    damageDealt: 180,
    damageTaken: 0,
    maxHp: 120,
    shotsFired: 8,
    shotsHit: 6,
    cratesDestroyed: 2,
    revivedUsed: false,
    starsEarned: 3,
    coinsEarned: 140,
    gemsEarned: 0,
  });

  assert.equal(res.highestUnlockedMission, 2);
  assert.equal(res.missionStars[1], 3);
  assert.equal(res.stats.zeroDamageFinishes, 1);

  const now = 1_700_000_000_000;
  const daily1 = claimDailyReward(res, now);
  assert.equal(daily1.success, true);
  const daily2 = claimDailyReward(daily1.save, now + 60_000);
  assert.equal(daily2.success, false);
});

test('arena generator spawns player in open path free of overlapping obstacles', () => {
  for (const id of [1, 10, 42, 100]) {
    const arena = buildArena(getMissionById(id));
    for (const o of arena.obstacles) {
      const cx = o.x + o.w / 2;
      const cy = o.y + o.h / 2;
      const dist = Math.hypot(cx - arena.playerSpawn.x, cy - arena.playerSpawn.y);
      assert.ok(dist >= 180, `Obstacle too close to spawn on mission ${id}`);
    }
  }
});
