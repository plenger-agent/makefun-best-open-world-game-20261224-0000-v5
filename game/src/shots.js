// Staged screenshot scenes for the dossier: the golden-hour vista cover, the bright lava-lake
// boss duel, the emblem-sail voyage beneath the Arch, and the parchment chart. Each scene is
// the real game rendered from a chosen camera with honest state — nothing composited.
import { heightAt } from './terrain.js';

function placeHero(state, x, z, yaw, extra = {}) {
  state.hero.x = x;
  state.hero.z = z;
  state.hero.y = extra.y ?? Math.max(heightAt(x, z), 0.3);
  state.hero.yaw = yaw;
  state.hero.moving = !!extra.moving;
  state.hero.walkPhase = extra.walkPhase ?? 0.7;
  state.hero.swing = extra.swing ?? -1;
  state.hero.gliding = !!extra.gliding;
  state.hero.riding = extra.riding ?? null;
  state.hero.fishing = !!extra.fishing;
}

function moveNpc(state, id, x, z, yaw) {
  const npc = state.npcs.find((n) => n.id === id);
  if (npc) { npc.x = x; npc.z = z; npc.yaw = yaw; npc.walking = false; }
}

function discoverMany(state) {
  for (const id of [
    'overlook', 'lanternwick', 'emberhold', 'lighthouse', 'gullharbor', 'cindervault', 'veyra',
    'windmill-row', 'stone-arch', 'oasis', 'marshlight', 'crystal-cove', 'emberleaf', 'pinewatch',
    'shrine-tide', 'shrine-ember', 'market-cross', 'old-bridge',
  ]) state.discovered.add(id);
}

export function stageShot(state, shotName) {
  state.frozen = true;
  state.titleTtl = 0;
  state.time = 14.35;
  state.level = 7;
  state.xp = 180; state.xpNext = 420;
  state.gold = 386;
  state.inventory = { 'sunloaf': 2, 'tide-pearl': 9, 'golden-koi': 1, 'healing-potion': 2, 'singing-crystal': 3, 'meteor-shard': 1 };
  discoverMany(state);

  if (shotName === 'cover') {
    // Elevated golden-hour vista: hero large in the foreground, village and market below,
    // castle and lighthouse to the right, snow peak left, smoking volcano centre-back,
    // sea and isles beyond — the whole open world in one frame.
    state.hour = 17.55;
    state.weather = 'golden';
    state.questIndex = 7; // Audience at Emberhold
    placeHero(state, -284, 276, 1.82, { moving: true, walkPhase: 0.85 });
    state.cart.x = -258; state.cart.z = 296; state.cart.yaw = 2.5; state.cart.wheelSpin = 1.2;
    state.caravan.active = true; state.caravan.x = 22; state.caravan.z = 96; state.caravan.yaw = 2.6;
    moveNpc(state, 'pip', -264, 256, 2.5);
    moveNpc(state, 'fenn', -300, 262, 1.9);
    moveNpc(state, 'maren', -64, 144, 2.8);
    moveNpc(state, 'bram', -40, 156, -0.6);
    moveNpc(state, 'dario', 8, 126, 0.4);
    moveNpc(state, 'sera', 158, -30, 3.1);
    state.shotCamera = { eye: [-310, 50, 312], target: [110, 8, -200] };
    state.cameraYaw = 2.38;
    state.toasts = [{ text: 'Discovered: Castle Emberhold — banners over the golden road', ttl: 4 }];
  } else if (shotName === 'boss') {
    // Bright readable boss duel at the lava lake: hero mid-swing with the gold arc,
    // ember minions closing in, boss health bar overhead.
    state.hour = 17.2;
    state.weather = 'emberfall';
    state.questIndex = 13; // The Warden of Cindervault
    state.boss.x = 470; state.boss.z = -448; state.boss.yaw = -0.67;
    state.boss.health = 388; state.bossActive = true;
    placeHero(state, 440, -410, 0.72, { moving: true, walkPhase: 1.4, swing: 0.58 });
    let husk = 0;
    for (const enemy of state.enemies) {
      if (enemy.kind === 'ashHusk' && husk < 3) {
        const spots = [[424, -420], [452, -398], [486, -412]];
        enemy.x = spots[husk][0]; enemy.z = spots[husk][1];
        enemy.yaw = Math.atan2(state.hero.x - enemy.x, state.hero.z - enemy.z);
        enemy.health = enemy.maxHealth * (0.65 + husk * 0.14);
        husk++;
      }
    }
    state.shotCamera = { eye: [354, 152, -338], target: [452, 120, -438] };
    state.cameraYaw = 0.72;
    state.toasts = [{ text: 'Pyrrhos calls ash husks from the crater rim!', ttl: 4 }];
  } else if (shotName === 'voyage') {
    // Side-profile voyage: emblem sail bellied, hero at the tiller, the Sailor's Arch and
    // sunset isles ahead, sparkle on the water.
    state.hour = 18.05;
    state.weather = 'golden';
    state.questIndex = 5; // Beneath the Sailor's Arch
    state.boat.x = 668; state.boat.z = 92; state.boat.yaw = 2.55; state.boat.speed = 34;
    placeHero(state, 668 - Math.sin(2.55) * 5.4, 92 - Math.cos(2.55) * 5.4, 2.55, { riding: 'boat', y: 3.4 });
    state.cart.x = 330; state.cart.z = 288; state.cart.yaw = 0.8;
    moveNpc(state, 'ines', 322, 292, 1.4);
    moveNpc(state, 'tam', 348, 318, 2.2);
    state.shotCamera = { eye: [726, 23, 152], target: [664, 12, 78] };
    state.cameraYaw = 2.55;
    state.toasts = [{ text: 'Golden koi only bite at golden hour…', ttl: 4 }];
  } else if (shotName === 'chart') {
    // The parchment chart over the living village at dusk: big labels, icons, gold route.
    state.hour = 17.7;
    state.weather = 'golden';
    state.questIndex = 7;
    state.showChart = true;
    placeHero(state, -84, 168, 2.5, { moving: true, walkPhase: 0.5 });
    state.cart.x = -58; state.cart.z = 184; state.cart.yaw = 2.9;
    moveNpc(state, 'maren', -64, 144, 2.8);
    moveNpc(state, 'bram', -40, 156, -0.6);
    state.shotCamera = { eye: [-128, 44, 222], target: [30, 16, 40] };
    state.cameraYaw = 2.5;
  }
}
