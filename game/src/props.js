// World dressing with silhouette and detail: timbered houses with lit windows, chimneys and
// banners, castle towers, the striped lighthouse, turning windmills, market stalls, lamps,
// fences, signposts, pines, palms, giant mushrooms, crystals and dense ground detail.
import { PALETTE } from './config.js';
import { makeSeededRandom, hashCoordinates, clamp, distance2D } from './random.js';
import { heightAt, biomeAt, distanceToRoad } from './terrain.js';
import { hexRgb, shadeRgb } from './render3d.js';

const C = (hex) => hexRgb(hex);
export const WALL_COLOURS = [PALETTE.wallCream, PALETTE.wallRose, PALETTE.wallMint, '#f2d8b8', '#e8dcc8'];
export const ROOF_COLOURS = [PALETTE.roofTerracotta, PALETTE.roofSlate, PALETTE.roofTeal, '#a84a3a', '#6a4a72'];
export const BANNER_COLOURS = ['#c65a3a', '#177e7a', '#e8a83d', '#8a5aa8', '#b83a4a', '#2a6ab8'];

function localPoint(cx, baseY, cz, yaw, lx, ly, lz) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  return [cx + lx * cos + lz * sin, baseY + ly, cz - lx * sin + lz * cos];
}

export function addHouse(scene, x, z, yaw, scale, variant, time, litWindows) {
  const y = heightAt(x, z);
  const w = 11 * scale, d = 9 * scale, h = 7.5 * scale;
  const wall = C(WALL_COLOURS[variant % WALL_COLOURS.length]);
  const roof = C(ROOF_COLOURS[(variant * 2 + 1) % ROOF_COLOURS.length]);
  scene.blobShadow(x, y, z, w * 0.72, 0.3);
  scene.box(x, y, z, w, h, d, wall, yaw);
  // Timber framing: corner posts and a belt beam read as storybook carpentry.
  const timber = C(PALETTE.timber);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = localPoint(x, y, z, yaw, sx * w / 2, 0, sz * d / 2);
    scene.box(p[0], y, p[2], 0.7 * scale, h, 0.7 * scale, timber, yaw);
  }
  const belt = localPoint(x, y, z, yaw, 0, h * 0.55, d / 2 + 0.12);
  scene.box(belt[0], belt[1], belt[2], w + 0.3, 0.55 * scale, 0.3, timber, yaw);
  scene.roof(x, y + h, z, w + 2.2 * scale, 4.6 * scale, d + 2.4 * scale, roof, yaw);
  // Door, step and a hanging sign.
  const door = localPoint(x, y, z, yaw, -w * 0.22, 0, d / 2 + 0.14);
  scene.box(door[0], y, door[2], 2.1 * scale, 4.2 * scale, 0.3, C('#6a4028'), yaw);
  const step = localPoint(x, y, z, yaw, -w * 0.22, 0, d / 2 + 1.1 * scale);
  scene.box(step[0], y, step[2], 3 * scale, 0.5, 2 * scale, C('#b8a888'), yaw);
  // Windows: warm lamplight squares with cross frames, brighter after dusk.
  const windowGlow = litWindows ? C('#ffd98a') : C('#9fc8d8');
  for (const wx of [w * 0.26, -w * 0.38]) {
    for (const wy of [h * 0.62]) {
      const p = localPoint(x, y, z, yaw, wx, wy, d / 2 + 0.16);
      scene.box(p[0], p[1] - 1.1 * scale, p[2], 1.9 * scale, 2.2 * scale, 0.24, windowGlow, yaw, { glow: litWindows, flat: true });
      const frame = localPoint(x, y, z, yaw, wx, wy, d / 2 + 0.3);
      scene.box(frame[0], frame[1] - 1.1 * scale, frame[2], 0.28, 2.2 * scale, 0.18, timber, yaw);
    }
  }
  const sideWin = localPoint(x, y, z, yaw, w / 2 + 0.16, h * 0.6, 0);
  scene.box(sideWin[0], sideWin[1] - 1 * scale, sideWin[2], 0.24, 2 * scale, 1.8 * scale, windowGlow, yaw, { glow: litWindows, flat: true });
  // Chimney with a smoke emitter registered by the caller through the return value.
  const chimney = localPoint(x, y, z, yaw, w * 0.3, h + 2.6 * scale, 0);
  scene.box(chimney[0], chimney[1] - 2.4 * scale, chimney[2], 1.5 * scale, 4.4 * scale, 1.5 * scale, C('#9a6a58'), yaw);
  // Flower boxes and a banner in the village colours.
  const flowers = localPoint(x, y, z, yaw, w * 0.26, h * 0.62 - 1.7 * scale, d / 2 + 0.7);
  scene.box(flowers[0], flowers[1], flowers[2], 2.4 * scale, 0.7, 0.8, C('#c65a7a'), yaw);
  const bannerTop = localPoint(x, y, z, yaw, w * 0.44, h - 0.4, d / 2 + 0.5);
  const sway = Math.sin(time * 2.2 + x * 0.1) * 0.35;
  const bannerColour = C(BANNER_COLOURS[variant % BANNER_COLOURS.length]);
  scene.quad(
    bannerTop,
    localPoint(x, y, z, yaw, w * 0.44 - 1.7 * scale, h - 0.4, d / 2 + 0.5),
    localPoint(x, y, z, yaw, w * 0.44 - 1.7 * scale + sway, h - 3.6 * scale, d / 2 + 0.9),
    localPoint(x, y, z, yaw, w * 0.44 + sway, h - 3.6 * scale, d / 2 + 0.9),
    bannerColour,
  );
  return { smokeX: chimney[0], smokeY: chimney[1] + 2.2 * scale, smokeZ: chimney[2] };
}

