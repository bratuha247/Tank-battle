import { PowerUpDef, SaveData, SkinDef, TankDef, UpgradeDef } from './types';

export const TANKS: TankDef[] = [
  {
    id: 'ranger',
    name: 'M4 Ranger',
    role: 'Balanced Infantry',
    description: 'Reliable starter medium tank with steady armor and responsive turret handling.',
    speed: 190,
    armor: 120,
    damage: 28,
    fireRate: 2.2,
    specialAbility: 'Balanced Tactical Frame',
    priceCoins: 0,
    priceGems: 0,
    hullColor: '#4a6b3b',
    accentColor: '#8eb85c',
    turretStyle: 'standard',
  },
  {
    id: 'viper',
    name: 'Sand Viper',
    role: 'Fast Recon',
    description: 'High-mobility desert scout built for flanking enemy batteries and dodging shells.',
    speed: 245,
    armor: 105,
    damage: 25,
    fireRate: 3.1,
    specialAbility: '+28% Speed & Rapid Turret',
    priceCoins: 450,
    priceGems: 0,
    hullColor: '#b58947',
    accentColor: '#e6be6a',
    turretStyle: 'standard',
  },
  {
    id: 'ironclad',
    name: 'Ironclad Mk.II',
    role: 'Heavy Armor',
    description: 'Thick composite frontal hull built to soak artillery fire on defense missions.',
    speed: 155,
    armor: 210,
    damage: 38,
    fireRate: 1.7,
    specialAbility: 'Heavy Composite Hull',
    priceCoins: 900,
    priceGems: 0,
    hullColor: '#4e5d6c',
    accentColor: '#91a4b7',
    turretStyle: 'heavy',
  },
  {
    id: 'timberwolf',
    name: 'Timber Wolf',
    role: 'Ambush Striker',
    description: 'High-velocity cannon rounds slice through enemy armor with crisp accuracy.',
    speed: 205,
    armor: 165,
    damage: 44,
    fireRate: 2.1,
    specialAbility: '+20% Shell Velocity',
    priceCoins: 1600,
    priceGems: 5,
    hullColor: '#3a5a40',
    accentColor: '#a3b18a',
    turretStyle: 'rail',
  },
  {
    id: 'frostbite',
    name: 'Frostbite TD',
    role: 'Precision Destroyer',
    description: 'Arctic tank destroyer armed with armor-piercing rounds and twin optics.',
    speed: 195,
    armor: 190,
    damage: 56,
    fireRate: 1.9,
    specialAbility: 'Armor-Piercing Rail Shell',
    priceCoins: 2600,
    priceGems: 10,
    hullColor: '#415a77',
    accentColor: '#98c1d9',
    turretStyle: 'rail',
  },
  {
    id: 'stormbreaker',
    name: 'Stormbreaker',
    role: 'Twin-Cannon Assault',
    description: 'Dual-barrel turret unleashes alternating high-explosive salvos.',
    speed: 200,
    armor: 240,
    damage: 42,
    fireRate: 3.4,
    specialAbility: 'Twin-Barrel Salvo',
    priceCoins: 4200,
    priceGems: 18,
    hullColor: '#2b3d4f',
    accentColor: '#56cfe1',
    turretStyle: 'twin',
  },
  {
    id: 'aegis',
    name: 'Cobalt Aegis',
    role: 'Shielded Vanguard',
    description: 'Equipped with a rechargeable plasma deflector shield and reinforced tracks.',
    speed: 210,
    armor: 280,
    damage: 58,
    fireRate: 2.5,
    specialAbility: '+60 Bonus Deflector Shield',
    priceCoins: 6500,
    priceGems: 28,
    hullColor: '#1d3557',
    accentColor: '#38bdf8',
    turretStyle: 'heavy',
  },
  {
    id: 'titan',
    name: 'Crimson Titan',
    role: 'Apex Dreadnought',
    description: 'Experimental boss-tier battle tank combining massive firepower with dreadnought armor.',
    speed: 215,
    armor: 360,
    damage: 76,
    fireRate: 3.0,
    specialAbility: 'Apex Heavy Salvo & Shield',
    priceCoins: 10000,
    priceGems: 45,
    hullColor: '#2a1a1f',
    accentColor: '#ef4444',
    turretStyle: 'titan',
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'cannon_damage',
    category: 'weapons',
    name: 'Cannon Caliber',
    description: 'Increases main shell impact damage against armor and obstacles.',
    maxLevel: 8,
    basePriceCoins: 150,
    priceMultiplier: 1.55,
    statLabel: '+8 DMG / lvl',
    bonusPerLevel: 8,
  },
  {
    id: 'fire_rate',
    category: 'weapons',
    name: 'Autoloader Mechanism',
    description: 'Speeds up cannon reload cycle for faster sustained fire.',
    maxLevel: 8,
    basePriceCoins: 180,
    priceMultiplier: 1.55,
    statLabel: '+12% Rate / lvl',
    bonusPerLevel: 0.12,
  },
  {
    id: 'rocket_pod',
    category: 'weapons',
    name: 'Homing Rocket Pod',
    description: 'Boosts secondary missile splash radius and explosive damage.',
    maxLevel: 6,
    basePriceCoins: 240,
    priceMultiplier: 1.6,
    statLabel: '+22 Rocket DMG / lvl',
    bonusPerLevel: 22,
  },
  {
    id: 'mine_rack',
    category: 'weapons',
    name: 'Tactical Mine & EMP',
    description: 'Increases EMP shockwave & explosive mine stun and blast.',
    maxLevel: 5,
    basePriceCoins: 260,
    priceMultiplier: 1.65,
    statLabel: '+25 Blast / lvl',
    bonusPerLevel: 25,
  },
  {
    id: 'hull_armor',
    category: 'armor',
    name: 'Reactive Hull Plating',
    description: 'Reinforces tank chassis with additional maximum health.',
    maxLevel: 8,
    basePriceCoins: 140,
    priceMultiplier: 1.5,
    statLabel: '+25 Max HP / lvl',
    bonusPerLevel: 25,
  },
  {
    id: 'energy_shield',
    category: 'armor',
    name: 'Energy Shield Matrix',
    description: 'Adds recharging energy shield capacity that absorbs incoming shells.',
    maxLevel: 6,
    basePriceCoins: 220,
    priceMultiplier: 1.6,
    statLabel: '+20 Shield / lvl',
    bonusPerLevel: 20,
  },
  {
    id: 'auto_repair',
    category: 'armor',
    name: 'Auto-Repair Nanobots',
    description: 'Passively repairs hull damage during combat.',
    maxLevel: 5,
    basePriceCoins: 300,
    priceMultiplier: 1.7,
    statLabel: '+1.5 HP/s / lvl',
    bonusPerLevel: 1.5,
  },
];

