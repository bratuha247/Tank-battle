import { BiomeType, MissionDef } from './types';

export type ObstacleKind = 'crate' | 'barrel' | 'sandbag' | 'rock' | 'building';

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  w: number;
  h: number;
  destructible: boolean;
  hp: number;
  maxHp: number;
  explosive: boolean;
  hitFlash: number;
}

export interface ArenaData {
  width: number;
  height: number;
  biome: BiomeType;
  playerSpawn: { x: number; y: number };
  obstacles: Obstacle[];
  extractionZone: { x: number; y: number; radius: number } | null;
  alliedUnit: {
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    hp: number;
    maxHp: number;
    radius: number;
    isMobile: boolean;
    angle: number;
  } | null;
}

export function createSeededRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function buildArena(mission: MissionDef): ArenaData {
  const width = 1800;
  const height = 1300;
  const rng = createSeededRng(mission.mapSeed);

  const playerSpawn = {
    x: mission.type === 'protect_target' ? width * 0.5 : 220,
    y: mission.type === 'protect_target' ? height * 0.5 + 120 : height * 0.5,
  };

  let extractionZone: ArenaData['extractionZone'] = null;
  let alliedUnit: ArenaData['alliedUnit'] = null;

  if (mission.type === 'reach_extraction') {
    extractionZone = { x: width - 170, y: height * 0.5, radius: 74 };
  } else if (mission.type === 'protect_target') {
    alliedUnit = {
      x: width * 0.5,
      y: height * 0.5,
      targetX: width * 0.5,
      targetY: height * 0.5,
      hp: 450 + mission.id * 5,
      maxHp: 450 + mission.id * 5,
      radius: 38,
      isMobile: false,
      angle: 0,
    };
  } else if (mission.type === 'escort') {
    alliedUnit = {
      x: 240,
      y: height * 0.5 - 90,
      targetX: width - 190,
      targetY: height * 0.5,
      hp: 400 + mission.id * 4,
      maxHp: 400 + mission.id * 4,
      radius: 26,
      isMobile: true,
      angle: 0,
    };
    extractionZone = { x: width - 190, y: height * 0.5, radius: 70 };
  }

  const obstacles: Obstacle[] = [];
  let nextId = 1;
  const count = 26 + Math.min(18, Math.floor(mission.id * 0.2));

  for (let i = 0; i < count; i++) {
    const roll = rng();
    let kind: ObstacleKind = 'crate';
    let w = 52;
    let h = 52;
    let destructible = true;
    let hp = 45;
    let explosive = false;

    if (roll < 0.28) {
      kind = 'crate';
      w = 48;
      h = 48;
      hp = 45;
    } else if (roll < 0.46) {
      kind = 'barrel';
      w = 36;
      h = 36;
      hp = 25;
      explosive = true;
    } else if (roll < 0.62) {
      kind = 'sandbag';
      w = rng() > 0.5 ? 82 : 44;
      h = w === 82 ? 36 : 82;
      hp = 90;
    } else if (roll < 0.82) {
      kind = 'rock';
      w = 68;
      h = 62;
      destructible = false;
      hp = 9999;
    } else {
      kind = 'building';
      w = 104;
      h = 88;
      destructible = false;
      hp = 9999;
    }

    const x = 140 + rng() * (width - 280 - w);
    const y = 120 + rng() * (height - 240 - h);
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;

    // Keep player spawn area wide open (>= 180px clear radius)
    if (Math.hypot(cx - playerSpawn.x, cy - playerSpawn.y) < 190) continue;
    // Keep extraction & allied unit clear
    if (extractionZone && Math.hypot(cx - extractionZone.x, cy - extractionZone.y) < 140) continue;
    if (alliedUnit && Math.hypot(cx - alliedUnit.x, cy - alliedUnit.y) < 150) continue;
    // Prevent overlapping obstacles
    const overlaps = obstacles.some(
      (o) =>
        x < o.x + o.w + 26 &&
        x + w + 26 > o.x &&
        y < o.y + o.h + 26 &&
        y + h + 26 > o.y
    );
    if (overlaps) continue;

    obstacles.push({
      id: nextId++,
      kind,
      x,
      y,
      w,
      h,
      destructible,
      hp,
      maxHp: hp,
      explosive,
      hitFlash: 0,
    });
  }

  return {
    width,
    height,
    biome: mission.biome,
    playerSpawn,
    obstacles,
    extractionZone,
    alliedUnit,
  };
}