export function addTower(scene, x, z, radius, height, wallHex, roofHex, litWindows) {
  const y = heightAt(x, z);
  scene.blobShadow(x, y, z, radius * 1.5, 0.32);
  scene.cylinder(x, y, z, radius, height, C(wallHex), 10);
  // Crenellated crown and a tall conical cap.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    scene.box(x + Math.cos(a) * radius * 0.92, y + height, z + Math.sin(a) * radius * 0.92, 1.4, 1.8, 1.4, C(wallHex), a);
  }
  scene.cone(x, y + height + 1.2, z, radius * 1.28, height * 0.52, C(roofHex), 10);
  for (let level = 0; level < 3; level++) {
    const wy = y + height * (0.32 + level * 0.24);
    const a = level * 2.1 + x * 0.01;
    scene.box(x + Math.cos(a) * (radius + 0.15), wy, z + Math.sin(a) * (radius + 0.15), 1.3, 2.1, 0.3,
      litWindows ? C('#ffd98a') : C('#9fc8d8'), -a, { glow: litWindows, flat: true });
  }
}

export function addCastle(scene, time, litWindows) {
  const cx = 170, cz = -70;
  const y = heightAt(cx, cz);
  // Curtain walls with a gate arch facing the golden road.
  const wall = C('#d8c8a8');
  scene.box(cx, y, cz + 34, 74, 15, 5, wall, 0);
  scene.box(cx - 37, y, cz, 5, 15, 68, wall, 0);
  scene.box(cx + 37, y, cz, 5, 15, 68, wall, 0);
  scene.box(cx, y, cz - 34, 74, 15, 5, wall, 0);
  for (let i = -3; i <= 3; i++) {
    scene.box(cx + i * 10, y + 15, cz + 34, 3.4, 2.6, 5.4, wall, 0);
    scene.box(cx + i * 10, y + 15, cz - 34, 3.4, 2.6, 5.4, wall, 0);
  }
  // Gatehouse: two drum towers and a bannered arch.
  addTower(scene, cx - 13, cz + 36, 6.5, 26, '#e2d2ae', PALETTE.roofSlate, litWindows);
  addTower(scene, cx + 13, cz + 36, 6.5, 26, '#e2d2ae', PALETTE.roofSlate, litWindows);
  scene.box(cx, y + 15, cz + 36, 20, 7, 6, wall, 0);
  const sway = Math.sin(time * 1.8) * 0.8;
  scene.quad([cx - 4, y + 21.5, cz + 39.4], [cx + 4, y + 21.5, cz + 39.4],
    [cx + 4 + sway, y + 12, cz + 40], [cx - 4 + sway, y + 12, cz + 40], C('#b83a4a'));
  scene.disc(cx, y + 16.6, cz + 39.6, 2.2, C('#ffd94d'), { glow: true, flat: true }, 10);
  // Keep with corner turrets and the great hall roof.
  scene.box(cx, y, cz - 8, 40, 30, 30, C('#e8d8b4'), 0);
  scene.roof(cx, y + 30, cz - 8, 44, 13, 34, C(PALETTE.roofTerracotta), 0);
  addTower(scene, cx - 24, cz - 22, 7.5, 42, '#e2d2ae', '#b83a4a', litWindows);
  addTower(scene, cx + 24, cz - 22, 7.5, 42, '#e2d2ae', '#b83a4a', litWindows);
  addTower(scene, cx, cz - 30, 9, 56, '#eadcb8', PALETTE.roofTeal, litWindows);
  // Pennants snapping over every spire.
  for (const [px, pz, ph] of [[cx - 24, cz - 22, 42], [cx + 24, cz - 22, 42], [cx, cz - 30, 56]]) {
    const py = heightAt(px, pz) + ph + ph * 0.52 + 1.2;
    scene.quad([px, py, pz], [px + 7 + sway, py - 1.2, pz], [px, py - 2.6, pz], [px, py - 2.6, pz], C('#ffd94d'));
  }
  // Lit keep windows in a friendly grid.
  for (let row = 0; row < 3; row++) {
    for (let col = -2; col <= 2; col++) {
      scene.box(cx + col * 7, y + 8 + row * 8, cz + 7.3, 2.2, 3.2, 0.3,
        litWindows ? C('#ffd98a') : C('#9fc8d8'), 0, { glow: litWindows, flat: true });
    }
  }
}

export function addLighthouse(scene, time, isNight) {
  const x = 565, z = -135;
  const y = heightAt(x, z);
  scene.blobShadow(x, y, z, 13, 0.32);
  // Red-and-cream bands stacked to a gallery and lamp room.
  const bands = ['#f4ead2', '#c65a3a', '#f4ead2', '#c65a3a', '#f4ead2'];
  bands.forEach((colour, i) => {
    scene.cylinder(x, y + i * 11, z, 7.5 - i * 0.75, 11, C(colour), 11);
  });
  scene.cylinder(x, y + 55, z, 6.4, 2, C('#4a5a72'), 11);
  scene.cylinder(x, y + 57, z, 3.6, 6.5, C('#ffe9a8'), 9);
  scene.cone(x, y + 63.5, z, 5.2, 6, C('#b83a4a'), 10);
  scene.glow(x, y + 60, z, 16, 'rgba(255,220,140,0.55)');
  // The rotating beam: two translucent wedges sweeping the sea.
  const beamAngle = time * 0.55;
  for (const flip of [0, Math.PI]) {
    const a = beamAngle + flip;
    const ex = x + Math.sin(a) * 330, ez = z + Math.cos(a) * 330;
    const spread = 26;
    const px = Math.cos(a) * spread, pz = -Math.sin(a) * spread;
    scene.tri([x, y + 60, z], [ex + px, 2, ez + pz], [ex - px, 2, ez - pz],
      C('#ffe9a8'), { alpha: isNight ? 0.2 : 0.1, glow: true, noFog: true, flat: true });
  }
  addHouse(scene, x - 18, z + 14, 0.7, 0.95, 3, time, isNight);
}

