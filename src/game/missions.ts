import { BiomeType, CombatResult, EnemyCounts, MissionDef, MissionType } from './types';

const CHAPTERS: Array<{ name: string; biome: BiomeType; prefix: string }> = [
  { name: 'Iron Outpost', biome: 'forest', prefix: 'Operation Vanguard' },
  { name: 'Scorched Dunes', biome: 'desert', prefix: 'Desert Storm' },
  { name: 'Steel Valley', biome: 'urban', prefix: 'Iron Corridor' },
  { name: 'Frostline Ridge', biome: 'arctic', prefix: 'Arctic Shield' },
  { name: 'Red Canyon', biome: 'desert', prefix: 'Crimson Gorge' },
  { name: 'Ruined Citadel', biome: 'urban', prefix: 'Broken Bastion' },
  { name: 'Obsidian Basin', biome: 'volcanic', prefix: 'Ashfall Protocol' },
  { name: 'Stormfront Bay', biome: 'forest', prefix: 'Thunderhead' },
  { name: 'Titan Foundry', biome: 'volcanic', prefix: 'Forge Assault' },
  { name: 'Final Bastion', biome: 'urban', prefix: 'Apex Endgame' },
];

const MISSION_TITLES: string[] = [
  'First Deployment', 'Border Skirmish', 'Supply Convoy', 'Bridgehead Sweep', 'Ridge Ambush',
  'Depot Raid', 'Watchtower Defense', 'Fuel Line Cut', 'Forward Recon', 'Iron Sentinel',
  'Dune Patrol', 'Oasis Holdout', 'Mirage Crossing', 'Sandstorm Push', 'Scorpion Nest',
  'Canyon Escort', 'Solar Array', 'Dusty Gauntlet', 'Sunbaked Siege', 'Dune Colossus',
  'Street Sweep', 'Rubble Barricade', 'Metro Plaza', 'Factory Yard', 'Railhead Clash',
  'Armored Column', 'Overpass Hold', 'Sniper Alley', 'Command Bunker', 'Steel Warden',
  'Frozen Outpost', 'Glacier Pass', 'Blizzard Watch', 'Icebreaker Run', 'Tundra Crossing',
  'Permafrost Base', 'Whiteout Ambush', 'Snowdrift Defense', 'Polar Radar', 'Frost Leviathan',
  'Mesa Advance', 'Red Rock Gorge', 'Shattered Bridge', 'Dust Devil', 'Vulture Point',
  'Quarry Breakout', 'Oilfield Fire', 'Silo Defense', 'Canyon Gauntlet', 'Cinder Dreadnought',
  'Citadel Gate', 'Inner Courtyard', 'Broken Rampart', 'Armory Siege', 'Garrison Strike',
  'Bell Tower', 'Catacombs Exit', 'Siege Breakers', 'Keep Defense', 'Citadel Overlord',
  'Ash Crossing', 'Magma Trench', 'Sulfur Ridge', 'Basalt Fortress', 'Caldera Push',
  'Smelter Escort', 'Obsidian Spire', 'Lava Flow', 'Core Breach', 'Vulcan Behemoth',
  'Coastal Bunker', 'Harbor Fog', 'Dockyard Sweep', 'Seawall Hold', 'Lighthouse Dash',
  'Radar Bay', 'Tidal Crossing', 'Naval Yard', 'Storm Surge', 'Tempest Kraken',
  'Slag Heap', 'Blast Furnace', 'Gantry Assault', 'Reactor Core', 'Foundry Escort',
  'Assembly Line', 'Turret Grid', 'Molten Vault', 'Heavy Press', 'Forge Titan',
  'Outer Perimeter', 'Iron Curtain', 'War Room Approach', 'Shield Generator', 'Guardhouse Zero',
  'Imperial Plaza', 'High Command', 'Last Stand', 'Doomsday Gate', 'Omega Sovereign',
];

const BOSS_NAMES: string[] = [
  'Mk-I Iron Sentinel',
  'Dune Colossus',
  'Steel Warden X',
  'Frostbite Leviathan',
  'Cinder Dreadnought',
  'Citadel Overlord',
  'Vulcan Behemoth',
  'Tempest Kraken',
  'Forge Titan Prime',
  'Omega Sovereign',
];

const OBJECTIVE_CYCLE: MissionType[] = [
  'destroy_all',
  'timed_elimination',
  'protect_target',
  'reach_extraction',
  'destroy_all',
  'defend_waves',
  'escort',
  'survive',
  'destroy_all',
  'boss',
];

