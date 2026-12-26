// Everyone who moves: the cloaked Tidewarden hero with sword, shield and flowing scarf,
// villagers in faction colours, four enemy silhouettes, the bright lava-lit boss Pyrrhos,
// meadow wildlife, the sail-cart and the emblem-sailed boat.
import { PALETTE } from './config.js';
import { heightAt } from './terrain.js';
import { hexRgb, shadeRgb } from './render3d.js';
import { ENEMY_KINDS, BOSS, WILDLIFE } from './creatures.js';

const C = (hex) => hexRgb(hex);

function placer(x, y, z, yaw) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  return (lx, ly, lz) => [x + lx * cos + lz * sin, y + ly, z - lx * sin + lz * cos];
}

// The hero: teal cloak, coral scarf, cream tunic, bright sword and round shield.
// Pose carries walkPhase, swing (0..1 or -1), glide, ride and fish states.
export function addHero(scene, hero, time) {
  const { x, y, z, yaw } = hero;
  const at = placer(x, y, z, yaw);
  const walk = hero.moving ? Math.sin(hero.walkPhase) : 0;
  const bob = hero.moving ? Math.abs(Math.cos(hero.walkPhase)) * 0.32 : Math.sin(time * 2) * 0.06;
  const groundY = heightAt(x, z);
  if (y - groundY < 26) scene.blobShadow(x, Math.max(groundY, 0.1), z, 2.6, 0.38);
  const cloak = C(PALETTE.cloakTeal);
  const scarf = C(PALETTE.scarfCoral);
  const skin = C('#e8b088');
  const trousers = C('#5a4a6a');
  const boots = C('#6a4028');
  // Legs stride opposite each other; riding tucks them, gliding trails them.
  for (const side of [-1, 1]) {
    const stride = hero.riding ? 0.9 : hero.gliding ? -0.7 : walk * side * 1.15;
    const lift = hero.riding ? 1.5 : hero.gliding ? 0.4 : Math.max(0, walk * side) * 0.55;
    const hip = at(side * 0.52, 2.5 + bob, 0);
    const foot = at(side * 0.58, lift + 0.25, stride);
    scene.box((hip[0] + foot[0]) / 2, Math.min(hip[1], foot[1]), (hip[2] + foot[2]) / 2, 0.78, 2.3, 0.85, trousers, yaw);
    scene.box(foot[0], foot[1] - 0.25, foot[2] + Math.cos(yaw) * 0.3, 0.85, 0.55, 1.5, boots, yaw);
  }
  // Tunic torso with belt, gold clasp and satchel.
  const torsoY = 2.5 + bob;
  scene.box(x, y + torsoY, z, 2.15, 2.6, 1.35, C(PALETTE.tunicCream), yaw);
  scene.box(x, y + torsoY + 0.15, z, 2.3, 0.55, 1.5, C('#7a5230'), yaw);
  const clasp = at(0, torsoY + 2.1, 0.78);
  scene.sphere(clasp[0], clasp[1], clasp[2], 0.42, C('#ffd94d'));
  const satchel = at(-1.35, torsoY + 0.7, -0.2);
  scene.box(satchel[0], satchel[1] - 0.8, satchel[2], 1.1, 1.6, 0.8, C('#a87a4e'), yaw);
  // Cloak: two flowing panels behind the shoulders, gold-trimmed hem.
  const flow = 1 + (hero.moving ? 0.5 : 0) + (hero.gliding ? 1.6 : 0) + Math.sin(time * 3.1) * 0.22;
  for (const side of [-1, 1]) {
    const shoulder = at(side * 0.95, torsoY + 2.45, -0.62);
    const hemOuter = at(side * 1.55, torsoY - 1.5, -1.5 * flow);
    const hemInner = at(side * 0.12, torsoY - 1.9, -1.7 * flow);
    scene.tri(shoulder, hemOuter, hemInner, shadeRgb(cloak, side < 0 ? 0.88 : 1.02));
    const trimA = at(side * 1.55, torsoY - 1.5, -1.5 * flow);
    const trimB = at(side * 0.12, torsoY - 1.9, -1.7 * flow);
    scene.quad(trimA, trimB,
      [trimB[0], trimB[1] + 0.42, trimB[2]], [trimA[0], trimA[1] + 0.42, trimA[2]], C('#e8a83d'));
  }
  // Coral scarf streaming sideways in the wind.
  const neck = at(0, torsoY + 2.62, 0.1);
  scene.box(neck[0], neck[1] - 0.35, neck[2], 1.7, 0.7, 1.5, scarf, yaw);
  const scarfWave = Math.sin(time * 4.2) * 0.5;
  scene.quad(at(-0.7, torsoY + 2.6, -0.3), at(0.2, torsoY + 2.75, -0.5),
    at(-2.9, torsoY + 2.1 + scarfWave, -2.3 * flow), at(-3.6, torsoY + 1.5 + scarfWave, -1.7 * flow), scarf);
  // Head with hair, gold circlet and determined brows (readable at cover distance).
  const headY = torsoY + 3.55;
  scene.sphere(x, y + headY, z, 1.02, skin, 1.05);
  scene.sphere(x - Math.sin(yaw) * 0.28, y + headY + 0.42, z - Math.cos(yaw) * 0.28, 1.04, C('#4a2f22'), 0.82);
  const circlet = at(0, headY + 0.52, 0.55);
  scene.box(circlet[0], circlet[1] - 0.18, circlet[2], 1.75, 0.36, 0.5, C('#ffd94d'), yaw);
  const gem = at(0, headY + 0.52, 0.95);
  scene.sphere(gem[0], gem[1], gem[2], 0.3, C('#4db2ff'));
  for (const side of [-1, 1]) {
    const eye = at(side * 0.36, headY + 0.05, 0.94);
    scene.sphere(eye[0], eye[1], eye[2], 0.13, C('#26202a'));
  }
  // Arms: sword arm swings in a bright arc, shield arm guards, glider arms rise.
  const swinging = hero.swing >= 0;
  const swingAngle = swinging ? -1.9 + hero.swing * 3.4 : 0;
  for (const side of [-1, 1]) {
    let handLocal;
    if (hero.gliding) handLocal = [side * 2.5, torsoY + 3.6, 0.2];
    else if (hero.fishing) handLocal = [side * 0.9, torsoY + 1.5, 1.9];
    else if (side > 0 && swinging) handLocal = [Math.sin(swingAngle) * 2.6, torsoY + 1.9 + Math.cos(swingAngle) * 0.7, Math.cos(swingAngle) * 2.2];
    else if (side > 0) handLocal = [1.55, torsoY + 0.9 - walk * 0.5, 0.55 + walk * 0.4];
    else handLocal = [-1.55, torsoY + 1.1 + walk * 0.5, 0.75 - walk * 0.4];
    const shoulder = at(side * 1.25, torsoY + 2.3, 0);
    const hand = at(...handLocal);
    scene.box((shoulder[0] + hand[0]) / 2, Math.min(shoulder[1], hand[1]) - 0.2, (shoulder[2] + hand[2]) / 2,
      0.68, Math.max(0.8, Math.abs(shoulder[1] - hand[1]) + 0.7), 0.68, cloak, yaw);
    scene.sphere(hand[0], hand[1], hand[2], 0.42, skin);
    if (side > 0) {
      // Bright sword: gold guard, pale blade, coral grip wrap.
      const bladeDir = swinging
        ? [Math.sin(swingAngle + 0.9), 0.55, Math.cos(swingAngle + 0.9)]
        : [0.35, 0.9, 0.45];
      const tip = at(handLocal[0] + bladeDir[0] * 4.6, handLocal[1] + bladeDir[1] * 4.6, handLocal[2] + bladeDir[2] * 4.6);
      const guardA = at(handLocal[0] - 0.7, handLocal[1], handLocal[2]);
      const guardB = at(handLocal[0] + 0.7, handLocal[1], handLocal[2]);
      scene.quad(guardA, guardB, tip, tip, C('#eef4ff'), { glow: true, flat: true });
      scene.box(hand[0], hand[1] - 0.18, hand[2], 1.5, 0.36, 0.5, C('#e8a83d'), yaw);
      if (swinging) {
        // The swing arc: a translucent gold fan the eye can follow.
        const arcPts = [];
        for (let i = 0; i <= 6; i++) {
          const a = swingAngle - 1.1 + (i / 6) * 1.5;
          arcPts.push(at(Math.sin(a) * 6.4, torsoY + 2.1, Math.cos(a) * 6.4));
        }
        const centre = at(0, torsoY + 2.1, 0);
        for (let i = 0; i < arcPts.length - 1; i++) {
          scene.tri(centre, arcPts[i], arcPts[i + 1], C('#ffe9a8'), { alpha: 0.34, glow: true, flat: true });
        }
      }
    } else {
      // Round shield with teal face, gold rim and sun emblem.
      const shieldCentre = at(handLocal[0] - 0.55, handLocal[1] + 0.25, handLocal[2] + 0.35);
      scene.cylinder(shieldCentre[0], shieldCentre[1] - 1.65, shieldCentre[2], 1.7, 3.3, C('#e8a83d'), 10);
      scene.sphere(shieldCentre[0] - Math.cos(yaw) * 0.4, shieldCentre[1], shieldCentre[2] + Math.sin(yaw) * 0.4, 1.25, cloak, 1.25);
      scene.sphere(shieldCentre[0] - Math.cos(yaw) * 0.95, shieldCentre[1], shieldCentre[2] + Math.sin(yaw) * 0.95, 0.55, C('#ffd94d'));
    }
  }
  if (hero.fishing) {
    const grip = at(0.9, torsoY + 1.5, 1.9);
    const rodTip = at(0.4, torsoY + 5.6, 6.8);
    scene.quad(grip, rodTip, [rodTip[0], rodTip[1] - 0.18, rodTip[2]], [grip[0], grip[1] - 0.18, grip[2]], C('#7a5230'));
  }
  if (hero.gliding) {
    // The glider wing: coral-and-cream sail on bamboo spars above the hero.
    const wingY = torsoY + 5.4;
    for (const side of [-1, 1]) {
      const root = at(0, wingY, 0.6);
      const tip = at(side * 9.5, wingY - 0.7 + Math.sin(time * 2.6) * 0.3, -0.6);
      const trailing = at(side * 4.6, wingY - 0.4, -3.4);
      scene.tri(root, tip, trailing, side < 0 ? C('#ff7a59') : C('#f7ecd2'));
      const stripe = at(side * 5.4, wingY - 0.35, 0.15);
      scene.tri(root, stripe, trailing, side < 0 ? C('#f7ecd2') : C('#ff7a59'));
    }
    const sparL = at(-9.5, wingY - 0.7, -0.6), sparR = at(9.5, wingY - 0.7, -0.6);
    scene.box((sparL[0] + sparR[0]) / 2, wingY + y - 0.85, (sparL[2] + sparR[2]) / 2, 19, 0.32, 0.32, C('#a87a4e'), yaw);
  }
}