export function addWindmill(scene, x, z, yaw, time, variant) {
  const y = heightAt(x, z);
  scene.blobShadow(x, y, z, 11, 0.3);
  scene.cylinder(x, y, z, 6.5, 24, C(WALL_COLOURS[variant % WALL_COLOURS.length]), 9);
  scene.cone(x, y + 24, z, 8.4, 8, C(ROOF_COLOURS[variant % ROOF_COLOURS.length]), 9);
  const hub = localPoint(x, y, z, yaw, 0, 21, 7.2);
  const spin = time * 0.9 + variant * 1.7;
  for (let blade = 0; blade < 4; blade++) {
    const a = spin + blade * Math.PI / 2;
    const tipLocal = [Math.cos(a) * 15, 21 + Math.sin(a) * 15, 7.6];
    const sideLocal = [Math.cos(a + 0.32) * 13.4, 21 + Math.sin(a + 0.32) * 13.4, 7.6];
    scene.quad(hub, localPoint(x, y, z, yaw, ...tipLocal), localPoint(x, y, z, yaw, ...sideLocal), hub, C('#f4ead2'));
    const spar = localPoint(x, y, z, yaw, Math.cos(a) * 15.5, 21 + Math.sin(a) * 15.5, 7.4);
    scene.box((hub[0] + spar[0]) / 2, (hub[1] + spar[1]) / 2 - 0.4, (hub[2] + spar[2]) / 2, 0.8, 0.8, 0.8, C(PALETTE.timber), yaw);
  }
  scene.sphere(hub[0], hub[1], hub[2], 1.7, C('#b83a4a'));
  const door = localPoint(x, y, z, yaw, 0, 0, 6.6);
  scene.box(door[0], y, door[2], 2.6, 5, 0.4, C('#6a4028'), yaw);
}

export function addMarketStall(scene, x, z, yaw, variant, time) {
  const y = heightAt(x, z);
  const canopy = C(BANNER_COLOURS[variant % BANNER_COLOURS.length]);
  const cream = C('#f7ecd2');
  scene.blobShadow(x, y, z, 8, 0.3);
  scene.box(x, y, z, 10, 3.4, 5.5, C('#a87a4e'), yaw);
  for (const sx of [-4.6, 4.6]) for (const sz of [-2.4, 2.4]) {
    const p = localPoint(x, y, z, yaw, sx, 0, sz);
    scene.box(p[0], y, p[2], 0.55, 8.6, 0.55, C(PALETTE.timber), yaw);
  }
  // Striped awning: alternating canopy and cream bands with a scalloped valance.
  for (let band = 0; band < 6; band++) {
    const lx = -5.4 + band * 1.8;
    const a = localPoint(x, y, z, yaw, lx, 8.8, -3.6);
    const b = localPoint(x, y, z, yaw, lx + 1.8, 8.8, -3.6);
    const c = localPoint(x, y, z, yaw, lx + 1.8, 7.4, 3.9);
    const d = localPoint(x, y, z, yaw, lx, 7.4, 3.9);
    scene.quad(a, b, c, d, band % 2 ? cream : canopy);
    const v1 = localPoint(x, y, z, yaw, lx, 7.4, 3.9);
    const v2 = localPoint(x, y, z, yaw, lx + 1.8, 7.4, 3.9);
    const v3 = localPoint(x, y, z, yaw, lx + 0.9, 6.2 + Math.sin(time * 3 + band) * 0.12, 4.05);
    scene.tri(v1, v2, v3, band % 2 ? canopy : cream);
  }
  // Goods: fruit pyramids, bread stacks, potion bottles and cloth bolts.
  const goods = ['#e5484d', '#ffb03d', '#7ed957', '#8a5aa8', '#4db2ff'];
  for (let i = 0; i < 5; i++) {
    const p = localPoint(x, y, z, yaw, -3.8 + i * 1.9, 3.4, 1.2);
    scene.sphere(p[0], p[1] + 0.9, p[2], 1.05, C(goods[(variant + i) % goods.length]), 0.85);
    scene.sphere(p[0] + 0.7, p[1] + 0.7, p[2] + 0.6, 0.8, C(goods[(variant + i + 2) % goods.length]), 0.85);
  }
  const crate = localPoint(x, y, z, yaw, 6.4, 0, 2.6);
  scene.box(crate[0], y, crate[2], 2.6, 2.6, 2.6, C('#b8895a'), yaw + 0.4);
  const barrel = localPoint(x, y, z, yaw, -6.4, 0, 2.2);
  scene.cylinder(barrel[0], y, barrel[2], 1.5, 3.4, C('#8a5f3a'), 8, C('#a87a4e'));
}