function buildMission(id: number): MissionDef {
  const chapterIndex = Math.floor((id - 1) / 10);
  const posInChapter = (id - 1) % 10;
  const chapter = CHAPTERS[chapterIndex];
  const type: MissionType = id === 1 ? 'destroy_all' : OBJECTIVE_CYCLE[posInChapter];
  const isBoss = type === 'boss';
  const difficulty = 1 + (id - 1) * 0.14;

  // Enemy composition scales cleanly over 100 levels
  const baseCount = Math.min(26, 3 + Math.floor(id * 0.22));
  const enemies: EnemyCounts = {
    light: Math.max(1, Math.round(baseCount * (id < 15 ? 0.75 : 0.38))),
    heavy: id >= 3 ? Math.max(1, Math.floor(baseCount * 0.25)) : 0,
    sniper: id >= 5 ? Math.floor(baseCount * 0.2) : 0,
    bomber: id >= 7 ? Math.floor(baseCount * 0.17) : 0,
    boss: isBoss ? 1 : 0,
  };

  if (id === 1) {
    enemies.light = 3;
    enemies.heavy = 0;
    enemies.sniper = 0;
    enemies.bomber = 0;
    enemies.boss = 0;
  } else if (id === 2) {
    enemies.light = 4;
    enemies.heavy = 0;
    enemies.sniper = 0;
    enemies.bomber = 0;
  }

  let timeLimit = 0;
  let targetDuration = 0;
  let objectiveText = '';
  let description = '';

  const bossName = BOSS_NAMES[chapterIndex];

  switch (type) {
    case 'destroy_all':
      objectiveText = 'Eliminate all enemy armor';
      description = `Sweep ${chapter.name} and neutralize every hostile tank unit in the sector.`;
      break;
    case 'timed_elimination':
      timeLimit = Math.max(60, Math.round(95 + baseCount * 4 - id * 0.15));
      objectiveText = `Destroy all enemies within ${timeLimit}s`;
      description = `Rapid strike operation in ${chapter.name}. Clear all hostiles before reinforcements arrive.`;
      break;
    case 'survive':
      targetDuration = Math.min(75, 30 + Math.floor(id * 0.45));
      timeLimit = targetDuration;
      objectiveText = `Survive enemy assault for ${targetDuration}s`;
      description = `Hold out against relentless armored patrols until air support clears the zone.`;
      break;
    case 'protect_target':
      targetDuration = Math.min(80, 35 + Math.floor(id * 0.4));
      timeLimit = targetDuration;
      objectiveText = `Protect the Allied HQ for ${targetDuration}s`;
      description = `Defend the allied command bunker from incoming enemy tank waves.`;
      break;
    case 'reach_extraction':
      timeLimit = Math.max(70, 110 - Math.floor(id * 0.2));
      objectiveText = 'Break through and reach Extraction Zone';
      description = `Fight past enemy lines and park your tank inside the green extraction beacon.`;
      break;
    case 'escort':
      targetDuration = Math.min(85, 40 + Math.floor(id * 0.4));
      timeLimit = 120;
      objectiveText = 'Escort Allied Supply Tank to safety';
      description = `Keep the allied supply convoy tank alive as it crosses hostile territory.`;
      break;
    case 'defend_waves':
      targetDuration = Math.min(85, 40 + Math.floor(id * 0.45));
      timeLimit = 0;
      objectiveText = 'Repel all enemy tank waves';
      description = `Hold the tactical perimeter against 3 escalating armored assault waves.`;
      break;
    case 'boss':
      objectiveText = `Defeat Boss: ${bossName}`;
      description = `High-threat armored command vehicle detected. Destroy ${bossName} and its escort.`;
      break;
  }

  const coins = Math.round((80 + id * 18) * (isBoss ? 1.8 : 1));
  const gems = isBoss ? 5 + chapterIndex * 2 : id % 5 === 0 ? 2 : 0;

  const threeStarTime = Math.round(35 + baseCount * 3.5 + (isBoss ? 25 : 0) + difficulty * 0.5);
  const twoStarTime = Math.round(threeStarTime * 1.55);

  return {
    id,
    chapter: chapterIndex + 1,
    chapterName: chapter.name,
    name: `${MISSION_TITLES[id - 1] || `Mission ${id}`}`,
    type,
    biome: chapter.biome,
    objectiveText,
    description,
    enemies,
    timeLimit,
    targetDuration,
    mapSeed: id * 7919 + chapterIndex * 104729,
    rewards: { coins, gems },
    starThresholds: {
      threeStarTime,
      twoStarTime,
      maxDamagePercentForThreeStars: isBoss ? 65 : 45,
    },
  };
}

export const MISSIONS: MissionDef[] = Array.from({ length: 100 }, (_, index) =>
  buildMission(index + 1)
);

export function getMissionById(id: number): MissionDef {
  return MISSIONS.find((m) => m.id === id) || MISSIONS[0];
}

export function calculateMissionStars(
  mission: MissionDef,
  result: Pick<CombatResult, 'victory' | 'timeElapsed' | 'damageTaken' | 'maxHp' | 'revivedUsed'>
): number {
  if (!result.victory) return 0;
  let stars = 1;
  const damagePct = result.maxHp > 0 ? (result.damageTaken / result.maxHp) * 100 : 0;

  if (result.timeElapsed <= mission.starThresholds.twoStarTime && !result.revivedUsed) {
    stars = 2;
  }
  if (
    result.timeElapsed <= mission.starThresholds.threeStarTime &&
    damagePct <= mission.starThresholds.maxDamagePercentForThreeStars &&
    !result.revivedUsed
  ) {
    stars = 3;
  }
  return stars;
}
