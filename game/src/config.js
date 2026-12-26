// Tidewarden tuning: world scale, golden-hour palette, camera feel, hero speeds, vehicle pace,
// day length, weather cadence, combat numbers and every key binding in one readable place.
export const WORLD = {
  name: 'Tidewarden — Isles of the Ember Tide',
  seed: 20261226,
  radius: 980,            // playable disc; open sea beyond fades into haze
  seaLevel: 0,
  terrainStep: 13,        // heightfield mesh spacing in world units
  terrainReach: 620,      // terrain quads drawn within this range of the camera
  propReach: 620,
  fogNear: 350,
  fogFar: 1420,
  dayLengthSeconds: 420,  // one full sunrise-to-sunrise cycle
  startHour: 17.35,       // golden hour: long shadows, warm horizon
};

export const HERO = {
  walkSpeed: 26, sprintSpeed: 44, swimSpeed: 15,
  jumpVelocity: 21, gravity: 52,
  glideFallSpeed: 6.5, glideForwardSpeed: 46, glideTurnRate: 1.7,
  cartSpeed: 68, cartTurnRate: 1.45,
  boatSpeed: 58, boatTurnRate: 0.85,
  maxHealth: 100, maxStamina: 100, maxMana: 60,
  swordDamage: 16, swordRange: 7.5, swordArcRadians: 1.9,
  interactRange: 11,
};

export const CAMERA = {
  fieldOfView: 0.95,          // radians, wide enough to frame a horizon of landmarks
  followDistance: 34,
  followHeight: 15,
  lookAhead: 26,
  minPitch: -0.12, maxPitch: 1.05,
  mouseSensitivity: 0.0042,
  wheelZoomMin: 16, wheelZoomMax: 78,
};

export const KEYS = {
  forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'], jumpGlide: ['Space'],
  interact: ['KeyE'], attack: ['KeyF'], fish: ['KeyR'],
  cookCraft: ['KeyC'], chart: ['KeyM'], journal: ['KeyJ'],
  trade: ['KeyB'], help: ['KeyH'], pause: ['KeyP'],
  runeOne: ['Digit1'], runeTwo: ['Digit2'], runeThree: ['Digit3'],
  eatMeal: ['KeyQ'], whistleCart: ['KeyV'],
};

export const PALETTE = {
  skyZenithDay: '#3d7ac8', skyHorizonDay: '#cfe8f2',
  skyZenithGolden: '#4a5aa8', skyMidGolden: '#e8845a', skyHorizonGolden: '#ffd9a0',
  skyZenithNight: '#0d1730', skyHorizonNight: '#2c3a5e',
  sunCore: '#fff3c4', sunGlow: 'rgba(255,190,90,',
  fogDay: [196, 222, 235], fogGolden: [246, 196, 150], fogNight: [38, 52, 84],
  seaShallow: '#3fa8b8', seaDeep: '#1d5f86', seaSunset: '#e08a52',
  sand: '#ecd9a4', meadow: '#69b455', meadowDry: '#a8bf57',
  pineForest: '#3e7d46', autumnLeaf: '#d97b3f', marsh: '#5d8a6a',
  desert: '#e8c078', snow: '#f4f8fc', ash: '#8a6a5e', rock: '#8a7f78',
  crystal: '#7fd8d0', lava: '#ff6a26', lavaCore: '#ffc23d',
  parchment: '#f0dfb2', parchmentEdge: '#c9a86a', ink: '#4a341f',
  gold: '#ffc93d', questGold: '#ffd94d', healthRed: '#e5484d',
  staminaGreen: '#7ed957', manaBlue: '#4db2ff',
  cloakTeal: '#177e7a', scarfCoral: '#ff7a59', tunicCream: '#f2e3c2',
  roofTerracotta: '#c65a3a', roofSlate: '#4a5a72', roofTeal: '#2a7a72',
  wallCream: '#f4e6c4', wallRose: '#eec9a8', wallMint: '#cfe3c0', timber: '#7a5230',
};

export const WEATHER_KINDS = ['clear', 'golden', 'breeze', 'storm', 'rainbow', 'petals', 'snowfall', 'emberfall'];
export const WEATHER_MIN_SECONDS = 55;
export const WEATHER_MAX_SECONDS = 130;

export const ECONOMY = {
  startGold: 40,
  reputationPriceStep: 0.04,   // each reputation point shaves 4% off shop prices
  caravanDiscount: 0.25,
  meteorShardValue: 60,
  pearlValue: 12,
};

export const COMBAT = {
  heroInvulnerableSeconds: 0.55,
  enemyAggroRange: 64,
  bossAggroRange: 120,
  bossEnrageFraction: 0.35,
  minionWaveSize: 3,
};

export const SHOT_NAMES = ['cover', 'boss', 'voyage', 'chart'];
export const SAVE_KEY = 'tidewarden-ember-tide-save-v1';