export function addLampPost(scene, x, z, isNight, time) {
  const y = heightAt(x, z);
  scene.box(x, y, z, 0.55, 8.5, 0.55, C('#3d4450'), 0);
  scene.box(x, y + 8.5, z, 1.7, 2, 1.7, C('#2c333e'), 0.4);
  const flicker = 0.9 + Math.sin(time * 9 + x) * 0.1;
  scene.box(x, y + 8.75, z, 1.25, 1.5, 1.25, C('#ffd98a'), 0.4, { glow: true, flat: true });
  scene.cone(x, y + 10.5, z, 1.7, 1.3, C('#2c333e'), 4);
  if (isNight) scene.glow(x, y + 9.5, z, 13 * flicker, 'rgba(255,205,120,0.5)');
}

export function addSignpost(scene, x, z, yaw, variant) {
  const y = heightAt(x, z);
  scene.box(x, y, z, 0.6, 7.5, 0.6, C(PALETTE.timber), yaw);
  for (let i = 0; i < 3; i++) {
    const boardYaw = yaw + (i - 1) * 0.85;
    const bx = x + Math.sin(boardYaw) * 2.2;
    const bz = z + Math.cos(boardYaw) * 2.2;
    scene.box(bx, y + 6.4 - i * 1.5, bz, 4.6, 1.05, 0.3, C(i % 2 ? '#c9a061' : '#a87a4e'), boardYaw + Math.PI / 2);
  }
  scene.sphere(x, y + 7.9, z, 0.55, C(BANNER_COLOURS[variant % BANNER_COLOURS.length]));
}

export function addTree(scene, x, z, kind, scale, variant, time) {
  const y = heightAt(x, z);
  const sway = Math.sin(time * 1.4 + x * 0.07 + z * 0.05) * 0.35 * scale;
  scene.blobShadow(x, y, z, 4.6 * scale, 0.3);
  if (kind === 'pine') {
    scene.box(x, y, z, 1.1 * scale, 5 * scale, 1.1 * scale, C('#6a4a30'), variant);
    const greens = ['#2f6a3e', '#3e7d46', '#35704a'];
    scene.cone(x + sway * 0.3, y + 3.6 * scale, z, 5.2 * scale, 8 * scale, C(greens[variant % 3]), 8);
    scene.cone(x + sway * 0.6, y + 8 * scale, z, 3.9 * scale, 7 * scale, C(greens[(variant + 1) % 3]), 8);
    scene.cone(x + sway, y + 12.2 * scale, z, 2.6 * scale, 6 * scale, C(greens[(variant + 2) % 3]), 8);
  } else if (kind === 'palm') {
    for (let seg = 0; seg < 4; seg++) {
      scene.box(x + seg * seg * 0.32 * scale, y + seg * 3.1 * scale, z, 1.15 * scale, 3.4 * scale, 1.15 * scale, C('#9a7a52'), variant);
    }
    const topX = x + 4.6 * scale, topY = y + 13 * scale;
    for (let frond = 0; frond < 7; frond++) {
      const a = (frond / 7) * Math.PI * 2 + variant;
      const tipX = topX + Math.cos(a) * 7.5 * scale;
      const tipZ = z + Math.sin(a) * 7.5 * scale;
      scene.tri([topX, topY, z], [tipX, topY - 3.2 * scale, tipZ],
        [topX + Math.cos(a + 0.5) * 4 * scale, topY - 0.6 * scale, z + Math.sin(a + 0.5) * 4 * scale], C('#3f9a52'));
    }
    scene.sphere(topX, topY - 0.8 * scale, z, 1.1 * scale, C('#7a5a34'));
  } else if (kind === 'autumn') {
    scene.box(x, y, z, 1.4 * scale, 6.5 * scale, 1.4 * scale, C('#5d4030'), variant);
    const warm = ['#d97b3f', '#e8a83d', '#c65a3a', '#e07840'];
    scene.sphere(x + sway, y + 10.5 * scale, z, 5.6 * scale, C(warm[variant % 4]), 0.88);
    scene.sphere(x - 3.4 * scale + sway, y + 8 * scale, z + 1.6 * scale, 3.8 * scale, C(warm[(variant + 1) % 4]), 0.88);
    scene.sphere(x + 3.6 * scale + sway, y + 8.6 * scale, z - 1.4 * scale, 4.1 * scale, C(warm[(variant + 2) % 4]), 0.88);
  } else if (kind === 'mushroom') {
    scene.cylinder(x, y, z, 1.7 * scale, 6 * scale, C('#f0e2c8'), 8);
    scene.cone(x, y + 5.4 * scale, z, 5.4 * scale, 3.6 * scale, C(variant % 2 ? '#7a5aa8' : '#c65a7a'), 9);
    for (let spot = 0; spot < 4; spot++) {
      const a = spot * 1.7 + variant;
      scene.sphere(x + Math.cos(a) * 3 * scale, y + 7.4 * scale, z + Math.sin(a) * 3 * scale, 0.75 * scale, C('#c8ff7a'));
    }
    scene.glow(x, y + 6.4 * scale, z, 7 * scale, 'rgba(160,255,150,0.28)');
  } else {
    // Round meadow oak with a full, layered canopy.
    scene.box(x, y, z, 1.6 * scale, 6.8 * scale, 1.6 * scale, C('#6a4a30'), variant);
    const greens = ['#4d9440', '#5da84a', '#69b455', '#3e7d46'];
    scene.sphere(x + sway, y + 11 * scale, z, 5.1 * scale, C(greens[variant % 4]), 0.9);
    scene.sphere(x - 3.4 * scale + sway, y + 8.4 * scale, z + 2 * scale, 3.5 * scale, C(greens[(variant + 1) % 4]), 0.9);
    scene.sphere(x + 3.6 * scale + sway, y + 9 * scale, z - 1.8 * scale, 3.8 * scale, C(greens[(variant + 2) % 4]), 0.9);
    if (variant % 3 === 0) {
      for (let apple = 0; apple < 5; apple++) {
        const a = apple * 1.35 + variant;
        scene.sphere(x + Math.cos(a) * 5.4 * scale, y + (9 + (apple % 3)) * scale, z + Math.sin(a) * 5.4 * scale, 0.5 * scale, C('#e5484d'));
      }
    }
  }
}

