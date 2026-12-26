// Deterministic seeded randomness: mulberry generator, value noise, fractal patchwork,
// hash scatter for props, weighted picks and smooth interpolation helpers.
export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashCoordinates(x, z, seed = 0) {
  let h = Math.imul(Math.round(x * 8) + seed * 101, 374761393);
  h = Math.imul(h ^ (Math.round(z * 8) + seed * 57), 668265263);
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise(x, z, seed = 0) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const smooth = (t) => t * t * (3 - 2 * t);
  const a = hashCoordinates(xi, zi, seed);
  const b = hashCoordinates(xi + 1, zi, seed);
  const c = hashCoordinates(xi, zi + 1, seed);
  const d = hashCoordinates(xi + 1, zi + 1, seed);
  const u = smooth(xf), v = smooth(zf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fractalNoise(x, z, octaves = 4, seed = 0) {
  let total = 0, amplitude = 0.55, frequency = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    total += valueNoise(x * frequency, z * frequency, seed + i * 17) * amplitude;
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2.13;
  }
  return total / norm;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const distance2D = (ax, az, bx, bz) => Math.hypot(bx - ax, bz - az);
export const angleWrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const angleLerp = (a, b, t) => a + angleWrap(b - a) * t;

export function pickWeighted(random, entries) {
  let total = 0;
  for (const e of entries) total += e.weight;
  let roll = random() * total;
  for (const e of entries) {
    roll -= e.weight;
    if (roll <= 0) return e.value;
  }
  return entries[entries.length - 1].value;
}

export function shuffleWith(random, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function scatterPoints(random, count, place) {
  const points = [];
  let guard = count * 30;
  while (points.length < count && guard-- > 0) {
    const candidate = place(random);
    if (candidate) points.push(candidate);
  }
  return points;
}
