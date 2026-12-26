// Sky and season: a full day-night cycle with sun position and light levels, plus dynamic
// weather that follows the biome under your boots — storm rain, rainbows after showers,
// grove petals, summit snowfall and emberfall near the volcano.
import { WORLD, PALETTE } from './config.js';
import { clamp, lerp } from './random.js';

export const WEATHER_DEFS = {
  clear: { label: 'Clear skies', wind: 0.4, particle: null, fogScale: 1 },
  golden: { label: 'Golden hour glow', wind: 0.3, particle: 'motes', fogScale: 0.95 },
  breeze: { label: 'Sea breeze', wind: 1.0, particle: 'leaves', fogScale: 1 },
  storm: { label: 'Storm over the Ember Tide', wind: 2.2, particle: 'rain', fogScale: 0.55 },
  rainbow: { label: 'Rainbow after rain', wind: 0.5, particle: 'motes', fogScale: 0.9 },
  petals: { label: 'Emberleaf petals', wind: 0.7, particle: 'petals', fogScale: 0.95 },
  snowfall: { label: 'Veyra snowfall', wind: 0.9, particle: 'snow', fogScale: 0.7 },
  emberfall: { label: 'Emberfall', wind: 0.8, particle: 'embers', fogScale: 0.8 },
};

export function sunPosition(hour) {
  // Hour 6 sunrise east, 12 noon high, 18.6 sunset west; azimuth sweeps the compass.
  const t = (hour - 6) / 12.6;
  const elevation = Math.sin(clamp(t, -0.25, 1.25) * Math.PI);
  const azimuth = lerp(-1.35, 1.35, clamp(t, 0, 1)); // radians from south, east negative
  return { elevation, azimuth, isDay: elevation > -0.06 };
}

export function lightLevelAt(hour) {
  const { elevation } = sunPosition(hour);
  return clamp(0.24 + elevation * 0.95, 0.2, 1.08);
}

export function goldenAmountAt(hour) {
  const { elevation } = sunPosition(hour);
  return clamp(1 - Math.abs(elevation - 0.16) * 3.4, 0, 1);
}

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const css = (rgb) => `rgb(${rgb.map((c) => Math.round(clamp(c, 0, 255))).join(',')})`;

export function skyColoursAt(hour) {
  const golden = goldenAmountAt(hour);
  const day = clamp(sunPosition(hour).elevation * 2.4 + 0.25, 0, 1);
  const zenith = mix(mix(hexRgb(PALETTE.skyZenithNight), hexRgb(PALETTE.skyZenithDay), day), hexRgb(PALETTE.skyZenithGolden), golden * 0.75);
  const mid = mix(mix(hexRgb(PALETTE.skyHorizonNight), hexRgb('#8fc4e4'), day), hexRgb(PALETTE.skyMidGolden), golden * 0.85);
  const horizon = mix(mix(hexRgb(PALETTE.skyHorizonNight), hexRgb(PALETTE.skyHorizonDay), day), hexRgb(PALETTE.skyHorizonGolden), golden);
  const fog = mix(mix(PALETTE.fogNight, PALETTE.fogDay, day), PALETTE.fogGolden, golden * 0.9);
  return { zenith: css(zenith), mid: css(mid), horizon: css(horizon), fog, golden, day };
}

export function nextWeatherFor(biome, hour, random, previous) {
  const golden = goldenAmountAt(hour);
  const pool = [];
  const add = (kind, weight) => pool.push({ value: kind, weight });
  add('clear', 30);
  add('breeze', 18);
  if (golden > 0.45) add('golden', 34);
  if (previous === 'storm') add('rainbow', 42);
  else add('storm', 9);
  if (biome === 'autumn') add('petals', 40);
  if (biome === 'snow') add('snowfall', 44);
  if (biome === 'ash') add('emberfall', 42);
  if (biome === 'marsh') add('breeze', 16);
  let total = 0;
  for (const p of pool) total += p.weight;
  let roll = random() * total;
  for (const p of pool) {
    roll -= p.weight;
    if (roll <= 0) return p.value;
  }
  return 'clear';
}

export function advanceClock(state, deltaSeconds) {
  state.hour = (state.hour + (deltaSeconds / WORLD.dayLengthSeconds) * 24) % 24;
  return state.hour;
}

export function formatHour(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