export function addRock(scene, x, z, scale, variant) {
  const y = heightAt(x, z);
  const grey = C(['#8a7f78', '#7a6f68', '#97897c'][variant % 3]);
  scene.blobShadow(x, y, z, 3.4 * scale, 0.3);
  scene.sphere(x, y + 1.1 * scale, z, 3 * scale, grey, 0.62);
  scene.sphere(x + 2.2 * scale, y + 0.7 * scale, z + 1 * scale, 1.9 * scale, shadeRgb(grey, 0.88), 0.6);
  if (variant % 4 === 0) scene.sphere(x - 0.6 * scale, y + 2.6 * scale, z, 1.5 * scale, C('#69b455'), 0.5);
}

export function addCrystalCluster(scene, x, z, scale, variant, time) {
  const y = heightAt(x, z);
  const teal = C('#5fd8cc');
  for (let i = 0; i < 4; i++) {
    const a = i * 1.62 + variant;
    const ox = Math.cos(a) * 1.8 * scale, oz = Math.sin(a) * 1.8 * scale;
    const h = (5.5 - i * 0.9) * scale;
    scene.cone(x + ox, y, z + oz, 1.15 * scale, h, shadeRgb(teal, 0.85 + i * 0.1), 5);
  }
  const pulse = 0.32 + Math.sin(time * 2.4 + x) * 0.1;
  scene.glow(x, y + 3.4 * scale, z, 8 * scale, `rgba(110,240,225,${pulse})`);
}

export function addCampfire(scene, x, z, lit, time) {
  const y = heightAt(x, z);
  scene.disc(x, y + 0.22, z, 3.1, C('#4a3a30'), {}, 10);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    scene.sphere(x + Math.cos(a) * 3, y + 0.5, z + Math.sin(a) * 3, 0.85, C('#8a7f78'), 0.7);
  }
  for (let log = 0; log < 3; log++) {
    scene.box(x, y + 0.4, z, 4.4, 0.8, 0.9, C('#6a4028'), log * 1.05);
  }
  // Log benches and a kettle tripod complete the rest stop.
  scene.box(x - 5.4, y + 0.5, z, 1.6, 1.1, 6.5, C('#8a5f3a'), 0.2);
  scene.box(x + 5.4, y + 0.5, z, 1.6, 1.1, 6.5, C('#8a5f3a'), -0.15);
  if (lit) {
    const flicker = 1 + Math.sin(time * 11 + x) * 0.14;
    scene.cone(x, y + 0.7, z, 1.9, 4.4 * flicker, C('#ff7a26'), 7);
    scene.cone(x, y + 0.9, z, 1.15, 3.2 * flicker, C('#ffb03d'), 7);
    scene.cone(x, y + 1.1, z, 0.55, 2 * flicker, C('#ffe9a8'), 6);
    scene.glow(x, y + 2.6, z, 15, 'rgba(255,160,70,0.5)');
  }
}

export function addShrine(scene, x, z, yaw, glowColour, activeRune, time) {
  const y = heightAt(x, z);
  scene.blobShadow(x, y, z, 10, 0.3);
  scene.cylinder(x, y, z, 8.5, 1.2, C('#b8a888'), 10, C('#cbb98f'));
  scene.cylinder(x, y + 1.2, z, 6.4, 1.1, C('#c4b294'), 10);
  // Three rune stones around a floating crystal heart.
  for (let i = 0; i < 3; i++) {
    const a = yaw + (i / 3) * Math.PI * 2;
    const sx = x + Math.sin(a) * 6.8, sz = z + Math.cos(a) * 6.8;
    const sy = heightAt(sx, sz);
    scene.box(sx, sy, sz, 2.6, 8.6, 1.6, C('#7a8a92'), a);
    const lit = activeRune === i;
    const runeColour = lit ? C('#ffffff') : C(glowColour);
    const face = [sx - Math.sin(a) * 0.95, sy + 5.6, sz - Math.cos(a) * 0.95];
    scene.box(face[0], face[1] - 1.4, face[2], 1.5, 2.8, 0.3, runeColour, a, { glow: true, flat: true });
    if (lit) scene.glow(face[0], face[1], face[2], 10, 'rgba(255,255,255,0.65)');
  }
  const bob = Math.sin(time * 1.8 + x) * 0.7;
  scene.cone(x, y + 6.4 + bob, z, 1.7, 4.6, C(glowColour), 6);
  scene.cone(x, y + 6.4 + bob, z, 1.7, -3.4, shadeRgb(C(glowColour), 0.8), 6);
  scene.glow(x, y + 7.6 + bob, z, 14, 'rgba(160,230,255,0.4)');
}

