// The Ember Tide heightfield: one great island plus satellite isles, eight biomes painted by
// height, slope and region, a dirt road network worn into the vertex colours, crater lava,
// shore foam and a prebuilt terrain mesh the renderer streams by distance.
import { WORLD, PALETTE } from './config.js';
import { fractalNoise, hashCoordinates, clamp, lerp, smoothstep, distance2D } from './random.js';

// Gaussian landmasses: [x, z, summitHeight, falloffRadius]. Summed, they sculpt the archipelago.
const LANDMASSES = [
  [0, 40, 24, 545],        // the great island's broad back
  [-330, 190, 15, 345],    // west meadow shoulder
  [170, -70, 34, 195],     // castle hill
  [-110, -515, 142, 275],  // snow peak of Mount Veyra
  [475, -455, 120, 245],   // Mount Cindervault, the volcano
  [565, -135, 22, 170],    // lighthouse point
  [30, 565, 20, 305],      // southern dune sea
  [-525, 35, 13, 245],     // mushroom marsh flats
  [545, 305, 16, 190],     // crystal cove headland
  [-385, -225, 30, 265],   // autumn grove rise
  [125, -335, 37, 275],    // pine forest highlands
  [-725, -345, 40, 155],   // Gullrest Isle
  [765, -565, 50, 175],    // Emberwatch Isle
  [885, 215, 34, 135],     // Saltspire Isle
  [-765, 425, 29, 155],    // Turtlebone Isle
  [185, 825, 33, 165],     // Palmshade Isle
  [-245, -825, 39, 155],   // Frostfall Isle
  [700, 640, 26, 140],     // Lantern Isle
];

// Flattened terraces where people built: [x, z, terraceHeight, radius].
const TERRACES = [
  [-70, 150, 15, 165],   // Lanternwick village green
  [335, 305, 3.5, 125],  // Gullharbor quays
  [170, -70, 37, 95],    // Castle Emberhold bailey
  [-305, 305, 31, 85],   // Warden's Overlook, where the journey begins
  [565, -135, 17, 60],   // lighthouse yard
  [30, 545, 9, 80],      // Sunspill Oasis camp
  [-470, 80, 7, 75],     // Marshlight stilt village
  [545, 300, 8, 70],     // Crystal Cove jetty
];

export const VOLCANO = { x: 475, z: -455, craterRadius: 62, lavaHeight: 104 };
export const SNOW_PEAK = { x: -110, z: -515 };

export function rawHeightAt(x, z) {
  let h = -15; // sea floor
  for (const [cx, cz, summit, radius] of LANDMASSES) {
    const dx = x - cx, dz = z - cz;
    const d2 = (dx * dx + dz * dz) / (radius * radius);
    if (d2 < 6) h += summit * Math.exp(-d2);
  }
  // Rolling detail, stronger on high ground so beaches stay gentle.
  const detail = fractalNoise(x * 0.006, z * 0.006, 4, 7) - 0.5;
  const crag = fractalNoise(x * 0.02, z * 0.02, 3, 23) - 0.5;
  h += detail * clamp(h * 0.55, 1.5, 26) + crag * clamp(h * 0.16, 0, 7);
  // Cindervault's crater bowl, holding the lava lake the boss guards.
  const craterDist = distance2D(x, z, VOLCANO.x, VOLCANO.z);
  if (craterDist < VOLCANO.craterRadius * 1.7) {
    const bowl = smoothstep(VOLCANO.craterRadius * 1.7, VOLCANO.craterRadius * 0.55, craterDist);
    h = lerp(h, VOLCANO.lavaHeight + 3, bowl * 0.92);
  }
  // Gullharbor bay and the east channel: carved water the boat can actually sail.
  for (const [cx, cz, radius] of [[445, 445, 205], [695, 150, 155], [735, 330, 170]]) {
    const d = distance2D(x, z, cx, cz);
    if (d < radius * 1.5) {
      const blend = smoothstep(radius * 1.5, radius * 0.4, d);
      h = lerp(h, -7, blend * 0.96);
    }
  }
  for (const [cx, cz, terrace, radius] of TERRACES) {
    const d = distance2D(x, z, cx, cz);
    if (d < radius * 1.6) {
      const blend = smoothstep(radius * 1.6, radius * 0.45, d);
      h = lerp(h, terrace, blend * 0.94);
    }
  }
  return h;
}

const heightCache = new Map();
export function heightAt(x, z) {
  const key = `${Math.round(x * 2)},${Math.round(z * 2)}`;
  let h = heightCache.get(key);
  if (h === undefined) {
    h = rawHeightAt(x, z);
    if (heightCache.size > 60000) heightCache.clear();
    heightCache.set(key, h);
  }
  return h;
}

export function slopeAt(x, z) {
  const e = 6;
  const dx = heightAt(x + e, z) - heightAt(x - e, z);
  const dz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}