export const SKINS: SkinDef[] = [
  {
    id: 'forest',
    name: 'Forest Olive',
    description: 'Classic woodland tactical paint with matte olive finish.',
    priceCoins: 0,
    priceGems: 0,
    primaryColor: '#4a6b3b',
    secondaryColor: '#2f4526',
    pattern: 'camo',
  },
  {
    id: 'desert',
    name: 'Desert Dune',
    description: 'Sun-bleached sandstone camo built for arid campaigns.',
    priceCoins: 300,
    priceGems: 0,
    primaryColor: '#c29b61',
    secondaryColor: '#7a5c32',
    pattern: 'stripes',
  },
  {
    id: 'urban',
    name: 'Urban Slate',
    description: 'Low-visibility gunmetal gray for ruined city warfare.',
    priceCoins: 500,
    priceGems: 0,
    primaryColor: '#4b5563',
    secondaryColor: '#1f2937',
    pattern: 'digital',
  },
  {
    id: 'arctic',
    name: 'Arctic Frost',
    description: 'Glacial white and ice-blue winter camouflage.',
    priceCoins: 750,
    priceGems: 2,
    primaryColor: '#cbd5e1',
    secondaryColor: '#475569',
    pattern: 'camo',
  },
  {
    id: 'gold',
    name: 'Commander Gold',
    description: 'Ceremonial gilded titanium armor for decorated tank commanders.',
    priceCoins: 1500,
    priceGems: 12,
    primaryColor: '#eab308',
    secondaryColor: '#78350f',
    pattern: 'gold',
  },
];

export const POWERUPS: PowerUpDef[] = [
  {
    id: 'repair_kit',
    name: 'Repair Kit',
    description: 'Instantly restores 60% of maximum hull health during battle.',
    priceCoins: 120,
    icon: 'wrench',
    color: '#22c55e',
  },
  {
    id: 'shield_boost',
    name: 'Shield Boost',
    description: 'Deploys a temporary 8-second tactical barrier absorbing all hits.',
    priceCoins: 150,
    icon: 'shield',
    color: '#38bdf8',
  },
  {
    id: 'damage_boost',
    name: 'Overdrive Shells',
    description: 'Doubles cannon & rocket damage for 10 seconds.',
    priceCoins: 180,
    icon: 'flame',
    color: '#f97316',
  },
  {
    id: 'speed_boost',
    name: 'Turbo Engine',
    description: 'Boosts movement speed by +45% for 10 seconds.',
    priceCoins: 110,
    icon: 'zap',
    color: '#eab308',
  },
  {
    id: 'extra_life',
    name: 'Emergency Core',
    description: 'Automatically revives your tank once with 60% HP if destroyed.',
    priceCoins: 350,
    icon: 'heart',
    color: '#ef4444',
  },
];

export function getUpgradePrice(upgrade: UpgradeDef, currentLevel: number): number {
  return Math.round(upgrade.basePriceCoins * Math.pow(upgrade.priceMultiplier, currentLevel));
}