export function addStoneArch(scene, time) {
  // The Sailor's Arch: two sea stacks and a lintel spanning the sunset channel.
  const x = 700, z = 45;
  const rock = C('#9a7a68');
  for (const side of [-1, 1]) {
    const px = x + side * 26;
    for (let seg = 0; seg < 5; seg++) {
      const w = 15 - seg * 1.5;
      scene.box(px + Math.sin(seg * 2.2) * 1.6, seg * 11 - 4, z + Math.cos(seg * 1.8) * 1.6, w, 12, 13 - seg, shadeRgb(rock, 0.92 + seg * 0.05), seg * 0.16);
    }
    scene.sphere(px, 52, z, 7.5, C('#69b455'), 0.45);
  }
  for (let seg = 0; seg < 7; seg++) {
    const t = seg / 6;
    const ax = x - 26 + t * 52;
    const ay = 50 + Math.sin(t * Math.PI) * 9;
    scene.box(ax, ay, z, 10.5, 8.5, 12, shadeRgb(rock, 1.02), (t - 0.5) * 0.5);
  }
  scene.sphere(x, 66, z, 6, C('#69b455'), 0.42);
  addTree(scene, x - 6, z + 2, 'palm', 0.8, 2, time);
}

export function addBridge(scene) {
  const x = 128, z = 38, yaw = -0.62;
  const y = heightAt(x, z);
  const stone = C('#c4b294');
  for (let seg = 0; seg < 7; seg++) {
    const t = (seg - 3) * 7;
    const p = localPoint(x, y, z, yaw, t, Math.cos((seg - 3) / 3.4) * 2.4, 0);
    scene.box(p[0], p[1] + 1.2, p[2], 7.4, 1.6, 11, stone, yaw);
    for (const side of [-5.2, 5.2]) {
      const rail = localPoint(x, y, z, yaw, t, Math.cos((seg - 3) / 3.4) * 2.4 + 3.4, side);
      scene.box(rail[0], rail[1], rail[2], 7.4, 1.1, 0.9, C('#a8946e'), yaw);
      const post = localPoint(x, y, z, yaw, t, Math.cos((seg - 3) / 3.4) * 2.4 + 1.6, side);
      scene.box(post[0], post[1], post[2], 0.9, 2.6, 0.9, C('#a8946e'), yaw);
    }
  }
  addLampPost(scene, x - 16, z + 12, true, 0);
  addLampPost(scene, x + 16, z - 12, true, 2);
}

export function addFenceRun(scene, x, z, yaw, length) {
  const y = heightAt(x, z);
  const posts = Math.max(2, Math.round(length / 5));
  for (let i = 0; i < posts; i++) {
    const p = localPoint(x, y, z, yaw, -length / 2 + (i / (posts - 1)) * length, 0, 0);
    scene.box(p[0], heightAt(p[0], p[2]), p[2], 0.55, 3.1, 0.55, C('#8a6a48'), yaw);
  }
  for (const railY of [1.5, 2.6]) {
    scene.box(x, y + railY, z, length, 0.42, 0.3, C('#a87f52'), yaw);
  }
}

export function addBannerPole(scene, x, z, variant, time) {
  const y = heightAt(x, z);
  scene.box(x, y, z, 0.6, 15, 0.6, C(PALETTE.timber), 0);
  scene.box(x, y + 14.2, z, 6.4, 0.5, 0.5, C(PALETTE.timber), variant * 0.7);
  const sway = Math.sin(time * 2.4 + x * 0.13) * 0.7;
  const colour = C(BANNER_COLOURS[variant % BANNER_COLOURS.length]);
  const a = [x - 2.9, y + 14, z], b = [x + 2.9, y + 14, z];
  scene.quad(a, b, [x + 2.9 + sway, y + 8.6, z + 0.5], [x - 2.9 + sway, y + 8.6, z + 0.5], colour);
  scene.disc(x + sway * 0.5, y + 11.4, z + 0.65, 1.35, C('#ffd94d'), { flat: true }, 9);
  scene.sphere(x, y + 15.4, z, 0.7, C('#ffd94d'));
}