export const BIOMES = {
  beach: { name: 'Shellstrand Beach', ground: PALETTE.sand },
  meadow: { name: 'Lanternwick Meadows', ground: PALETTE.meadow },
  pine: { name: 'Pinewatch Highlands', ground: PALETTE.pineForest },
  autumn: { name: 'Emberleaf Grove', ground: PALETTE.autumnLeaf },
  desert: { name: 'Sunspill Dunes', ground: PALETTE.desert },
  marsh: { name: 'Mushroom Marsh', ground: PALETTE.marsh },
  snow: { name: 'Mount Veyra Snows', ground: PALETTE.snow },
  ash: { name: 'Cindervault Ashfields', ground: PALETTE.ash },
  crystal: { name: 'Crystal Cove', ground: PALETTE.crystal },
  sea: { name: 'The Ember Tide', ground: PALETTE.seaDeep },
};

export function biomeAt(x, z, h = heightAt(x, z)) {
  if (h < 0.4) return 'sea';
  if (distance2D(x, z, VOLCANO.x, VOLCANO.z) < 310 && h > 16) return 'ash';
  if (h > 74 || (distance2D(x, z, SNOW_PEAK.x, SNOW_PEAK.z) < 215 && h > 42)) return 'snow';
  if (h < 2.1) return 'beach';
  if (z > 425 && h < 42 && Math.abs(x) < 430) return 'desert';
  if (x < -425 && z > -160 && z < 300) return 'marsh';
  if (distance2D(x, z, 545, 305) < 165) return 'crystal';
  if (distance2D(x, z, -385, -225) < 275) return 'autumn';
  if (z < -175 && h > 17) return 'pine';
  return 'meadow';
}

// The golden road: waypoint chains the route dots, caravan and chart all follow.
export const ROAD_CHAINS = [
  [[-305, 305], [-215, 235], [-130, 185], [-70, 150], [5, 118], [80, 82], [128, 38], [150, -12], [170, -62]],
  [[-70, 150], [45, 205], [150, 248], [245, 282], [330, 300]],
  [[-70, 150], [-205, 128], [-335, 105], [-455, 88]],
  [[170, -62], [158, -185], [132, -300], [122, -335]],
  [[170, -62], [285, -88], [405, -108], [500, -124], [558, -132]],
  [[330, 300], [430, 298], [532, 300]],
  [[-70, 150], [-48, 300], [-18, 435], [24, 532]],
  [[122, -335], [10, -405], [-88, -468]],
  [[500, -124], [452, -245], [415, -345], [438, -425], [468, -448]],
  [[-385, -225], [-268, -140], [-140, -55], [40, -28], [150, -40]],
];