export function addVillager(scene, npc, x, z, yaw, time, walking) {
  const y = heightAt(x, z);
  const at = placer(x, y, z, yaw);
  const bob = walking ? Math.abs(Math.sin(time * 7 + x)) * 0.22 : Math.sin(time * 1.8 + x) * 0.05;
  scene.blobShadow(x, y, z, 2.2, 0.36);
  const robe = C(npc.hue);
  scene.cylinder(x, y + bob, z, 1.55, 3.6, shadeRgb(robe, 0.92), 8);
  scene.box(x, y + 3.4 + bob, z, 2.05, 2.3, 1.3, robe, yaw);
  scene.box(x, y + 3.55 + bob, z, 2.2, 0.45, 1.45, C('#7a5230'), yaw);
  for (const side of [-1, 1]) {
    const swing = walking ? Math.sin(time * 7 + x) * side * 0.5 : 0;
    const hand = at(side * 1.45, 3.6 + bob, 0.35 + swing);
    scene.box(hand[0], hand[1] - 0.9, hand[2], 0.6, 1.9, 0.6, robe, yaw);
    scene.sphere(hand[0], hand[1] - 1, hand[2], 0.36, C('#e8b088'));
  }
  scene.sphere(x, y + 6.6 + bob, z, 0.95, C('#e8b088'), 1.05);
  if (npc.hat === 'hood') {
    scene.cone(x, y + 6.9 + bob, z, 1.35, 2.1, shadeRgb(robe, 0.85), 8);
  } else if (npc.hat === 'tricorn') {
    scene.cylinder(x, y + 7.25 + bob, z, 1.65, 0.5, C('#3d2c2e'), 3);
    scene.box(x, y + 7.5 + bob, z, 1.5, 0.8, 1.5, C('#3d2c2e'), yaw);
  } else if (npc.hat === 'helm') {
    scene.sphere(x, y + 6.95 + bob, z, 1.05, C('#b8c4cc'), 0.85);
    scene.box(x, y + 7.9 + bob, z, 0.4, 1.1, 2, C('#b83a4a'), yaw);
  } else if (npc.hat === 'scarf') {
    scene.sphere(x, y + 7.05 + bob, z, 1.02, C('#e8a83d'), 0.8);
    const tail = at(-1.3, 6.2 + bob, -0.9);
    scene.quad(at(-0.6, 6.9 + bob, -0.4), at(0.4, 7 + bob, -0.5), tail, [tail[0] - 0.8, tail[1] - 1.1, tail[2]], C('#e8a83d'));
  } else {
    scene.cylinder(x, y + 7.3 + bob, z, 1.25, 0.55, shadeRgb(robe, 1.15), 8);
    const brim = at(0, 7.3 + bob, 1.15);
    scene.box(brim[0], brim[1] - 0.12, brim[2], 1.7, 0.24, 1.1, shadeRgb(robe, 1.15), yaw);
  }
  for (const side of [-1, 1]) {
    const eye = at(side * 0.33, 6.65 + bob, 0.88);
    scene.sphere(eye[0], eye[1], eye[2], 0.12, C('#26202a'));
  }
  if (npc.shop) {
    const basket = at(1.7, 2.6 + bob, 0.7);
    scene.cylinder(basket[0], basket[1] - 0.8, basket[2], 0.95, 1.5, C('#b8895a'), 7);
    scene.sphere(basket[0], basket[1] + 0.85, basket[2], 0.8, C('#e5484d'), 0.8);
  }
}