// ---- Placement: hand-built settlements plus seeded scatter across every biome. ----
export function buildWorldProps() {
  const random = makeSeededRandom(987654);
  const props = [];
  const colliders = [];
  const campfires = [];
  const add = (kind, x, z, yaw = 0, scale = 1, variant = 0) => {
    props.push({ kind, x, z, yaw, scale, variant });
    if (['house', 'tower', 'windmill', 'stall', 'shrine'].includes(kind)) {
      colliders.push({ x, z, radius: kind === 'house' ? 8.5 * scale : 7.5 * scale });
    }
  };

  // Lanternwick: two rings of houses around the festival square and market cross.
  const villageHouses = [
    [-105, 118, 0.5], [-92, 178, -0.4], [-40, 108, 2.8], [-28, 185, 3.4], [-122, 148, 1.2],
    [-52, 205, 3.0], [-15, 140, -1.4], [-88, 205, 2.6], [-135, 185, 0.9], [18, 165, -2.2],
    [-118, 92, 0.2], [-8, 88, 2.9], [32, 120, -1.8], [-160, 140, 1.5], [-45, 78, 3.1],
  ];
  villageHouses.forEach(([x, z, yaw], i) => add('house', x, z, yaw, 0.95 + (i % 3) * 0.16, i));
  [[-70, 150], [5, 118], [-38, 132], [-95, 160], [22, 96]].forEach(([x, z], i) => add('stall', x + 14, z + 10, i * 0.8, 1, i));
  add('stall', -12, 128, 0.4, 1, 5); add('stall', 18, 104, -0.7, 1, 6); add('stall', -56, 166, 1.9, 1, 7);
  // Gullharbor quayside cottages and warehouses.
  [[300, 272, 0.3], [368, 278, -0.5], [296, 330, 1.2], [372, 332, 2.6], [332, 262, 3.1], [402, 305, -1.2]]
    .forEach(([x, z, yaw], i) => add('house', x, z, yaw, 1 + (i % 2) * 0.2, i + 4));
  add('stall', 318, 300, 0.9, 1, 2); add('stall', 352, 318, -0.4, 1, 4);
  // Marshlight stilt houses, oasis tents, crystal cove cabins, pinewatch lodges.
  [[-492, 58, 0.6], [-448, 66, -0.8], [-478, 108, 2.4], [-438, 102, 1.8]].forEach(([x, z, yaw], i) => add('house', x, z, yaw, 0.85, i + 7));
  [[6, 522, 0.4], [56, 528, -0.6], [14, 568, 2.2], [58, 566, 1.4]].forEach(([x, z, yaw], i) => add('house', x, z, yaw, 0.9, i + 2));
  [[520, 272, 0.5], [572, 282, -0.9], [528, 330, 2.8]].forEach(([x, z, yaw], i) => add('house', x, z, yaw, 0.95, i + 9));
  [[98, -312, 0.3], [146, -318, -0.5], [104, -358, 2.7]].forEach(([x, z, yaw], i) => add('house', x, z, yaw, 1, i + 5));
  [[-385, -248, 0.4], [-352, -202, -1.1]].forEach(([x, z, yaw], i) => add('house', x, z, yaw, 0.95, i + 11));
  // Windmill Row, shrines, campfires along the road, signposts at every fork.
  add('windmill', -190, 40, 0.5, 1, 0); add('windmill', -228, 66, 0.9, 0.9, 1); add('windmill', -152, 14, 0.2, 1.05, 2);
  add('shrine', -455, 205, 0.4, 1, 0); add('shrine', 415, -330, 1.1, 1, 1); add('shrine', -88, -462, 2.2, 1, 2);
  const fireSpots = [[-215, 232], [-70, 138], [80, 74], [245, 274], [-335, 98], [122, -322], [405, -100], [24, 520], [532, 288], [438, -412]];
  fireSpots.forEach(([x, z], i) => { campfires.push({ x, z, lit: i % 3 !== 2, id: i }); props.push({ kind: 'campfire', x, z, yaw: 0, scale: 1, variant: i }); });
  [[-130, 188], [5, 112], [150, -6], [330, 294], [-455, 92], [500, -118], [24, 526]].forEach(([x, z], i) => add('sign', x, z, i * 0.9, 1, i));
  // Lamps and banners line the village square, harbor and castle road.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    add('lamp', -70 + Math.cos(a) * 26, 150 + Math.sin(a) * 26, 0, 1, i);
    if (i % 2 === 0) add('banner', -70 + Math.cos(a) * 34, 150 + Math.sin(a) * 34, a, 1, i);
  }
  [[310, 292], [356, 296], [330, 326], [128, 30], [150, -16], [-318, 284], [-292, 318]].forEach(([x, z], i) => add('lamp', x, z, 0, 1, i + 3));
  [[-324, 294], [-332, 312], [162, -24], [178, -24]].forEach(([x, z], i) => add('banner', x, z, i, 1, i + 2));
  add('fence', -215, 218, 0.5, 1, 0); add('fence', -180, 255, -0.3, 1, 1); add('fence', -120, 215, 1.1, 1, 2);
  add('fence', 60, 190, 0.2, 1, 3); add('fence', -260, 150, 1.4, 1, 4);

  // Seeded scatter: trees by biome, rocks, crystals, mushrooms, grass and flowers.
  const scatter = (count, accept, place) => {
    let guard = count * 40, placed = 0;
    while (placed < count && guard-- > 0) {
      const x = (random() * 2 - 1) * 940;
      const z = (random() * 2 - 1) * 940;
      const h = heightAt(x, z);
      if (h < 1.4 || h > 118) continue;
      if (distanceToRoad(x, z) < 13) continue;
      if (distance2D(x, z, -70, 150) < 62 || distance2D(x, z, 170, -70) < 58) continue;
      if (distance2D(x, z, 335, 305) < 52 || distance2D(x, z, -305, 305) < 34) continue;
      const biome = biomeAt(x, z, h);
      if (!accept(biome, h)) continue;
      place(x, z, biome);
      placed++;
    }
  };
  scatter(300, (b) => b === 'pine', (x, z) => add('tree-pine', x, z, random() * 6, 0.85 + random() * 0.7, (random() * 9) | 0));
  scatter(210, (b) => b === 'meadow', (x, z) => add('tree-oak', x, z, random() * 6, 0.8 + random() * 0.65, (random() * 9) | 0));
  scatter(150, (b) => b === 'autumn', (x, z) => add('tree-autumn', x, z, random() * 6, 0.85 + random() * 0.6, (random() * 9) | 0));
  scatter(70, (b, h) => (b === 'desert' || b === 'beach') && h < 16, (x, z) => add('tree-palm', x, z, random() * 6, 0.8 + random() * 0.5, (random() * 9) | 0));
  scatter(80, (b) => b === 'marsh', (x, z) => add('tree-mushroom', x, z, random() * 6, 0.8 + random() * 0.9, (random() * 9) | 0));
  scatter(60, (b) => b === 'snow', (x, z) => add('tree-pine', x, z, random() * 6, 0.7 + random() * 0.5, (random() * 9) | 0));
  scatter(240, () => true, (x, z) => add('rock', x, z, random() * 6, 0.6 + random() * 1.5, (random() * 9) | 0));
  scatter(70, (b) => b === 'crystal' || b === 'snow', (x, z) => add('crystal', x, z, random() * 6, 0.7 + random() * 0.9, (random() * 9) | 0));
  scatter(46, (b) => b === 'ash', (x, z) => add('rock', x, z, random() * 6, 1 + random() * 1.6, (random() * 9) | 0));
  // Near-detail that only draws up close: grass tufts and flower patches.
  const detail = [];
  const detailScatter = (count, kind, biomes) => {
    let guard = count * 30, placed = 0;
    while (placed < count && guard-- > 0) {
      const x = (random() * 2 - 1) * 900;
      const z = (random() * 2 - 1) * 900;
      const h = heightAt(x, z);
      if (h < 1.6 || h > 80) continue;
      if (!biomes.includes(biomeAt(x, z, h))) continue;
      detail.push({ kind, x, z, variant: (random() * 9) | 0, scale: 0.8 + random() * 0.7 });
      placed++;
    }
  };
  detailScatter(850, 'grass', ['meadow', 'pine', 'autumn', 'marsh']);
  detailScatter(420, 'flower', ['meadow', 'autumn']);
  detailScatter(200, 'reed', ['marsh', 'beach']);
  return { props, colliders, campfires, detail };
}