export function distanceToRoad(x, z) {
  let best = Infinity;
  for (const chain of ROAD_CHAINS) {
    for (let i = 0; i < chain.length - 1; i++) {
      const [ax, az] = chain[i], [bx, bz] = chain[i + 1];
      const vx = bx - ax, vz = bz - az;
      const t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
      const d = distance2D(x, z, ax + vx * t, az + vz * t);
      if (d < best) best = d;
    }
  }
  return best;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mixRgb = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const BIOME_RGB = Object.fromEntries(Object.entries(BIOMES).map(([k, v]) => [k, hexToRgb(v.ground)]));
const DRY_RGB = hexToRgb(PALETTE.meadowDry);
const ROCK_RGB = hexToRgb(PALETTE.rock);
const DIRT_RGB = hexToRgb('#c9a061');
const LAVA_ROCK_RGB = hexToRgb('#3d2c2e');

export function groundColourAt(x, z, h) {
  const biome = biomeAt(x, z, h);
  let rgb = BIOME_RGB[biome].slice();
  // Patchwork: two noise scales break every biome into hand-painted fields.
  const patch = fractalNoise(x * 0.011, z * 0.011, 3, 41);
  const grain = hashCoordinates(Math.round(x / 13), Math.round(z / 13), 5);
  if (biome === 'meadow') rgb = mixRgb(rgb, DRY_RGB, smoothstep(0.42, 0.78, patch) * 0.48);
  if (biome === 'pine') rgb = mixRgb(rgb, BIOME_RGB.meadow, smoothstep(0.55, 0.85, patch) * 0.5);
  if (biome === 'autumn') rgb = mixRgb(rgb, hexToRgb('#e8a83d'), patch * 0.55);
  if (biome === 'desert') rgb = mixRgb(rgb, hexToRgb('#f2d894'), patch * 0.6);
  if (biome === 'marsh') rgb = mixRgb(rgb, hexToRgb('#3f6a58'), patch * 0.55);
  if (biome === 'ash') rgb = mixRgb(rgb, LAVA_ROCK_RGB, patch * 0.7);
  if (biome === 'crystal') rgb = mixRgb(rgb, BIOME_RGB.meadow, smoothstep(0.35, 0.7, patch) * 0.65);
  if (biome === 'snow') rgb = mixRgb(rgb, hexToRgb('#cfe2f2'), patch * 0.45);
  // Exposed rock on steep faces, whatever the biome.
  const slope = slopeAt(x, z);
  if (h > 2.5) rgb = mixRgb(rgb, biome === 'ash' ? LAVA_ROCK_RGB : ROCK_RGB, smoothstep(0.55, 1.25, slope) * 0.85);
  // The worn dirt road, lighter at its crown.
  if (h > 1.6 && h < 60) {
    const roadDist = distanceToRoad(x, z);
    if (roadDist < 15) rgb = mixRgb(rgb, DIRT_RGB, smoothstep(15, 4, roadDist) * 0.9);
  }
  const shade = 0.955 + grain * 0.09;
  return [rgb[0] * shade, rgb[1] * shade, rgb[2] * shade];
}

// Prebuilt mesh: vertices, per-quad colour and centre, streamed by the renderer each frame.
export function buildTerrainMesh(step = WORLD.terrainStep) {
  const extent = WORLD.radius + 60;
  const count = Math.floor((extent * 2) / step) + 1;
  const heights = new Float32Array(count * count);
  const jitterX = new Float32Array(count * count);
  const jitterZ = new Float32Array(count * count);
  for (let iz = 0; iz < count; iz++) {
    for (let ix = 0; ix < count; ix++) {
      const edge = ix === 0 || iz === 0 || ix === count - 1 || iz === count - 1;
      const jx = edge ? 0 : (hashCoordinates(ix, iz, 71) - 0.5) * step * 0.52;
      const jz = edge ? 0 : (hashCoordinates(ix, iz, 73) - 0.5) * step * 0.52;
      jitterX[iz * count + ix] = jx;
      jitterZ[iz * count + ix] = jz;
      heights[iz * count + ix] = rawHeightAt(-extent + ix * step + jx, -extent + iz * step + jz);
    }
  }
  const quads = [];
  for (let iz = 0; iz < count - 1; iz++) {
    for (let ix = 0; ix < count - 1; ix++) {
      const x = -extent + ix * step, z = -extent + iz * step;
      const h00 = heights[iz * count + ix], h10 = heights[iz * count + ix + 1];
      const h01 = heights[(iz + 1) * count + ix], h11 = heights[(iz + 1) * count + ix + 1];
      const midH = (h00 + h10 + h01 + h11) / 4;
      if (midH < -2.4) continue; // deep sea floor never shows through the water
      const cx = x + step / 2, cz = z + step / 2;
      // Static sun shading from the quad normal: golden light rakes in from the west.
      const nx = (h00 + h01 - h10 - h11) / (2 * step);
      const nz = (h00 + h10 - h01 - h11) / (2 * step);
      const sunFace = clamp(0.72 + nx * 0.55 - nz * 0.18, 0.42, 1.22);
      const colour = groundColourAt(cx, cz, midH).map((c) => clamp(c * sunFace, 0, 255));
      const j = (gx, gz) => [jitterX[gz * count + gx], jitterZ[gz * count + gx]];
      const [j00x, j00z] = j(ix, iz), [j10x, j10z] = j(ix + 1, iz);
      const [j01x, j01z] = j(ix, iz + 1), [j11x, j11z] = j(ix + 1, iz + 1);
      quads.push({
        x, z, step, cx, cz, midH, colour,
        corners: [
          [x + j00x, h00, z + j00z], [x + step + j10x, h10, z + j10z],
          [x + step + j11x, h11, z + step + j11z], [x + j01x, h01, z + step + j01z],
        ],
      });
    }
  }
  return quads;
}

export function buildWaterCells() {
  const cells = [];
  const step = 27, extent = WORLD.radius + 220;
  for (let z = -extent; z < extent; z += step) {
    for (let x = -extent; x < extent; x += step) {
      const cx = x + step / 2, cz = z + step / 2;
      const depth = -heightAt(cx, cz);
      if (depth < -2.5) continue; // dry land
      cells.push({ x, z, step, cx, cz, depth: Math.max(0, depth) });
    }
  }
  return cells;
}

export function buildFoamPoints() {
  const points = [];
  for (let z = -WORLD.radius; z < WORLD.radius; z += 17) {
    for (let x = -WORLD.radius; x < WORLD.radius; x += 17) {
      const h = heightAt(x, z);
      if (h > -1.6 && h < 0.9) points.push({ x, z, phase: hashCoordinates(x, z, 9) * Math.PI * 2 });
    }
  }
  return points;
}

export function isWalkable(x, z) {
  return heightAt(x, z) > -1.2 && slopeAt(x, z) < 1.9;
}