export function addEnemy(scene, enemy, time) {
  const kind = ENEMY_KINDS[enemy.kind];
  const { x, z, yaw } = enemy;
  const y = heightAt(x, z);
  const at = placer(x, y, z, yaw);
  const s = kind.scale;
  const flash = enemy.flash > 0;
  const body = flash ? C('#ffffff') : C(kind.body);
  const accent = C(kind.accent);
  scene.blobShadow(x, Math.max(y, 0.1), z, 3 * s, 0.4);
  const lunge = enemy.lunging ? Math.sin(enemy.lungePhase * Math.PI) * 0.9 : 0;
  if (enemy.kind === 'ashHusk') {
    scene.cylinder(x, y, z, 1.7 * s, 4.6 * s, body, 8);
    scene.sphere(x, y + 5.6 * s, z, 1.5 * s, shadeRgb(body, 1.12));
    for (const side of [-1, 1]) {
      const horn = at(side * 1.3 * s, 7 * s, 0);
      scene.cone(horn[0], horn[1] - 1, horn[2], 0.5 * s, 2.2 * s, C('#f2e3c2'), 5);
      const arm = at(side * 2.3 * s, 3.4 * s, lunge);
      scene.box(arm[0], arm[1] - 2 * s, arm[2], 0.85 * s, 4 * s, 0.85 * s, body, yaw);
      scene.sphere(arm[0], arm[1] - 2.2 * s, arm[2], 0.75 * s, accent);
      const eye = at(side * 0.55 * s, 5.8 * s, 1.32 * s);
      scene.sphere(eye[0], eye[1], eye[2], 0.3 * s, accent);
    }
    const core = at(0, 3.4 * s, 1.55 * s);
    scene.sphere(core[0], core[1], core[2], 0.85 * s, C('#ffc23d'));
    scene.glow(core[0], core[1], core[2], 6 * s, 'rgba(255,150,60,0.55)');
  } else if (enemy.kind === 'reefCrab') {
    scene.sphere(x, y + 1.7 * s, z, 3 * s, body, 0.58);
    scene.sphere(x, y + 2.5 * s, z, 2.2 * s, shadeRgb(body, 1.14), 0.5);
    for (const side of [-1, 1]) {
      const claw = at(side * 3.6 * s, 2.1 * s, 2.2 * s + lunge);
      scene.sphere(claw[0], claw[1], claw[2], 1.45 * s, shadeRgb(body, 1.08), 0.85);
      const pincer = at(side * 4.1 * s, 2.9 * s, 3.4 * s + lunge);
      scene.cone(pincer[0], pincer[1] - 0.6, pincer[2], 0.65 * s, 1.9 * s, accent, 5);
      for (let leg = 0; leg < 3; leg++) {
        const foot = at(side * (3.4 + leg * 0.5) * s, 0.3, (1.2 - leg * 1.5) * s);
        scene.box(foot[0], y, foot[2], 0.5 * s, 1.7 * s, 0.5 * s, shadeRgb(body, 0.85), yaw + side * 0.6);
      }
      const stalk = at(side * 0.9 * s, 4 * s, 1.9 * s);
      scene.sphere(stalk[0], stalk[1], stalk[2], 0.42 * s, C('#26202a'));
    }
  } else if (enemy.kind === 'thornWolf') {
    const gallop = Math.sin(time * 11 + x) * 0.4;
    scene.box(x, y + 2.1 * s + gallop * 0.3, z, 2 * s, 2.1 * s, 4.6 * s, body, yaw);
    const head = at(0, 3.9 * s + gallop * 0.3, 3.1 * s);
    scene.box(head[0], head[1] - 0.9 * s, head[2], 1.7 * s, 1.8 * s, 2.1 * s, shadeRgb(body, 1.1), yaw);
    const snout = at(0, 3.4 * s, 4.6 * s);
    scene.box(snout[0], snout[1] - 0.5 * s, snout[2], 1 * s, 1 * s, 1.6 * s, shadeRgb(body, 0.9), yaw);
    for (const side of [-1, 1]) {
      const ear = at(side * 0.65 * s, 5 * s, 2.7 * s);
      scene.cone(ear[0], ear[1] - 0.7, ear[2], 0.45 * s, 1.5 * s, shadeRgb(body, 0.9), 4);
      const eye = at(side * 0.55 * s, 4.1 * s, 4.05 * s);
      scene.sphere(eye[0], eye[1], eye[2], 0.24 * s, C('#ffd94d'));
      for (const front of [1, -1]) {
        const legSwing = Math.sin(time * 11 + x + (front > 0 ? 0 : Math.PI) + (side > 0 ? 0.4 : 0)) * 1.1;
        const foot = at(side * 0.8 * s, 0.2, front * 1.8 * s + legSwing);
        scene.box(foot[0], y, foot[2], 0.62 * s, 2.4 * s, 0.62 * s, shadeRgb(body, 0.92), yaw);
      }
    }
    const tail = at(0, 4.2 * s, -2.9 * s);
    scene.box(tail[0], tail[1] - 0.4, tail[2], 0.7 * s, 0.7 * s, 2.6 * s, shadeRgb(body, 1.05), yaw);
    for (let thorn = 0; thorn < 4; thorn++) {
      const spike = at(0, 4.5 * s, (1.4 - thorn * 1.1) * s);
      scene.cone(spike[0], spike[1] - 0.5, spike[2], 0.42 * s, 1.5 * s, accent, 4);
    }
  } else if (enemy.kind === 'frostWisp') {
    const hover = 3.6 * s + Math.sin(time * 2.6 + x) * 0.7;
    scene.sphere(x, y + hover, z, 2 * s, body, 1.1);
    scene.sphere(x, y + hover + 0.4, z, 1.25 * s, C('#ffffff'), 1.1);
    for (const side of [-1, 1]) {
      const eye = at(side * 0.6 * s, hover + 0.5, 1.7 * s);
      scene.sphere(eye[0], eye[1], eye[2], 0.34 * s, accent);
    }
    scene.cone(x, y + hover - 3.4 * s, z, 1.4 * s, -2.6 * s, accent, 7);
    scene.glow(x, y + hover, z, 11 * s, 'rgba(120,200,255,0.55)');
    for (let mote = 0; mote < 3; mote++) {
      const a = time * 2.2 + mote * 2.1;
      scene.sphere(x + Math.cos(a) * 3 * s, y + hover + Math.sin(a * 1.7) * 1.2, z + Math.sin(a) * 3 * s, 0.4 * s, C('#ffffff'));
    }
  } else {
    // Marsh gloom: a mossy blob under a mushroom cap, eyes like lanterns.
    const squash = 1 + Math.sin(time * 3.4 + x) * 0.07;
    scene.sphere(x, y + 2.4 * s, z, 3.1 * s, body, 0.92 * squash);
    scene.cone(x, y + 4.6 * s, z, 3.9 * s, 2.6 * s, C('#7a5aa8'), 9);
    for (const side of [-1, 1]) {
      const eye = at(side * 1.05 * s, 3.2 * s, 2.7 * s);
      scene.sphere(eye[0], eye[1], eye[2], 0.5 * s, accent);
      const arm = at(side * 3.3 * s, 2.2 * s, lunge);
      scene.sphere(arm[0], arm[1], arm[2], 1.05 * s, shadeRgb(body, 1.1), 0.9);
    }
    scene.glow(x, y + 3.4 * s, z, 8 * s, 'rgba(160,255,150,0.35)');
  }
  // Health pips float over wounded enemies.
  if (enemy.health < enemy.maxHealth) {
    const frac = Math.max(0, enemy.health / enemy.maxHealth);
    const barY = y + 9.5 * s;
    const left = at(-2.4 * s, 9.5 * s, 0), right = at(2.4 * s, 9.5 * s, 0);
    scene.quad([left[0], barY, left[2]], [right[0], barY, right[2]],
      [right[0], barY + 0.65, right[2]], [left[0], barY + 0.65, left[2]], C('#3a2c34'), { flat: true });
    const mid = at(-2.4 * s + 4.8 * s * frac, 9.5 * s, 0);
    scene.quad([left[0], barY + 0.08, left[2]], [mid[0], barY + 0.08, mid[2]],
      [mid[0], barY + 0.57, mid[2]], [left[0], barY + 0.57, left[2]], C('#e5484d'), { flat: true, glow: true });
  }
}

