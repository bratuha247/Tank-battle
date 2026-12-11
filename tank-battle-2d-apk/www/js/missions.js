window.TankMissions = (function () {
  var CHAPTERS = [
    { name: 'Iron Outpost', biome: 'forest' },
    { name: 'Scorched Dunes', biome: 'desert' },
    { name: 'Steel Valley', biome: 'urban' },
    { name: 'Frostline Ridge', biome: 'arctic' },
    { name: 'Red Canyon', biome: 'desert' },
    { name: 'Ruined Citadel', biome: 'urban' },
    { name: 'Obsidian Basin', biome: 'volcanic' },
    { name: 'Stormfront Bay', biome: 'forest' },
    { name: 'Titan Foundry', biome: 'volcanic' },
    { name: 'Final Bastion', biome: 'urban' }
  ];

  var TITLES = [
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
    'Imperial Plaza', 'High Command', 'Last Stand', 'Doomsday Gate', 'Omega Sovereign'
  ];

  var BOSSES = [
    'Mk-I Iron Sentinel', 'Dune Colossus', 'Steel Warden X', 'Frostbite Leviathan', 'Cinder Dreadnought',
    'Citadel Overlord', 'Vulcan Behemoth', 'Tempest Kraken', 'Forge Titan Prime', 'Omega Sovereign'
  ];

  var CYCLE = [
    'destroy_all', 'timed_elimination', 'protect_target', 'reach_extraction', 'destroy_all',
    'defend_waves', 'escort', 'survive', 'destroy_all', 'boss'
  ];

  var MISSIONS = [];
  for (var id = 1; id <= 100; id++) {
    var chIdx = Math.floor((id - 1) / 10);
    var pos = (id - 1) % 10;
    var ch = CHAPTERS[chIdx];
    var type = id === 1 ? 'destroy_all' : CYCLE[pos];
    var isBoss = type === 'boss';
    var baseCount = Math.min(26, 3 + Math.floor(id * 0.22));
    var enemies = {
      light: id === 1 ? 3 : id === 2 ? 4 : Math.max(1, Math.round(baseCount * (id < 15 ? 0.75 : 0.38))),
      heavy: id >= 3 ? Math.max(1, Math.floor(baseCount * 0.25)) : 0,
      sniper: id >= 5 ? Math.floor(baseCount * 0.2) : 0,
      bomber: id >= 7 ? Math.floor(baseCount * 0.17) : 0,
      boss: isBoss ? 1 : 0
    };

    var timeLimit = 0;
    var targetDuration = 0;
    var objectiveText = 'Eliminate all enemy armor';
    var description = 'Sweep ' + ch.name + ' and neutralize every hostile tank unit.';

    if (type === 'timed_elimination') {
      timeLimit = Math.max(60, Math.round(95 + baseCount * 4 - id * 0.15));
      objectiveText = 'Destroy all enemies within ' + timeLimit + 's';
    } else if (type === 'survive') {
      targetDuration = Math.min(75, 30 + Math.floor(id * 0.45));
      timeLimit = targetDuration;
      objectiveText = 'Survive enemy assault for ' + targetDuration + 's';
    } else if (type === 'protect_target') {
      targetDuration = Math.min(80, 35 + Math.floor(id * 0.4));
      timeLimit = targetDuration;
      objectiveText = 'Protect Allied HQ for ' + targetDuration + 's';
    } else if (type === 'reach_extraction') {
      timeLimit = Math.max(70, 110 - Math.floor(id * 0.2));
      objectiveText = 'Reach the green Extraction Zone';
    } else if (type === 'escort') {
      targetDuration = Math.min(85, 40 + Math.floor(id * 0.4));
      timeLimit = 120;
      objectiveText = 'Escort Allied Supply Tank to Extraction';
    } else if (type === 'defend_waves') {
      targetDuration = Math.min(85, 40 + Math.floor(id * 0.45));
      objectiveText = 'Repel all enemy tank waves';
    } else if (type === 'boss') {
      objectiveText = 'Defeat Boss: ' + BOSSES[chIdx];
      description = 'High-threat armored command vehicle detected in ' + ch.name + '.';
    }

    var threeStarTime = Math.round(35 + baseCount * 3.5 + (isBoss ? 25 : 0));
    MISSIONS.push({
      id: id,
      chapter: chIdx + 1,
      chapterName: ch.name,
      name: TITLES[id - 1],
      type: type,
      biome: ch.biome,
      objectiveText: objectiveText,
      description: description,
      enemies: enemies,
      timeLimit: timeLimit,
      targetDuration: targetDuration,
      mapSeed: id * 7919 + chIdx * 104729,
      rewards: {
        coins: Math.round((80 + id * 18) * (isBoss ? 1.8 : 1)),
        gems: isBoss ? 5 + chIdx * 2 : id % 5 === 0 ? 2 : 0
      },
      starThresholds: {
        threeStarTime: threeStarTime,
        twoStarTime: Math.round(threeStarTime * 1.55),
        maxDamagePercentForThreeStars: isBoss ? 65 : 45
      }
    });
  }

  function getById(missionId) {
    return MISSIONS[missionId - 1] || MISSIONS[0];
  }

  function calculateStars(mission, res) {
    if (!res.victory) return 0;
    var stars = 1;
    var dmgPct = res.maxHp > 0 ? (res.damageTaken / res.maxHp) * 100 : 0;
    if (res.timeElapsed <= mission.starThresholds.twoStarTime && !res.revivedUsed) stars = 2;
    if (
      res.timeElapsed <= mission.starThresholds.threeStarTime &&
      dmgPct <= mission.starThresholds.maxDamagePercentForThreeStars &&
      !res.revivedUsed
    ) stars = 3;
    return stars;
  }

  return { MISSIONS: MISSIONS, getById: getById, calculateStars: calculateStars };
})();