export interface ComputedPlayerStats {
  tank: TankDef;
  skin: SkinDef;
  maxHp: number;
  maxShield: number;
  damage: number;
  fireRate: number;
  speed: number;
  rocketDamage: number;
  empDamage: number;
  autoRepairPerSec: number;
}

export function computePlayerStats(save: SaveData): ComputedPlayerStats {
  const tank = TANKS.find((t) => t.id === save.equippedTank) || TANKS[0];
  const skin = SKINS.find((s) => s.id === save.equippedSkin) || SKINS[0];

  const cannonLvl = save.upgrades.cannon_damage || 0;
  const rateLvl = save.upgrades.fire_rate || 0;
  const rocketLvl = save.upgrades.rocket_pod || 0;
  const mineLvl = save.upgrades.mine_rack || 0;
  const hullLvl = save.upgrades.hull_armor || 0;
  const shieldLvl = save.upgrades.energy_shield || 0;
  const repairLvl = save.upgrades.auto_repair || 0;

  const baseShield = tank.id === 'aegis' ? 60 : tank.id === 'titan' ? 45 : 0;

  return {
    tank,
    skin,
    maxHp: tank.armor + hullLvl * 25,
    maxShield: baseShield + shieldLvl * 20,
    damage: tank.damage + cannonLvl * 8,
    fireRate: Number((tank.fireRate * (1 + rateLvl * 0.12)).toFixed(2)),
    speed: tank.speed,
    rocketDamage: 65 + rocketLvl * 22,
    empDamage: 45 + mineLvl * 25,
    autoRepairPerSec: repairLvl * 1.5,
  };
}

export interface PurchaseResult {
  success: boolean;
  message: string;
  save: SaveData;
}

export function purchaseTank(save: SaveData, tankId: string): PurchaseResult {
  const tank = TANKS.find((t) => t.id === tankId);
  if (!tank) return { success: false, message: 'Tank not found', save };
  if (save.ownedTanks.includes(tankId)) {
    return {
      success: true,
      message: `${tank.name} equipped`,
      save: { ...save, equippedTank: tankId },
    };
  }
  if (save.coins < tank.priceCoins || save.gems < tank.priceGems) {
    return { success: false, message: 'Not enough Coins or Gems', save };
  }
  return {
    success: true,
    message: `Purchased & equipped ${tank.name}!`,
    save: {
      ...save,
      coins: save.coins - tank.priceCoins,
      gems: save.gems - tank.priceGems,
      ownedTanks: [...save.ownedTanks, tankId],
      equippedTank: tankId,
    },
  };
}

export function purchaseUpgrade(save: SaveData, upgradeId: string): PurchaseResult {
  const upgrade = UPGRADES.find((u) => u.id === upgradeId);
  if (!upgrade) return { success: false, message: 'Upgrade not found', save };
  const lvl = save.upgrades[upgradeId] || 0;
  if (lvl >= upgrade.maxLevel) {
    return { success: false, message: 'Already at max level', save };
  }
  const price = getUpgradePrice(upgrade, lvl);
  if (save.coins < price) {
    return { success: false, message: 'Not enough Coins', save };
  }
  return {
    success: true,
    message: `${upgrade.name} upgraded to Lv.${lvl + 1}`,
    save: {
      ...save,
      coins: save.coins - price,
      upgrades: { ...save.upgrades, [upgradeId]: lvl + 1 },
    },
  };
}

export function purchaseSkin(save: SaveData, skinId: string): PurchaseResult {
  const skin = SKINS.find((s) => s.id === skinId);
  if (!skin) return { success: false, message: 'Skin not found', save };
  if (save.ownedSkins.includes(skinId)) {
    return {
      success: true,
      message: `${skin.name} equipped`,
      save: { ...save, equippedSkin: skinId },
    };
  }
  if (save.coins < skin.priceCoins || save.gems < skin.priceGems) {
    return { success: false, message: 'Not enough Coins or Gems', save };
  }
  return {
    success: true,
    message: `Unlocked & equipped ${skin.name}`,
    save: {
      ...save,
      coins: save.coins - skin.priceCoins,
      gems: save.gems - skin.priceGems,
      ownedSkins: [...save.ownedSkins, skinId],
      equippedSkin: skinId,
    },
  };
}

export function purchasePowerUp(save: SaveData, powerUpId: PowerUpDef['id']): PurchaseResult {
  const item = POWERUPS.find((p) => p.id === powerUpId);
  if (!item) return { success: false, message: 'Power-up not found', save };
  if (save.coins < item.priceCoins) {
    return { success: false, message: 'Not enough Coins', save };
  }
  return {
    success: true,
    message: `Bought 1x ${item.name}`,
    save: {
      ...save,
      coins: save.coins - item.priceCoins,
      powerUps: {
        ...save.powerUps,
        [powerUpId]: (save.powerUps[powerUpId] || 0) + 1,
      },
    },
  };
}