// Pyrrhos: a great warm-lit guardian — amber belly plates, glowing core and eyes, cream
// horns, ember wings and lava rim light so the silhouette reads bright against the crater.
export function addBoss(scene, boss, time) {
  const { x, z, yaw } = boss;
  const y = heightAt(x, z);
  const at = placer(x, y, z, yaw);
  const s = BOSS.scale;
  const flash = boss.flash > 0;
  const body = flash ? C('#ffffff') : C(BOSS.body);
  const belly = C(BOSS.belly);
  const breathe = Math.sin(time * 1.7) * 0.35;
  scene.blobShadow(x, y, z, 11, 0.45);
  // Haunches and clawed legs planted in the ash.
  for (const side of [-1, 1]) {
    const thigh = at(side * 3.4 * s, 3.4 * s, -0.6 * s);
    scene.sphere(thigh[0], thigh[1], thigh[2], 2.5 * s, shadeRgb(body, 0.94), 1.05);
    const foot = at(side * 3.8 * s, 0.7 * s, 1.6 * s);
    scene.box(foot[0], y, foot[2], 2.6 * s, 1.5 * s, 4 * s, shadeRgb(body, 0.88), yaw);
    for (let claw = -1; claw <= 1; claw++) {
      const toe = at(side * 3.8 * s + claw * 0.95 * s, 0.55 * s, 3.9 * s);
      scene.cone(toe[0], toe[1] - 0.4, toe[2], 0.42 * s, 1.7 * s, C(BOSS.horns), 5);
    }
    // Forearms braced like a sphinx, ember cracks glowing between scales.
    const arm = at(side * 4.4 * s, 2.6 * s, 3.4 * s);
    scene.box(arm[0], y, arm[2], 1.9 * s, 5.4 * s, 1.9 * s, body, yaw);
    const paw = at(side * 4.4 * s, 0.6 * s, 5.2 * s);
    scene.box(paw[0], y, paw[2], 2.5 * s, 1.3 * s, 3.2 * s, shadeRgb(body, 0.9), yaw);
  }
  // Barrel chest with stacked amber belly plates, brightest at the core.
  scene.sphere(x, y + (6.4 + breathe * 0.3) * s, z, 4.6 * s, body, 1.08);
  for (let plate = 0; plate < 4; plate++) {
    const py = (3.4 + plate * 1.85) * s;
    const pz = (3.1 - plate * 0.28) * s;
    const centre = at(0, py, pz);
    scene.sphere(centre[0], centre[1], centre[2], (2.7 - plate * 0.24) * s, shadeRgb(belly, 0.82 + plate * 0.12), 0.72);
  }
  const core = at(0, 7.6 * s, 4.15 * s);
  scene.sphere(core[0], core[1], core[2], 1.5 * s, C(BOSS.core));
  scene.glow(core[0], core[1], core[2], 13, 'rgba(255,180,70,0.65)');
  // Neck rising to a horned, bright-eyed head.
  const neck = at(0, 10.6 * s, 1.9 * s);
  scene.box(neck[0], neck[1] - 2.6 * s, neck[2], 3.1 * s, 5.6 * s, 3.1 * s, shadeRgb(body, 1.04), yaw);
  const headY = 14.3 * s + breathe;
  const head = at(0, headY, 3.1 * s);
  scene.box(head[0], head[1] - 1.7 * s, head[2], 3.7 * s, 3.5 * s, 4.3 * s, shadeRgb(body, 1.1), yaw);
  const snout = at(0, headY - 1 * s, 5.9 * s);
  scene.box(snout[0], snout[1] - 1.1 * s, snout[2], 2.7 * s, 2.2 * s, 2.6 * s, shadeRgb(body, 1.16), yaw);
  for (const side of [-1, 1]) {
    const nostril = at(side * 0.8 * s, headY - 0.5 * s, 7.15 * s);
    scene.sphere(nostril[0], nostril[1], nostril[2], 0.34 * s, C('#ff8a3d'));
    const eye = at(side * 1.45 * s, headY + 0.85 * s, 4.9 * s);
    scene.sphere(eye[0], eye[1], eye[2], 0.55 * s, C('#ffe27a'));
    scene.glow(eye[0], eye[1], eye[2], 7, 'rgba(255,210,110,0.8)');
    const brow = at(side * 1.5 * s, headY + 1.7 * s, 4.7 * s);
    scene.box(brow[0], brow[1] - 0.3 * s, brow[2], 1.7 * s, 0.6 * s, 1.2 * s, shadeRgb(body, 0.8), yaw + side * 0.3);
    // Sweeping cream horns and ember ear fins.
    const hornBase = at(side * 1.9 * s, headY + 1.9 * s, 1.6 * s);
    scene.cone(hornBase[0], hornBase[1] - 0.8, hornBase[2], 0.85 * s, 4.6 * s, C(BOSS.horns), 6, side * 1.4);
    const fin = at(side * 2.6 * s, headY + 0.4 * s, 2.2 * s);
    scene.tri(fin, at(side * 5.4 * s, headY + 2.2 * s, 0.6 * s), at(side * 4.6 * s, headY - 1.4 * s, 0.8 * s), C('#ff8a3d'));
    // Fangs.
    const fang = at(side * 1.05 * s, headY - 2.3 * s, 6.6 * s);
    scene.cone(fang[0], fang[1] - 1.3 * s, fang[2], 0.36 * s, -1.5 * s, C('#fff7e0'), 5);
  }
  // Ember wings half-spread, membranes glowing from within.
  const flap = Math.sin(time * 1.35) * 1.6;
  for (const side of [-1, 1]) {
    const shoulder = at(side * 3.4 * s, 10.8 * s, -1.6 * s);
    const tip = at(side * 13.5 * s, (15.5 + flap) * s, -5.5 * s);
    const trailing = at(side * 8.5 * s, 6.8 * s, -6.8 * s);
    const hip = at(side * 3.8 * s, 6.4 * s, -3.4 * s);
    scene.quad(shoulder, tip, trailing, hip, C('#a84a34'));
    scene.tri(shoulder, at(side * 9.5 * s, (13.4 + flap * 0.7) * s, -4.6 * s), trailing, C('#ff8a3d'));
    scene.box((shoulder[0] + tip[0]) / 2, (shoulder[1] + tip[1]) / 2 - 0.5, (shoulder[2] + tip[2]) / 2,
      1.1 * s, 1.1 * s, 1.1 * s, shadeRgb(body, 0.9), yaw + side * 0.8);
  }
  // Spined tail curling around the lava shore.
  for (let seg = 0; seg < 6; seg++) {
    const t = seg / 5;
    const tailPos = at(Math.sin(t * 2.4) * 5.5 * s, (2.6 - t * 1.6) * s, (-4.6 - t * 6.5) * s);
    scene.sphere(tailPos[0], tailPos[1], tailPos[2], (2.1 - t * 1.2) * s, shadeRgb(body, 0.96), 0.9);
    scene.cone(tailPos[0], tailPos[1] + (1.6 - t) * s, tailPos[2], 0.55 * s, 1.9 * s, C('#ff8a3d'), 5);
  }
  for (let spike = 0; spike < 5; spike++) {
    const back = at(0, (11.6 - spike * 1.5) * s, (-0.8 - spike * 1.15) * s);
    scene.cone(back[0], back[1] - 0.8, back[2], 0.7 * s, 2.6 * s, C('#ff8a3d'), 5);
  }
}

