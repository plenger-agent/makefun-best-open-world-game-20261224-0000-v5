// Creatures of the isles: four enemy kinds with distinct silhouettes and habits, the lava-lake
// boss Pyrrhos with enrage and minion waves, plus the gentle wildlife that makes meadows feel
// lived in — deer, sheep, foxes, crabs and gull flocks.
export const ENEMY_KINDS = {
  ashHusk: {
    name: 'Ash Husk', health: 42, damage: 9, speed: 13, aggro: 62, xp: 30, gold: [4, 11],
    body: '#4a3a3e', accent: '#ff8a3d', scale: 1.05, habitat: 'ash',
    blurb: 'A cinder spirit in a cracked shell; its core glows when it lunges.',
  },
  reefCrab: {
    name: 'Reef Crab', health: 34, damage: 7, speed: 11, aggro: 48, xp: 22, gold: [3, 8],
    body: '#d95f43', accent: '#ffd9a0', scale: 0.95, habitat: 'beach',
    blurb: 'Sideways, snappy and deeply territorial about tide pools.',
  },
  thornWolf: {
    name: 'Thorn Wolf', health: 38, damage: 11, speed: 21, aggro: 72, xp: 34, gold: [2, 7],
    body: '#5d6a72', accent: '#a8bf57', scale: 1.0, habitat: 'meadow',
    blurb: 'Fast pack hunters that circle before they commit.',
  },
  frostWisp: {
    name: 'Frost Wisp', health: 30, damage: 12, speed: 16, aggro: 68, xp: 40, gold: [6, 14],
    body: '#bfe6f2', accent: '#4db2ff', scale: 0.9, habitat: 'snow',
    blurb: 'A lantern of blue cold drifting over the Veyra snows.',
  },
  marshGloom: {
    name: 'Marsh Gloom', health: 48, damage: 10, speed: 10, aggro: 55, xp: 38, gold: [5, 12],
    body: '#3f6a58', accent: '#c8ff7a', scale: 1.15, habitat: 'marsh',
    blurb: 'It wears the marsh like a coat and resents visitors.',
  },
};

export const BOSS = {
  id: 'pyrrhos',
  name: 'Pyrrhos, Warden of Cindervault',
  health: 620, damage: 20, speed: 12, scale: 3.1,
  body: '#6a3a34', belly: '#ffb03d', core: '#ffe27a', horns: '#f2e3c2',
  phases: [
    { until: 1.0, label: 'Pyrrhos stirs — the lava lake brightens' },
    { until: 0.65, label: 'Pyrrhos calls ash husks from the crater rim' },
    { until: 0.35, label: 'Pyrrhos enrages — ember rain over the lake' },
  ],
  victoryLine: 'Pyrrhos bows its great head. "Warden... you came as a friend." The mountain exhales, and the isles breathe again.',
};

export const WILDLIFE = {
  deer: { name: 'Meadow Deer', body: '#b07a4a', accent: '#f2e3c2', speed: 17, count: 14, biomes: ['meadow', 'autumn'] },
  sheep: { name: 'Lanternwick Sheep', body: '#f4ead2', accent: '#8a7f78', speed: 7, count: 16, biomes: ['meadow'] },
  fox: { name: 'Emberleaf Fox', body: '#e07840', accent: '#fff3e0', speed: 19, count: 8, biomes: ['autumn', 'pine'] },
  crab: { name: 'Tidepool Crab', body: '#e88a5a', accent: '#ffd9a0', speed: 6, count: 12, biomes: ['beach', 'crystal'] },
  goat: { name: 'Veyra Goat', body: '#d8d2c4', accent: '#5a4a4c', speed: 12, count: 8, biomes: ['snow', 'pine'] },
};

// Spawn anchors per enemy kind, scattered along roads and wild places worth guarding.
export const ENEMY_SPAWNS = [
  ['thornWolf', -235, 205], ['thornWolf', -150, 60], ['thornWolf', 60, 300], ['thornWolf', -320, -60],
  ['reefCrab', 300, 360], ['reefCrab', 505, 345], ['reefCrab', 590, 255], ['reefCrab', -420, 330],
  ['ashHusk', 415, -330], ['ashHusk', 445, -405], ['ashHusk', 520, -380], ['ashHusk', 390, -285],
  ['frostWisp', -70, -440], ['frostWisp', -160, -480], ['frostWisp', -40, -380],
  ['marshGloom', -500, 130], ['marshGloom', -420, 20], ['marshGloom', -545, -40],
  ['thornWolf', 240, 140], ['reefCrab', 640, -60], ['ashHusk', 555, -470],
];
