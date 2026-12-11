export type ScreenState =
  | 'loading'
  | 'title'
  | 'missions'
  | 'shop'
  | 'achievements'
  | 'settings'
  | 'playing'
  | 'paused'
  | 'gameover'
  | 'victory';

export type MissionType =
  | 'destroy_all'
  | 'survive'
  | 'protect_target'
  | 'reach_extraction'
  | 'boss'
  | 'escort'
  | 'defend_waves'
  | 'timed_elimination';

export type BiomeType = 'forest' | 'desert' | 'urban' | 'arctic' | 'volcanic';

export type EnemyType = 'light' | 'heavy' | 'sniper' | 'bomber' | 'boss';

export interface EnemyCounts {
  light: number;
  heavy: number;
  sniper: number;
  bomber: number;
  boss: number;
}

export interface MissionDef {
  id: number;
  chapter: number;
  chapterName: string;
  name: string;
  type: MissionType;
  biome: BiomeType;
  objectiveText: string;
  description: string;
  enemies: EnemyCounts;
  timeLimit: number; // seconds (for survive / timed / defend, 0 if none)
  targetDuration: number; // seconds to survive or defend
  mapSeed: number;
  rewards: {
    coins: number;
    gems: number;
  };
  starThresholds: {
    threeStarTime: number;
    twoStarTime: number;
    maxDamagePercentForThreeStars: number;
  };
}

export interface TankDef {
  id: string;
  name: string;
  role: string;
  description: string;
  speed: number; // px/s
  armor: number; // max HP
  damage: number; // base cannon damage
  fireRate: number; // shots/sec
  specialAbility: string;
  priceCoins: number;
  priceGems: number;
  hullColor: string;
  accentColor: string;
  turretStyle: 'standard' | 'twin' | 'heavy' | 'rail' | 'titan';
}

export interface UpgradeDef {
  id: string;
  category: 'weapons' | 'armor';
  name: string;
  description: string;
  maxLevel: number;
  basePriceCoins: number;
  priceMultiplier: number;
  statLabel: string;
  bonusPerLevel: number;
}

export interface SkinDef {
  id: string;
  name: string;
  description: string;
  priceCoins: number;
  priceGems: number;
  primaryColor: string;
  secondaryColor: string;
  pattern: 'solid' | 'camo' | 'stripes' | 'digital' | 'gold';
}

export interface PowerUpDef {
  id: 'repair_kit' | 'shield_boost' | 'damage_boost' | 'speed_boost' | 'extra_life';
  name: string;
  description: string;
  priceCoins: number;
  icon: string;
  color: string;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  metric: keyof SaveStats | 'tanksOwned' | 'skinsOwned' | 'threeStarMissions' | 'completedMissions' | 'maxUpgradeLevel';
  target: number;
  rewardCoins: number;
  rewardGems: number;
}

export interface SaveStats {
  totalKills: number;
  bossesDefeated: number;
  missionsCompleted: number;
  winStreakNoDeath: number;
  bestWinStreakNoDeath: number;
  fullHpFinishes: number;
  zeroDamageFinishes: number;
  fastFinishesUnder60: number;
  fastFinishesUnder40: number;
  totalCoinsEarned: number;
  totalShotsFired: number;
  totalDamageDealt: number;
  powerUpsUsed: number;
  cratesDestroyed: number;
  dailyRewardsClaimed: number;
  adsWatched: number;
}

export interface GameSettings {
  sound: boolean;
  music: boolean;
  vibration: boolean;
}

export interface SaveData {
  version: number;
  coins: number;
  gems: number;
  highestUnlockedMission: number;
  missionStars: Record<number, number>; // missionId -> 1..3
  missionBestTimes: Record<number, number>; // missionId -> seconds
  equippedTank: string;
  ownedTanks: string[];
  equippedSkin: string;
  ownedSkins: string[];
  upgrades: Record<string, number>;
  powerUps: Record<PowerUpDef['id'], number>;
  claimedAchievements: string[];
  stats: SaveStats;
  settings: GameSettings;
  lastDailyRewardAt: number;
  adCooldowns: Record<string, number>;
}

export interface CombatResult {
  missionId: number;
  victory: boolean;
  timeElapsed: number;
  kills: number;
  bossesKilled: number;
  damageDealt: number;
  damageTaken: number;
  maxHp: number;
  shotsFired: number;
  shotsHit: number;
  cratesDestroyed: number;
  revivedUsed: boolean;
  starsEarned: number;
  coinsEarned: number;
  gemsEarned: number;
}