export function addAnimal(scene, animal, time) {
  const def = WILDLIFE[animal.kind];
  const { x, z, yaw } = animal;
  const y = heightAt(x, z);
  const at = placer(x, y, z, yaw);
  const body = C(def.body);
  const accent = C(def.accent);
  const graze = animal.grazing ? Math.sin(time * 0.9 + x) * 0.5 + 0.5 : 0;
  scene.blobShadow(x, Math.max(y, 0.1), z, 2.4, 0.34);
  if (animal.kind === 'sheep') {
    scene.sphere(x, y + 2.5, z, 2.5, body, 0.85);
    scene.sphere(x - Math.cos(yaw) * 0.8, y + 3.1, z + Math.sin(yaw) * 0.8, 1.9, shadeRgb(body, 1.04), 0.85);
    const head = at(0, 2.7 - graze * 1.5, 2.9 + graze * 0.7);
    scene.sphere(head[0], head[1], head[2], 0.95, C('#5a4a44'), 0.95);
    for (const side of [-1, 1]) for (const front of [1, -1]) {
      const leg = at(side * 0.95, 0, front * 1.35);
      scene.box(leg[0], y, leg[2], 0.55, 1.9, 0.55, C('#5a4a44'), yaw);
    }
    return;
  }
  if (animal.kind === 'crab') {
    scene.sphere(x, y + 0.95, z, 1.7, body, 0.55);
    for (const side of [-1, 1]) {
      const claw = at(side * 2, 1.1, 1.3);
      scene.sphere(claw[0], claw[1], claw[2], 0.85, shadeRgb(body, 1.1), 0.85);
      const eye = at(side * 0.5, 2.1, 1.1);
      scene.sphere(eye[0], eye[1], eye[2], 0.26, C('#26202a'));
    }
    return;
  }
  const scale = animal.kind === 'fox' ? 0.72 : animal.kind === 'goat' ? 0.85 : 1;
  const bodyY = 3.1 * scale;
  scene.box(x, y + bodyY - 1.1 * scale, z, 1.9 * scale, 2.2 * scale, 4.1 * scale, body, yaw);
  const neck = at(0, bodyY + 1.5 * scale - graze * 2.1, 2.5 * scale + graze * 0.8);
  scene.box(neck[0], neck[1] - 1.3 * scale, neck[2], 1.05 * scale, 2.7 * scale, 1.05 * scale, shadeRgb(body, 1.05), yaw);
  const head = at(0, bodyY + 3 * scale - graze * 2.9, 3.2 * scale + graze * 1.1);
  scene.box(head[0], head[1] - 0.65 * scale, head[2], 1.25 * scale, 1.3 * scale, 1.9 * scale, shadeRgb(body, 1.1), yaw);
  for (const side of [-1, 1]) {
    const ear = at(side * 0.62 * scale, bodyY + 3.8 * scale - graze * 2.9, 2.8 * scale + graze * 1.1);
    scene.cone(ear[0], ear[1] - 0.5, ear[2], 0.34 * scale, 1.1 * scale, accent, 4);
    const eye = at(side * 0.52 * scale, bodyY + 3.15 * scale - graze * 2.9, 3.95 * scale + graze * 1.1);
    scene.sphere(eye[0], eye[1], eye[2], 0.18 * scale, C('#26202a'));
    for (const front of [1, -1]) {
      const step = animal.moving ? Math.sin(time * 8 + x + front * 2 + side) * 0.7 : 0;
      const leg = at(side * 0.72 * scale, 0, front * 1.55 * scale + step);
      scene.box(leg[0], y, leg[2], 0.55 * scale, 2.5 * scale, 0.55 * scale, shadeRgb(body, 0.92), yaw);
    }
  }
  if (animal.kind === 'deer') {
    for (const side of [-1, 1]) {
      const antler = at(side * 0.75, bodyY + 4.6 - graze * 2.9, 2.7 + graze * 1.1);
      scene.cone(antler[0], antler[1] - 0.9, antler[2], 0.3, 2.3, C('#d8c8a8'), 4, side * 0.7);
      const tine = at(side * 1.25, bodyY + 5.2 - graze * 2.9, 2.7 + graze * 1.1);
      scene.cone(tine[0], tine[1] - 0.6, tine[2], 0.2, 1.3, C('#d8c8a8'), 4, side * 0.5);
    }
    const tail = at(0, bodyY + 0.9, -2.3);
    scene.sphere(tail[0], tail[1], tail[2], 0.55, accent);
  } else if (animal.kind === 'fox') {
    const tail = at(0, bodyY + 0.5, -2.9);
    scene.sphere(tail[0], tail[1], tail[2], 1.05, body, 0.9);
    scene.sphere(tail[0], tail[1] + 0.25, tail[2] - Math.cos(yaw) * 0.8, 0.7, accent, 0.9);
  } else if (animal.kind === 'goat') {
    for (const side of [-1, 1]) {
      const horn = at(side * 0.55, bodyY + 4 - graze * 2.9, 2.75 + graze * 1.1);
      scene.cone(horn[0], horn[1] - 0.7, horn[2], 0.28, 1.7, C('#8a7f78'), 4, side * 0.4);
    }
    const beard = at(0, bodyY + 1.9 - graze * 2.9, 3.9 + graze * 1.1);
    scene.cone(beard[0], beard[1] - 1.1, beard[2], 0.4, -1.3, accent, 5);
  }
}