export function drawDetail(scene, detail, camera, time) {
  const grassColours = [C('#57a848'), C('#69b455'), C('#7cc45e'), C('#4d9440')];
  const flowerColours = [C('#ff7ab0'), C('#ffd94d'), C('#ffffff'), C('#c65ae8'), C('#ff7a59')];
  for (const item of detail) {
    const dx = item.x - camera.eye[0], dz = item.z - camera.eye[2];
    if (dx * dx + dz * dz > 300 * 300) continue;
    const y = heightAt(item.x, item.z);
    const sway = Math.sin(time * 2.6 + item.x * 0.2) * 0.22;
    if (item.kind === 'grass') {
      const colour = grassColours[item.variant % 4];
      for (let blade = 0; blade < 3; blade++) {
        const a = blade * 2.1 + item.variant;
        scene.tri(
          [item.x - 0.7, y, item.z], [item.x + 0.7, y, item.z],
          [item.x + Math.cos(a) * 1.1 + sway, y + 2.3 * item.scale, item.z + Math.sin(a) * 1.1], colour,
        );
      }
    } else if (item.kind === 'flower') {
      scene.box(item.x, y, item.z, 0.22, 1.7 * item.scale, 0.22, C('#3e7d46'), 0);
      scene.sphere(item.x + sway * 0.4, y + 1.95 * item.scale, item.z, 0.62 * item.scale, flowerColours[item.variant % 5], 0.75);
    } else {
      scene.tri([item.x - 0.5, y, item.z], [item.x + 0.5, y, item.z],
        [item.x + sway, y + 3.6 * item.scale, item.z], C('#5d8a6a'));
      scene.sphere(item.x + sway, y + 3.8 * item.scale, item.z, 0.4, C('#8a5f3a'), 1.5);
    }
  }
}

export function drawProps(scene, world, camera, time, litWindows, activeRunes) {
  const smokeEmitters = [];
  for (const prop of world.props) {
    const dx = prop.x - camera.eye[0], dz = prop.z - camera.eye[2];
    const reach = prop.kind.startsWith('tree') ? 560 : 700;
    if (dx * dx + dz * dz > reach * reach) continue;
    switch (prop.kind) {
      case 'house': {
        const emitter = addHouse(scene, prop.x, prop.z, prop.yaw, prop.scale, prop.variant, time, litWindows);
        if (dx * dx + dz * dz < 320 * 320) smokeEmitters.push(emitter);
        break;
      }
      case 'stall': addMarketStall(scene, prop.x, prop.z, prop.yaw, prop.variant, time); break;
      case 'windmill': addWindmill(scene, prop.x, prop.z, prop.yaw, time, prop.variant); break;
      case 'lamp': addLampPost(scene, prop.x, prop.z, litWindows, time); break;
      case 'sign': addSignpost(scene, prop.x, prop.z, prop.yaw, prop.variant); break;
      case 'banner': addBannerPole(scene, prop.x, prop.z, prop.variant, time); break;
      case 'fence': addFenceRun(scene, prop.x, prop.z, prop.yaw, 34); break;
      case 'campfire': {
        const fire = world.campfires[prop.variant];
        addCampfire(scene, prop.x, prop.z, fire ? fire.lit : true, time);
        break;
      }
      case 'shrine': {
        const colours = ['#4db2ff', '#ff8a3d', '#a8e8ff'];
        addShrine(scene, prop.x, prop.z, prop.yaw, colours[prop.variant % 3], activeRunes[prop.variant] ?? -1, time);
        break;
      }
      case 'rock': addRock(scene, prop.x, prop.z, prop.scale, prop.variant); break;
      case 'crystal': addCrystalCluster(scene, prop.x, prop.z, prop.scale, prop.variant, time); break;
      default:
        if (prop.kind.startsWith('tree-')) {
          addTree(scene, prop.x, prop.z, prop.kind.slice(5), prop.scale, prop.variant, time);
        }
    }
  }
  return smokeEmitters;
}
