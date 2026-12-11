window.TankShop = (function () {
  var TANKS = [
    { id: 'ranger', name: 'M4 Ranger', role: 'Balanced Infantry', description: 'Reliable starter medium tank.', speed: 190, armor: 120, damage: 28, fireRate: 2.2, priceCoins: 0, priceGems: 0, hullColor: '#4a6b3b', accentColor: '#8eb85c', turretStyle: 'standard' },
    { id: 'viper', name: 'Sand Viper', role: 'Fast Recon', description: 'High-mobility desert scout.', speed: 245, armor: 105, damage: 25, fireRate: 3.1, priceCoins: 450, priceGems: 0, hullColor: '#b58947', accentColor: '#e6be6a', turretStyle: 'standard' },
    { id: 'ironclad', name: 'Ironclad Mk.II', role: 'Heavy Armor', description: 'Thick composite frontal hull.', speed: 155, armor: 210, damage: 38, fireRate: 1.7, priceCoins: 900, priceGems: 0, hullColor: '#4e5d6c', accentColor: '#91a4b7', turretStyle: 'heavy' },
    { id: 'timberwolf', name: 'Timber Wolf', role: 'Ambush Striker', description: 'High-velocity precision cannon.', speed: 205, armor: 165, damage: 44, fireRate: 2.1, priceCoins: 1600, priceGems: 5, hullColor: '#3a5a40', accentColor: '#a3b18a', turretStyle: 'rail' },
    { id: 'frostbite', name: 'Frostbite TD', role: 'Precision Destroyer', description: 'Arctic armor-piercing destroyer.', speed: 195, armor: 190, damage: 56, fireRate: 1.9, priceCoins: 2600, priceGems: 10, hullColor: '#415a77', accentColor: '#98c1d9', turretStyle: 'rail' },
    { id: 'stormbreaker', name: 'Stormbreaker', role: 'Twin-Cannon Assault', description: 'Dual-barrel rapid salvo turret.', speed: 200, armor: 240, damage: 42, fireRate: 3.4, priceCoins: 4200, priceGems: 18, hullColor: '#2b3d4f', accentColor: '#56cfe1', turretStyle: 'twin' },
    { id: 'aegis', name: 'Cobalt Aegis', role: 'Shielded Vanguard', description: 'Rechargeable plasma deflector shield.', speed: 210, armor: 280, damage: 58, fireRate: 2.5, priceCoins: 6500, priceGems: 28, hullColor: '#1d3557', accentColor: '#38bdf8', turretStyle: 'heavy' },
    { id: 'titan', name: 'Crimson Titan', role: 'Apex Dreadnought', description: 'Boss-tier apex heavy battle tank.', speed: 215, armor: 360, damage: 76, fireRate: 3.0, priceCoins: 10000, priceGems: 45, hullColor: '#2a1a1f', accentColor: '#ef4444', turretStyle: 'titan' }
  ];

  var UPGRADES = [
    { id: 'cannon_damage', category: 'weapons', name: 'Cannon Caliber', description: '+8 cannon damage per level.', maxLevel: 8, basePriceCoins: 150, priceMultiplier: 1.55 },
    { id: 'fire_rate', category: 'weapons', name: 'Autoloader Mechanism', description: '+12% fire rate per level.', maxLevel: 8, basePriceCoins: 180, priceMultiplier: 1.55 },
    { id: 'rocket_pod', category: 'weapons', name: 'Homing Rocket Pod', description: '+22 rocket splash damage per level.', maxLevel: 6, basePriceCoins: 240, priceMultiplier: 1.6 },
    { id: 'mine_rack', category: 'weapons', name: 'Tactical EMP Blast', description: '+25 EMP damage per level.', maxLevel: 5, basePriceCoins: 260, priceMultiplier: 1.65 },
    { id: 'hull_armor', category: 'armor', name: 'Reactive Hull Plating', description: '+25 Max HP per level.', maxLevel: 8, basePriceCoins: 140, priceMultiplier: 1.5 },
    { id: 'energy_shield', category: 'armor', name: 'Energy Shield Matrix', description: '+20 Shield capacity per level.', maxLevel: 6, basePriceCoins: 220, priceMultiplier: 1.6 },
    { id: 'auto_repair', category: 'armor', name: 'Auto-Repair Nanobots', description: '+1.5 HP/sec regeneration per level.', maxLevel: 5, basePriceCoins: 300, priceMultiplier: 1.7 }
  ];

  var SKINS = [
    { id: 'forest', name: 'Forest Olive', description: 'Classic woodland tactical paint.', priceCoins: 0, priceGems: 0, primaryColor: '#4a6b3b', secondaryColor: '#2f4526', pattern: 'camo' },
    { id: 'desert', name: 'Desert Dune', description: 'Sun-bleached sandstone camo.', priceCoins: 300, priceGems: 0, primaryColor: '#c29b61', secondaryColor: '#7a5c32', pattern: 'stripes' },
    { id: 'urban', name: 'Urban Slate', description: 'Low-visibility gunmetal gray.', priceCoins: 500, priceGems: 0, primaryColor: '#4b5563', secondaryColor: '#1f2937', pattern: 'digital' },
    { id: 'arctic', name: 'Arctic Frost', description: 'Glacial winter camouflage.', priceCoins: 750, priceGems: 2, primaryColor: '#cbd5e1', secondaryColor: '#475569', pattern: 'camo' },
    { id: 'gold', name: 'Commander Gold', description: 'Ceremonial gilded titanium armor.', priceCoins: 1500, priceGems: 12, primaryColor: '#eab308', secondaryColor: '#78350f', pattern: 'gold' }
  ];

  var POWERUPS = [
    { id: 'repair_kit', name: 'Repair Kit', description: 'Restores 60% HP during battle.', priceCoins: 120 },
    { id: 'shield_boost', name: 'Shield Boost', description: '8-second invulnerable tactical barrier.', priceCoins: 150 },
    { id: 'damage_boost', name: 'Overdrive Shells', description: '2x weapon damage for 10 seconds.', priceCoins: 180 },
    { id: 'speed_boost', name: 'Turbo Engine', description: '+45% speed for 10 seconds.', priceCoins: 110 },
    { id: 'extra_life', name: 'Emergency Core', description: 'Auto-revives once with 60% HP.', priceCoins: 350 }
  ];

  function getUpgradePrice(upg, lvl) {
    return Math.round(upg.basePriceCoins * Math.pow(upg.priceMultiplier, lvl));
  }

  function computeStats(save) {
    var tank = TANKS.find(function (t) { return t.id === save.equippedTank; }) || TANKS[0];
    var skin = SKINS.find(function (s) { return s.id === save.equippedSkin; }) || SKINS[0];
    var u = save.upgrades || {};
    var baseShield = tank.id === 'aegis' ? 60 : tank.id === 'titan' ? 45 : 0;
    return {
      tank: tank,
      skin: skin,
      maxHp: tank.armor + (u.hull_armor || 0) * 25,
      maxShield: baseShield + (u.energy_shield || 0) * 20,
      damage: tank.damage + (u.cannon_damage || 0) * 8,
      fireRate: Number((tank.fireRate * (1 + (u.fire_rate || 0) * 0.12)).toFixed(2)),
      speed: tank.speed,
      rocketDamage: 65 + (u.rocket_pod || 0) * 22,
      empDamage: 45 + (u.mine_rack || 0) * 25,
      autoRepairPerSec: (u.auto_repair || 0) * 1.5
    };
  }

  return {
    TANKS: TANKS,
    UPGRADES: UPGRADES,
    SKINS: SKINS,
    POWERUPS: POWERUPS,
    getUpgradePrice: getUpgradePrice,
    computeStats: computeStats
  };
})();