export function addGull(scene, x, y, z, yaw, time, phase) {
  const flap = Math.sin(time * 7 + phase) * 1.5;
  const at = placer(x, y, z, yaw);
  scene.sphere(x, y, z, 0.85, C('#ffffff'), 0.75);
  const head = at(0, 0.35, 1.15);
  scene.sphere(head[0], head[1], head[2], 0.5, C('#ffffff'));
  const beak = at(0, 0.3, 1.95);
  scene.cone(beak[0], beak[1] - 0.25, beak[2], 0.24, 0.8, C('#ffb03d'), 4);
  for (const side of [-1, 1]) {
    const wingTip = at(side * 3.6, flap, -0.5);
    scene.tri(at(side * 0.5, 0.3, 0.7), wingTip, at(side * 0.6, 0.25, -1.1), shadeRgb(C('#e8eef4'), side < 0 ? 0.92 : 1));
  }
}

// The sail-cart: spoked wheels, cargo bed, lantern and a coral sail with a sun emblem.
export function addSailCart(scene, cart, time) {
  const { x, z, yaw } = cart;
  const y = Math.max(heightAt(x, z), 0.2);
  const at = placer(x, y, z, yaw);
  scene.blobShadow(x, y, z, 6.5, 0.36);
  scene.box(x, y + 2.5, z, 6.4, 1.1, 10.5, C('#a87a4e'), yaw);
  for (const side of [-1, 1]) {
    const rail = at(side * 3.1, 4.4, 0);
    scene.box(rail[0], rail[1] - 1.1, rail[2], 0.5, 2.2, 10.5, C('#8a5f3a'), yaw);
    for (const end of [-1, 1]) {
      const wheel = at(side * 3.7, 2.9, end * 3.4);
      scene.cylinder(wheel[0], wheel[1] - 2.9, wheel[2], 2.9, 0.55, C('#6a4028'), 10);
      scene.sphere(wheel[0] + Math.cos(yaw) * side * 0.45, wheel[1], wheel[2] - Math.sin(yaw) * side * 0.45, 0.75, C('#e8a83d'));
      for (let spoke = 0; spoke < 4; spoke++) {
        const a = cart.wheelSpin + spoke * Math.PI / 2;
        const rim = [wheel[0] + Math.cos(yaw) * side * 0.5 + Math.sin(yaw) * Math.cos(a) * 2.5,
          wheel[1] + Math.sin(a) * 2.5,
          wheel[2] - Math.sin(yaw) * side * 0.5 + Math.cos(yaw) * Math.cos(a) * 2.5];
        scene.quad([wheel[0], wheel[1], wheel[2]], rim,
          [rim[0], rim[1] + 0.35, rim[2]], [wheel[0], wheel[1] + 0.35, wheel[2]], C('#c9a061'));
      }
    }
  }
  // Cargo: crates, barrels, a rolled chart and sacks.
  const crate = at(-1.6, 3.6, -3.4);
  scene.box(crate[0], crate[1], crate[2], 3, 3, 3, C('#b8895a'), yaw + 0.25);
  const barrel = at(1.9, 3.6, -3.6);
  scene.cylinder(barrel[0], barrel[1], barrel[2], 1.45, 3.3, C('#8a5f3a'), 8, C('#a87a4e'));
  const sack = at(0.4, 4.1, -1.2);
  scene.sphere(sack[0], sack[1], sack[2], 1.6, C('#d8c8a8'), 0.85);
  // Mast and emblem sail, bellied by the wind.
  const mastBase = at(0, 3.4, 2.6);
  scene.box(mastBase[0], mastBase[1], mastBase[2], 0.55, 13.5, 0.55, C('#7a5230'), yaw);
  const billow = 1.6 + Math.sin(time * 2.3) * 0.35;
  const sailTop = at(0, 16.6, 2.6);
  const sailFoot = at(0, 5.2, 2.6);
  const sailClew = at(0, 6.4, -4.6 - billow * 0.4);
  const sailMid = at(billow, 10.8, -1.2);
  scene.tri(sailTop, sailMid, sailFoot, C('#f7ecd2'));
  scene.tri(sailTop, sailClew, sailMid, C('#ff7a59'));
  scene.tri(sailFoot, sailMid, sailClew, shadeRgb(C('#f7ecd2'), 0.94));
  const emblem = at(billow * 0.72 + 0.35, 10.6, -0.9);
  scene.sphere(emblem[0], emblem[1], emblem[2], 1.65, C('#ffd94d'), 1);
  const pennant = at(2.6 + Math.sin(time * 5) * 0.5, 17.3, 2.6);
  scene.tri(sailTop, pennant, at(0, 16, 2.6), C('#177e7a'));
  // Driver bench and a swaying lantern at the prow.
  const bench = at(0, 4.6, 4.4);
  scene.box(bench[0], bench[1], bench[2], 4.6, 0.8, 1.9, C('#8a5f3a'), yaw);
  const lantern = at(2.9, 6.4 + Math.sin(time * 3.2) * 0.25, 5.1);
  scene.box(lantern[0], lantern[1] - 0.8, lantern[2], 1.15, 1.6, 1.15, C('#ffd98a'), yaw, { glow: true, flat: true });
  scene.glow(lantern[0], lantern[1], lantern[2], 8, 'rgba(255,205,120,0.45)');
}

// The boat: curved hull, striped emblem sail, pennant, lantern and cargo — readable in profile.
export function addBoat(scene, boat, time) {
  const { x, z, yaw } = boat;
  const bob = Math.sin(time * 1.6 + x * 0.05) * 0.35;
  const y = 0.15 + bob;
  const at = placer(x, y, z, yaw);
  const hull = C('#8a4a34');
  const trim = C('#177e7a');
  // Hull from tapered sections: wide amidships, rising to bow and stern.
  const sections = [
    { z: -9.5, w: 1.6, rise: 3.4 }, { z: -6, w: 3.6, rise: 1.7 }, { z: -2, w: 4.3, rise: 1.1 },
    { z: 2, w: 4.3, rise: 1.1 }, { z: 6, w: 3.5, rise: 1.8 }, { z: 9.8, w: 1.2, rise: 4 },
  ];
  for (let i = 0; i < sections.length - 1; i++) {
    const a = sections[i], b = sections[i + 1];
    for (const side of [-1, 1]) {
      scene.quad(
        at(side * a.w, a.rise, a.z), at(side * b.w, b.rise, b.z),
        at(side * b.w * 0.55, -0.9, b.z), at(side * a.w * 0.55, -0.9, a.z),
        shadeRgb(hull, side < 0 ? 0.9 : 1.05),
      );
      scene.quad(
        at(side * a.w, a.rise + 0.85, a.z), at(side * b.w, b.rise + 0.85, b.z),
        at(side * b.w, b.rise, b.z), at(side * a.w, a.rise, a.z), trim,
      );
    }
    scene.quad(at(-a.w, a.rise + 0.4, a.z), at(a.w, a.rise + 0.4, a.z),
      at(b.w, b.rise + 0.4, b.z), at(-b.w, b.rise + 0.4, b.z), C('#c9a061'));
  }
  const bowTip = at(0, 5.6, 10.6);
  scene.cone(bowTip[0], bowTip[1] - 1.6, bowTip[2], 0.85, 2.6, C('#e8a83d'), 6);
  // Mast, yard and the great emblem sail bellied to leeward.
  const mast = at(0, 2.2, 1.2);
  scene.box(mast[0], mast[1], mast[2], 0.65, 19, 0.65, C('#7a5230'), yaw);
  const billow = 2.1 + Math.sin(time * 2 + z * 0.04) * 0.4;
  const head = at(0, 20.6, 1.2);
  const tack = at(0, 4.6, 1.2);
  const clew = at(0, 5.8, -8.6);
  const belly = at(billow, 12.4, -2.8);
  scene.tri(head, belly, tack, C('#f7ecd2'));
  scene.tri(head, clew, belly, C('#ff7a59'));
  scene.tri(tack, belly, clew, shadeRgb(C('#f7ecd2'), 0.93));
  // Sun-and-wave emblem painted on the sail's belly.
  const emblem = at(billow * 0.78 + 0.4, 12.6, -2.7);
  scene.sphere(emblem[0], emblem[1], emblem[2], 2.5, C('#ffd94d'));
  const wave = at(billow * 0.78 + 0.4, 9.4, -2.7);
  scene.box(wave[0], wave[1] - 0.55, wave[2], 4.6, 1.1, 0.5, C('#177e7a'), yaw);
  // Jib sail forward, pennant aloft, stern lantern and cargo.
  const jibTop = at(0, 18.6, 1.2);
  const jibFoot = at(0, 5.4, 9.4);
  const jibBelly = at(billow * 0.55, 10.5, 5.4);
  scene.tri(jibTop, jibBelly, jibFoot, shadeRgb(C('#f7ecd2'), 0.97));
  const pennant = at(3.4 + Math.sin(time * 5.2) * 0.6, 21.6, 1.2);
  scene.tri(head, pennant, at(0, 20, 1.2), C('#b83a4a'));
  const lantern = at(0, 6.8 + Math.sin(time * 2.8) * 0.3, -9.2);
  scene.box(lantern[0], lantern[1] - 0.9, lantern[2], 1.3, 1.8, 1.3, C('#ffd98a'), yaw, { glow: true, flat: true });
  scene.glow(lantern[0], lantern[1], lantern[2], 10, 'rgba(255,205,120,0.5)');
  const crate = at(-1.8, 3, -5.6);
  scene.box(crate[0], crate[1], crate[2], 2.7, 2.7, 2.7, C('#b8895a'), yaw + 0.3);
  const barrel = at(2, 3, -5.2);
  scene.cylinder(barrel[0], barrel[1], barrel[2], 1.35, 3.1, C('#8a5f3a'), 8, C('#a87a4e'));
  const tiller = at(0, 4.4, -6.8);
  scene.box(tiller[0], tiller[1], tiller[2], 0.5, 2.6, 0.5, C('#7a5230'), yaw);
  // Wake foam trailing astern when under way.
  if (boat.speed > 4) {
    for (let i = 0; i < 5; i++) {
      const wake = at((i % 2 ? 1 : -1) * (1.6 + i * 0.9), 0.32, -10 - i * 3.4);
      scene.disc(wake[0], 0.34, wake[2], 1.7 + i * 0.55, C('#ffffff'), { alpha: 0.4 - i * 0.06 }, 9);
    }
  }
}
