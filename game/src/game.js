// Tidewarden's living world: hero movement on foot, sail-cart, boat and glider; sword combat
// and the boss; the fourteen-quest chain; NPC dialogue, trading and reputation; fishing,
// cooking and crafting; shrine rune puzzles; weather, day and night; meteor and caravan
// events; collectibles, discovery, achievements and the full scene assembly each frame.
import { WORLD, HERO, PALETTE, ECONOMY, COMBAT, SAVE_KEY } from './config.js';
import { makeSeededRandom, clamp, lerp, angleWrap, angleLerp, distance2D, pickWeighted } from './random.js';
import {
  heightAt, biomeAt, buildTerrainMesh, buildWaterCells, buildFoamPoints, ROAD_CHAINS, VOLCANO,
} from './terrain.js';
import { LANDMARKS, landmarkById, DISCOVERY_RADIUS, DISCOVERY_XP } from './landmarks.js';
import { QUEST_CHAIN } from './quests.js';
import { NPCS } from './npcs.js';
import { ENEMY_KINDS, BOSS, WILDLIFE, ENEMY_SPAWNS } from './creatures.js';
import { ITEMS, FISHING_TABLE, RECIPES, COLLECTIBLE_KINDS, itemName } from './items.js';
import { WEATHER_DEFS, advanceClock, nextWeatherFor, goldenAmountAt, lightLevelAt } from './weather.js';
import { checkAchievements } from './events.js';
import { Camera, Scene, paintSky, hexRgb, shadeRgb, mixRgb } from './render3d.js';
import { buildWorldProps, drawProps, drawDetail, addCastle, addLighthouse, addStoneArch, addBridge } from './props.js';
import { addHero, addVillager, addEnemy, addBoss, addAnimal, addGull, addSailCart, addBoat } from './characters.js';
import * as hud from './hud.js';

const C = (hex) => hexRgb(hex);

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const random = makeSeededRandom(WORLD.seed);
  const terrainQuads = buildTerrainMesh();
  const farTerrainQuads = buildTerrainMesh(52);
  const waterCells = buildWaterCells();
  const foamPoints = buildFoamPoints();
  const world = buildWorldProps();
  const camera = new Camera();
  const scene = new Scene();

  // Gold route dots sampled along every road chain.
  const routeDots = [];
  for (const chain of ROAD_CHAINS) {
    for (let i = 0; i < chain.length - 1; i++) {
      const [ax, az] = chain[i], [bx, bz] = chain[i + 1];
      const length = distance2D(ax, az, bx, bz);
      const steps = Math.max(1, Math.floor(length / 24));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        routeDots.push({ x: lerp(ax, bx, t), z: lerp(az, bz, t) });
      }
    }
  }

  const state = {
    time: 0, hour: WORLD.startHour, weather: 'golden', weatherTimer: 90,
    hero: {
      x: -305, z: 305, y: heightAt(-305, 305), yaw: 2.16, vy: 0,
      moving: false, walkPhase: 0, swing: -1, swingCooldown: 0,
      gliding: false, riding: null, fishing: false, swimming: false,
    },
    cameraYaw: 2.16, cameraPitch: 0.4, cameraDistance: 36,
    health: HERO.maxHealth, maxHealth: HERO.maxHealth, stamina: 100,
    gold: ECONOMY.startGold, level: 1, xp: 0, xpNext: 120,
    questIndex: 0, questFlags: {},
    inventory: { 'sunloaf': 1, 'wild-berry': 2 },
    reputation: { lanternwick: 1, harbor: 0, castle: 0, caravan: 0, marsh: 0 },
    discovered: new Set(['overlook']),
    achievements: new Set(),
    counters: {
      pearls: 0, fishCaught: 0, recipesMade: 0, shrinesWoken: 0, glideSeconds: 0,
      archSailed: 0, trades: 0, meteors: 0, campfiresLit: 0, wolvesDefeated: 0,
      bossBefriended: 0, midnightBeam: 0,
    },
    npcs: NPCS.map((npc) => ({
      ...npc, x: npc.home[0], z: npc.home[1], yaw: random() * Math.PI * 2,
      wanderTarget: null, wanderTimer: random() * 6, lineIndex: 0, walking: false,
    })),
    enemies: ENEMY_SPAWNS.map(([kind, x, z]) => ({
      kind, x, z, homeX: x, homeZ: z, yaw: random() * Math.PI * 2,
      health: ENEMY_KINDS[kind].health, maxHealth: ENEMY_KINDS[kind].health,
      flash: 0, lunging: false, lungePhase: 0, attackTimer: 0, respawnTimer: 0,
    })),
    boss: {
      x: 470, z: -448, yaw: -0.7, health: BOSS.health, maxHealth: BOSS.health,
      flash: 0, attackTimer: 0, waveTimer: 0, defeated: false,
    },
    bossActive: false,
    animals: [],
    gulls: Array.from({ length: 16 }, (_, i) => ({
      cx: [335, 565, -70, 700][i % 4], cz: [305, -135, 150, 45][i % 4],
      radius: 55 + random() * 90, height: 42 + random() * 38,
      phase: random() * Math.PI * 2, speed: 0.12 + random() * 0.1,
    })),
    cart: { x: -88, z: 182, yaw: 0.6, speed: 0, wheelSpin: 0 },
    boat: { x: 438, z: 448, yaw: 0.7, speed: 0 },
    caravan: { active: false, timer: 200, x: 22, z: 96, yaw: 2.6, speed: 0, wheelSpin: 0 },
    collectibles: [],
    particles: [],
    toasts: [],
    prompt: '', dialogue: null, trade: null, cooking: null, fishing: null,
    shrinePuzzle: null, activeRunes: [-1, -1, -1], shrinesWokenSet: new Set(),
    meteor: null, meteorTimer: 170,
    showChart: false, showJournal: false, showHelp: false,
    titleTtl: 5, invulnerable: 0, buff: null, buffTimer: 0,
    shotCamera: null, frozen: false, smokeTimer: 0,
  };

  // Wildlife scattered into its home biomes.
  for (const [kind, def] of Object.entries(WILDLIFE)) {
    let placed = 0, guard = def.count * 60;
    while (placed < def.count && guard-- > 0) {
      const x = (random() * 2 - 1) * 860;
      const z = (random() * 2 - 1) * 860;
      const h = heightAt(x, z);
      if (h < 1.6 || !def.biomes.includes(biomeAt(x, z, h))) continue;
      state.animals.push({
        kind, x, z, homeX: x, homeZ: z, yaw: random() * Math.PI * 2,
        grazing: random() > 0.5, moving: false, timer: random() * 8,
      });
      placed++;
    }
  }
  // Collectibles: pearls on shores, herbs, berries, ore, crystals and resin inland.
  for (const [kind, def] of Object.entries(COLLECTIBLE_KINDS)) {
    let placed = 0, guard = def.count * 80;
    while (placed < def.count && guard-- > 0) {
      const x = (random() * 2 - 1) * 900;
      const z = (random() * 2 - 1) * 900;
      const h = heightAt(x, z);
      if (def.shore) { if (h < 0.3 || h > 2.6) continue; }
      else if (h < 1.8 || !def.biomes.includes(biomeAt(x, z, h))) continue;
      state.collectibles.push({ kind, item: def.item, x, z, colour: def.colour, taken: false, phase: random() * 6 });
      placed++;
    }
  }

  function toast(text) {
    state.toasts.push({ text, ttl: 4.6 });
    if (state.toasts.length > 4) state.toasts.shift();
  }
  function gainXp(amount) {
    state.xp += amount;
    while (state.xp >= state.xpNext) {
      state.xp -= state.xpNext;
      state.level++;
      state.xpNext = Math.round(state.xpNext * 1.45);
      state.maxHealth += 12;
      state.health = state.maxHealth;
      toast(`Level ${state.level}! The isles feel a little smaller.`);
      burst(state.hero.x, state.hero.y + 4, state.hero.z, '#ffd94d', 42);
    }
  }
  function gainItem(id, count = 1) {
    state.inventory[id] = (state.inventory[id] || 0) + count;
  }
  function burst(x, y, z, colour, count, speed = 13) {
    for (let i = 0; i < count && state.particles.length < 1100; i++) {
      const a = random() * Math.PI * 2;
      const v = speed * (0.35 + random() * 0.85);
      state.particles.push({
        x, y, z, vx: Math.cos(a) * v, vy: 6 + random() * 13, vz: Math.sin(a) * v,
        life: 0.7 + random() * 0.8, maxLife: 1.5, colour, size: 2.6 + random() * 2.6, gravity: -16,
      });
    }
  }

  function completeQuest() {
    const quest = QUEST_CHAIN[state.questIndex];
    if (!quest) return;
    state.gold += quest.rewardGold;
    gainXp(quest.rewardXp);
    toast(`Quest complete: ${quest.title}  (+${quest.rewardGold} gold)`);
    burst(state.hero.x, state.hero.y + 5, state.hero.z, '#ffd94d', 36);
    state.questIndex++;
    state.questFlags = {};
    const next = QUEST_CHAIN[state.questIndex];
    if (next) toast(`New quest: ${next.title} — ${next.objective}`);
    else toast('Every quest complete. Pyrrhos bows, and the Ember Tide is at peace.');
  }

  function checkQuestProgress() {
    const quest = QUEST_CHAIN[state.questIndex];
    if (!quest) return;
    const target = landmarkById(quest.target);
    const near = distance2D(state.hero.x, state.hero.z, target.x, target.z) < 58;
    switch (quest.id) {
      case 'first-catch':
        if (state.questFlags.fishCaught) completeQuest();
        break;
      case 'sailors-arch':
        if (state.questFlags.archSailed) completeQuest();
        break;
      case 'shrine-tides':
        if (state.shrinesWokenSet.has(0)) completeQuest();
        break;
      case 'ember-road':
        if (state.shrinesWokenSet.has(1)) completeQuest();
        break;
      case 'snow-shoulder':
        if (near && state.questFlags.glided) completeQuest();
        else if (distance2D(state.hero.x, state.hero.z, -88, -462) < 46) state.questFlags.reachedShrine = true;
        break;
      case 'cindervault':
        if (state.boss.defeated) completeQuest();
        break;
      case 'market-favours':
        if (near && (state.inventory['sunloaf'] > 0 || state.questFlags.traded)) completeQuest();
        break;
      default:
        if (near) completeQuest();
    }
  }

  function nearestNpc(range = HERO.interactRange + 3) {
    let best = null, bestDist = range;
    for (const npc of state.npcs) {
      const d = distance2D(state.hero.x, state.hero.z, npc.x, npc.z);
      if (d < bestDist) { best = npc; bestDist = d; }
    }
    return best;
  }
  function nearestCampfire(range = 17) {
    let best = null, bestDist = range;
    for (const fire of world.campfires) {
      const d = distance2D(state.hero.x, state.hero.z, fire.x, fire.z);
      if (d < bestDist) { best = fire; bestDist = d; }
    }
    return best;
  }
  const SHRINE_SPOTS = [[-455, 205], [415, -330], [-88, -462]];
  function nearestShrine(range = 24) {
    for (let i = 0; i < SHRINE_SPOTS.length; i++) {
      const [x, z] = SHRINE_SPOTS[i];
      if (distance2D(state.hero.x, state.hero.z, x, z) < range) return i;
    }
    return -1;
  }
  function nearWater() {
    const { x, z } = state.hero;
    return heightAt(x, z) < 2.2
      || heightAt(x + 16, z) < 0.4 || heightAt(x - 16, z) < 0.4
      || heightAt(x, z + 16) < 0.4 || heightAt(x, z - 16) < 0.4
      || state.hero.riding === 'boat';
  }

  function startShrinePuzzle(index) {
    if (state.shrinesWokenSet.has(index)) {
      toast('This shrine already hums with your answer.');
      return;
    }
    const order = [0, 1, 2].sort(() => random() - 0.5);
    state.shrinePuzzle = { index, order, step: 0, showing: 0, timer: 0.7, phase: 'show' };
    toast('The shrine glows its rune order… watch, then answer with 1, 2, 3.');
  }

  function openTrade(npc) {
    const rep = state.reputation[npc.faction] || 0;
    const prices = {};
    for (const id of npc.shop) {
      let price = ITEMS[id].price * (1 - rep * ECONOMY.reputationPriceStep);
      if (state.caravan.active && npc.faction === 'caravan') price *= 1 - ECONOMY.caravanDiscount;
      prices[id] = Math.max(1, Math.round(price));
    }
    state.trade = { npcId: npc.id, name: npc.name, faction: npc.faction, stock: npc.shop.slice(), prices, cursor: 0 };
  }

  function openCooking() {
    state.cooking = {
      cursor: 0,
      recipes: RECIPES.map((recipe) => ({
        ...recipe,
        canMake: Object.entries(recipe.needs).every(([id, n]) => (state.inventory[id] || 0) >= n),
      })),
    };
  }

  function updateHero(dt, input) {
    const hero = state.hero;
    if (hero.swing >= 0) {
      hero.swing += dt * 2.6;
      if (hero.swing > 1) hero.swing = -1;
    }
    hero.swingCooldown = Math.max(0, hero.swingCooldown - dt);
    state.invulnerable = Math.max(0, state.invulnerable - dt);

    if (hero.riding === 'cart' || hero.riding === 'boat') {
      const vehicle = hero.riding === 'cart' ? state.cart : state.boat;
      const axis = input.moveAxis();
      const topSpeed = hero.riding === 'cart' ? HERO.cartSpeed : HERO.boatSpeed;
      vehicle.speed = lerp(vehicle.speed, axis.z * topSpeed, dt * (axis.z ? 1.5 : 0.9));
      const turnRate = hero.riding === 'cart' ? HERO.cartTurnRate : HERO.boatTurnRate;
      vehicle.yaw += axis.x * turnRate * dt * clamp(Math.abs(vehicle.speed) / 22, 0.25, 1) * Math.sign(vehicle.speed || 1);
      const nx = vehicle.x + Math.sin(vehicle.yaw) * vehicle.speed * dt;
      const nz = vehicle.z + Math.cos(vehicle.yaw) * vehicle.speed * dt;
      if (hero.riding === 'cart') {
        if (heightAt(nx, nz) > 0.6 && Math.hypot(nx, nz) < WORLD.radius) { vehicle.x = nx; vehicle.z = nz; }
        else vehicle.speed *= 0.4;
        vehicle.wheelSpin += vehicle.speed * dt * 0.34;
        hero.x = vehicle.x + Math.sin(vehicle.yaw) * 2.2;
        hero.z = vehicle.z + Math.cos(vehicle.yaw) * 2.2;
        hero.y = heightAt(vehicle.x, vehicle.z) + 5.4;
      } else {
        if (heightAt(nx, nz) < 1.4 && Math.hypot(nx, nz) < WORLD.radius + 160) { vehicle.x = nx; vehicle.z = nz; }
        else vehicle.speed *= 0.4;
        hero.x = vehicle.x - Math.sin(vehicle.yaw) * 5.4;
        hero.z = vehicle.z - Math.cos(vehicle.yaw) * 5.4;
        hero.y = 3.4;
        if (distance2D(vehicle.x, vehicle.z, 700, 45) < 38 && !state.questFlags.archSailed) {
          state.questFlags.archSailed = true;
          state.counters.archSailed = 1;
          toast('Beneath the Sailor\'s Arch at last — the tide grants its wish.');
          gainXp(35);
        }
      }
      hero.yaw = angleLerp(hero.yaw, vehicle.yaw, dt * 5);
      hero.moving = Math.abs(vehicle.speed) > 3;
      if (input.tapped('interact')) {
        hero.riding = null;
        hero.x += Math.cos(vehicle.yaw) * 7;
        hero.z -= Math.sin(vehicle.yaw) * 7;
        hero.y = Math.max(heightAt(hero.x, hero.z), 0.4);
        toast(hero.riding === 'boat' ? '' : 'You step down from the vehicle.');
      }
      return;
    }

    const axis = input.moveAxis();
    const cameraYaw = state.cameraYaw;
    const wishX = Math.sin(cameraYaw) * axis.z + Math.cos(cameraYaw) * axis.x;
    const wishZ = Math.cos(cameraYaw) * axis.z - Math.sin(cameraYaw) * axis.x;
    const groundY = heightAt(hero.x, hero.z);
    hero.swimming = groundY < -1.6 && hero.y <= 0.6;
    const sprinting = input.held('sprint') && state.stamina > 1 && !hero.swimming;
    let speed = hero.swimming ? HERO.swimSpeed : sprinting ? HERO.sprintSpeed : HERO.walkSpeed;
    if (state.buff === 'speed') speed *= 1.22;
    if (biomeAt(hero.x, hero.z, groundY) === 'desert' && !sprinting) speed *= 0.82;
    hero.moving = (axis.x !== 0 || axis.z !== 0);
    if (sprinting && hero.moving) state.stamina = Math.max(0, state.stamina - dt * 17);
    else state.stamina = Math.min(100, state.stamina + dt * (state.buff === 'stamina' ? 22 : 13));

    if (hero.gliding) {
      hero.yaw += axis.x * HERO.glideTurnRate * dt;
      const windPush = WEATHER_DEFS[state.weather].wind * (state.weather === 'storm' ? 9 : 3.5);
      hero.x += (Math.sin(hero.yaw) * HERO.glideForwardSpeed + windPush * 0.4) * dt;
      hero.z += Math.cos(hero.yaw) * HERO.glideForwardSpeed * dt;
      const fall = state.inventory['glider-cloth'] ? HERO.glideFallSpeed * 0.68 : HERO.glideFallSpeed;
      hero.y -= fall * dt;
      state.counters.glideSeconds += dt;
      if (state.counters.glideSeconds > 2) state.questFlags.glided = true;
      if (hero.y <= Math.max(groundY, 0.3) + 0.4) {
        hero.y = Math.max(groundY, 0.3);
        hero.gliding = false;
        toast('A soft landing. The glider folds like a satisfied bird.');
      }
    } else if (hero.moving) {
      const nx = hero.x + wishX * speed * dt;
      const nz = hero.z + wishZ * speed * dt;
      if (Math.hypot(nx, nz) < WORLD.radius + 120) { hero.x = nx; hero.z = nz; }
      hero.yaw = angleLerp(hero.yaw, Math.atan2(wishX, wishZ), dt * 11);
      hero.walkPhase += dt * speed * 0.42;
    }
    // Vertical: jump, gravity, and the glide catch when falling from a height.
    if (!hero.gliding) {
      if (input.tapped('jumpGlide') && hero.y <= groundY + 0.6 && !hero.swimming) {
        hero.vy = HERO.jumpVelocity;
      }
      hero.vy -= HERO.gravity * dt;
      hero.y += hero.vy * dt;
      const floor = Math.max(groundY, hero.swimming ? -0.4 : -2);
      if (hero.y < floor) { hero.y = floor; hero.vy = 0; }
      if (input.held('jumpGlide') && hero.vy < -4 && hero.y - groundY > 13) {
        hero.gliding = true;
        hero.vy = 0;
        toast('Glider out! Steer with A and D.');
      }
    }
    // Soft collision with houses and stalls.
    for (const collider of world.colliders) {
      const d = distance2D(hero.x, hero.z, collider.x, collider.z);
      if (d < collider.radius && d > 0.01 && hero.y < heightAt(collider.x, collider.z) + 9) {
        hero.x = collider.x + ((hero.x - collider.x) / d) * collider.radius;
        hero.z = collider.z + ((hero.z - collider.z) / d) * collider.radius;
      }
    }
  }

  function heroAttack() {
    const hero = state.hero;
    if (hero.swingCooldown > 0 || hero.riding) return;
    hero.swing = 0;
    hero.swingCooldown = 0.42;
    const damage = HERO.swordDamage * (state.buff === 'sword' ? 1.45 : 1);
    const hit = (target, isBoss) => {
      const d = distance2D(hero.x, hero.z, target.x, target.z);
      const range = isBoss ? 17 : HERO.swordRange + 2.5;
      if (d > range) return;
      const bearing = Math.atan2(target.x - hero.x, target.z - hero.z);
      if (Math.abs(angleWrap(bearing - hero.yaw)) > HERO.swordArcRadians) return;
      target.health -= damage;
      target.flash = 0.16;
      burst(target.x, heightAt(target.x, target.z) + 4, target.z, '#ffe9a8', 10, 9);
      if (target.health <= 0 && !isBoss) defeatEnemy(target);
      if (isBoss && target.health <= 0 && !state.boss.defeated) defeatBoss();
    };
    for (const enemy of state.enemies) if (enemy.health > 0) hit(enemy, false);
    if (state.bossActive && !state.boss.defeated) hit(state.boss, true);
  }

  function defeatEnemy(enemy) {
    const def = ENEMY_KINDS[enemy.kind];
    const gold = Math.round(lerp(def.gold[0], def.gold[1], random()));
    state.gold += gold;
    gainXp(def.xp);
    toast(`${def.name} defeated  (+${gold} gold, +${def.xp} XP)`);
    burst(enemy.x, heightAt(enemy.x, enemy.z) + 3, enemy.z, def.accent, 26);
    if (enemy.kind === 'thornWolf') state.counters.wolvesDefeated++;
    enemy.respawnTimer = 75;
    enemy.x = -4000; enemy.z = -4000;
  }

  function defeatBoss() {
    state.boss.defeated = true;
    state.bossActive = false;
    state.counters.bossBefriended = 1;
    state.gold += 250;
    gainXp(400);
    toast(BOSS.victoryLine);
    burst(state.boss.x, heightAt(state.boss.x, state.boss.z) + 22, state.boss.z, '#ffd94d', 90, 22);
  }

  function hurtHero(amount, sourceName) {
    if (state.invulnerable > 0 || state.hero.riding) return;
    state.health -= amount;
    state.invulnerable = COMBAT.heroInvulnerableSeconds;
    burst(state.hero.x, state.hero.y + 4, state.hero.z, '#e5484d', 12, 8);
    if (state.health <= 0) {
      state.health = state.maxHealth;
      state.hero.x = -70; state.hero.z = 150;
      state.hero.y = heightAt(-70, 150);
      state.gold = Math.max(0, state.gold - 15);
      toast(`The ${sourceName} got the better of you. You wake in Lanternwick, 15 gold lighter.`);
    }
  }

  function updateEnemies(dt) {
    const hero = state.hero;
    for (const enemy of state.enemies) {
      if (enemy.health <= 0) {
        enemy.respawnTimer -= dt;
        if (enemy.respawnTimer <= 0) {
          enemy.x = enemy.homeX; enemy.z = enemy.homeZ;
          enemy.health = enemy.maxHealth;
        }
        continue;
      }
      enemy.flash = Math.max(0, enemy.flash - dt);
      const def = ENEMY_KINDS[enemy.kind];
      const distHero = distance2D(enemy.x, enemy.z, hero.x, hero.z);
      const distHome = distance2D(enemy.x, enemy.z, enemy.homeX, enemy.homeZ);
      let targetX = enemy.homeX, targetZ = enemy.homeZ, speed = def.speed * 0.35;
      if (distHero < def.aggro && distHome < 190 && !hero.riding) {
        targetX = hero.x; targetZ = hero.z; speed = def.speed;
      }
      const d = distance2D(enemy.x, enemy.z, targetX, targetZ);
      if (d > (targetX === hero.x ? 5.2 : 3)) {
        enemy.yaw = angleLerp(enemy.yaw, Math.atan2(targetX - enemy.x, targetZ - enemy.z), dt * 5);
        enemy.x += Math.sin(enemy.yaw) * speed * dt;
        enemy.z += Math.cos(enemy.yaw) * speed * dt;
      }
      enemy.attackTimer = Math.max(0, enemy.attackTimer - dt);
      if (distHero < 6.4 && enemy.attackTimer <= 0 && !hero.gliding) {
        enemy.lunging = true;
        enemy.lungePhase = 0;
        enemy.attackTimer = 1.25;
        hurtHero(def.damage, def.name);
      }
      if (enemy.lunging) {
        enemy.lungePhase += dt * 3.4;
        if (enemy.lungePhase > 1) enemy.lunging = false;
      }
    }
    // Boss behaviour: face the hero, breathe ember volleys, call minions, enrage.
    const boss = state.boss;
    boss.flash = Math.max(0, boss.flash - dt);
    const bossDist = distance2D(boss.x, boss.z, hero.x, hero.z);
    state.bossActive = !boss.defeated && bossDist < COMBAT.bossAggroRange + 70;
    if (state.bossActive && !state.frozen) {
      boss.yaw = angleLerp(boss.yaw, Math.atan2(hero.x - boss.x, hero.z - boss.z), dt * 1.6);
      boss.attackTimer -= dt;
      boss.waveTimer -= dt;
      const enraged = boss.health / boss.maxHealth < COMBAT.bossEnrageFraction;
      if (boss.attackTimer <= 0 && bossDist < 74) {
        boss.attackTimer = enraged ? 1.7 : 2.6;
        burst(boss.x + Math.sin(boss.yaw) * 16, heightAt(boss.x, boss.z) + 30, boss.z + Math.cos(boss.yaw) * 16, '#ff8a3d', 22, 17);
        if (bossDist < 30) hurtHero(BOSS.damage, 'Cindervault Warden');
        else toast('Pyrrhos breathes an ember volley — keep moving!');
      }
      if (boss.waveTimer <= 0 && boss.health / boss.maxHealth < 0.68) {
        boss.waveTimer = 26;
        let spawned = 0;
        for (const enemy of state.enemies) {
          if (enemy.kind === 'ashHusk' && enemy.health <= 0 && spawned < COMBAT.minionWaveSize) {
            enemy.x = boss.x + (random() - 0.5) * 56;
            enemy.z = boss.z + (random() - 0.5) * 56;
            enemy.health = enemy.maxHealth;
            spawned++;
          }
        }
        if (spawned) toast('Pyrrhos calls ash husks from the crater rim!');
      }
    }
  }

  function updateNpcsAndAnimals(dt) {
    for (const npc of state.npcs) {
      npc.wanderTimer -= dt;
      const distHero = distance2D(npc.x, npc.z, state.hero.x, state.hero.z);
      if (distHero < 15) {
        npc.walking = false;
        npc.yaw = angleLerp(npc.yaw, Math.atan2(state.hero.x - npc.x, state.hero.z - npc.z), dt * 4);
        continue;
      }
      if (npc.wanderTimer <= 0) {
        npc.wanderTimer = 4 + random() * 7;
        npc.wanderTarget = random() > 0.35
          ? { x: npc.home[0] + (random() - 0.5) * 46, z: npc.home[1] + (random() - 0.5) * 46 }
          : null;
      }
      if (npc.wanderTarget) {
        const d = distance2D(npc.x, npc.z, npc.wanderTarget.x, npc.wanderTarget.z);
        if (d < 3) { npc.wanderTarget = null; npc.walking = false; }
        else {
          npc.walking = true;
          npc.yaw = angleLerp(npc.yaw, Math.atan2(npc.wanderTarget.x - npc.x, npc.wanderTarget.z - npc.z), dt * 4);
          npc.x += Math.sin(npc.yaw) * 7.5 * dt;
          npc.z += Math.cos(npc.yaw) * 7.5 * dt;
        }
      } else npc.walking = false;
    }
    for (const animal of state.animals) {
      animal.timer -= dt;
      const distHero = distance2D(animal.x, animal.z, state.hero.x, state.hero.z);
      if (distHero < 17 && animal.kind !== 'sheep') {
        animal.moving = true;
        animal.grazing = false;
        animal.yaw = angleLerp(animal.yaw, Math.atan2(animal.x - state.hero.x, animal.z - state.hero.z), dt * 4);
        animal.x += Math.sin(animal.yaw) * WILDLIFE[animal.kind].speed * dt;
        animal.z += Math.cos(animal.yaw) * WILDLIFE[animal.kind].speed * dt;
        continue;
      }
      if (animal.timer <= 0) {
        animal.timer = 3 + random() * 7;
        animal.grazing = random() > 0.45;
        animal.yaw = random() * Math.PI * 2;
      }
      animal.moving = !animal.grazing;
      if (animal.moving) {
        const nx = animal.x + Math.sin(animal.yaw) * WILDLIFE[animal.kind].speed * 0.32 * dt;
        const nz = animal.z + Math.cos(animal.yaw) * WILDLIFE[animal.kind].speed * 0.32 * dt;
        if (heightAt(nx, nz) > 1.2 && distance2D(nx, nz, animal.homeX, animal.homeZ) < 130) {
          animal.x = nx; animal.z = nz;
        } else animal.yaw += Math.PI * 0.8;
      }
    }
  }

  function updateEvents(dt) {
    // Meteor shards streak down somewhere reachable, then cool on the ground.
    state.meteorTimer -= dt;
    if (!state.meteor && state.meteorTimer <= 0) {
      const a = random() * Math.PI * 2;
      const dist = 190 + random() * 260;
      const x = clamp(state.hero.x + Math.cos(a) * dist, -880, 880);
      const z = clamp(state.hero.z + Math.sin(a) * dist, -880, 880);
      state.meteor = { x, z, y: heightAt(x, z) + 190, landed: false, ttl: 150 };
      toast('A meteor shard streaks down! Follow the falling light.');
    }
    if (state.meteor) {
      const meteor = state.meteor;
      if (!meteor.landed) {
        meteor.y -= dt * 95;
        burst(meteor.x, meteor.y, meteor.z, '#ffb03d', 2, 4);
        if (meteor.y <= heightAt(meteor.x, meteor.z) + 2) {
          meteor.landed = true;
          burst(meteor.x, meteor.y + 2, meteor.z, '#ff8a3d', 34, 15);
        }
      } else {
        meteor.ttl -= dt;
        if (distance2D(state.hero.x, state.hero.z, meteor.x, meteor.z) < 9) {
          gainItem('meteor-shard');
          state.counters.meteors++;
          toast(`Meteor shard claimed! Worth ${ECONOMY.meteorShardValue} gold to a smith.`);
          state.meteor = null;
          state.meteorTimer = 170 + random() * 130;
        } else if (meteor.ttl <= 0) {
          state.meteor = null;
          state.meteorTimer = 150 + random() * 120;
        }
      }
    }
    // The caravan visits Market Cross with honest prices.
    state.caravan.timer -= dt;
    if (!state.caravan.active && state.caravan.timer <= 0) {
      state.caravan.active = true;
      state.caravan.timer = 150;
      toast('The Sunspill caravan reaches Market Cross — honest prices while it lasts.');
    } else if (state.caravan.active && state.caravan.timer <= 0) {
      state.caravan.active = false;
      state.caravan.timer = 260 + random() * 160;
      toast('The caravan rolls on toward Sunspill Oasis.');
    }
    // Discovery: landmarks announce themselves with a chime of gold.
    for (const landmark of LANDMARKS) {
      if (state.discovered.has(landmark.id)) continue;
      if (distance2D(state.hero.x, state.hero.z, landmark.x, landmark.z) < DISCOVERY_RADIUS) {
        state.discovered.add(landmark.id);
        gainXp(DISCOVERY_XP);
        toast(`Discovered: ${landmark.name} — ${landmark.blurb}`);
      }
    }
    if (state.hour > 23.6 || state.hour < 0.4) {
      if (distance2D(state.hero.x, state.hero.z, 565, -135) < 220) state.counters.midnightBeam = 1;
    }
    checkAchievements(state, toast);
  }

  function updateWeatherAndClock(dt) {
    advanceClock(state, dt);
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      const biome = biomeAt(state.hero.x, state.hero.z);
      state.weather = nextWeatherFor(biome, state.hour, random, state.weather);
      state.weatherTimer = 55 + random() * 75;
      toast(`Weather: ${WEATHER_DEFS[state.weather].label}`);
    }
    if (state.buffTimer > 0) {
      state.buffTimer -= dt;
      if (state.buffTimer <= 0) state.buff = null;
    }
  }

  function updateParticles(dt, smokeEmitters) {
    state.smokeTimer -= dt;
    if (state.smokeTimer <= 0 && smokeEmitters.length) {
      state.smokeTimer = 0.14;
      for (const emitter of smokeEmitters.slice(0, 9)) {
        state.particles.push({
          x: emitter.smokeX, y: emitter.smokeY, z: emitter.smokeZ,
          vx: 1.6, vy: 5.5, vz: 0.6, life: 2.6, maxLife: 2.6,
          colour: 'rgba(240,235,230,0.5)', size: 7, gravity: 1.2, smoke: true,
        });
      }
    }
    // Weather particles and dusk fireflies around the hero.
    const kind = WEATHER_DEFS[state.weather].particle;
    const light = lightLevelAt(state.hour);
    const spawnAmbient = (colour, size, vy, spread = 130) => {
      if (state.particles.length > 1050) return;
      state.particles.push({
        x: state.hero.x + (random() - 0.5) * spread,
        y: state.hero.y + 8 + random() * 42,
        z: state.hero.z + (random() - 0.5) * spread,
        vx: (random() - 0.5) * 6, vy, vz: (random() - 0.5) * 6,
        life: 2.4 + random() * 2, maxLife: 4, colour, size, gravity: 0,
      });
    };
    if (kind === 'rain') for (let i = 0; i < 7; i++) spawnAmbient('rgba(170,205,240,0.75)', 2, -62);
    else if (kind === 'snow') for (let i = 0; i < 3; i++) spawnAmbient('rgba(255,255,255,0.9)', 3.2, -7);
    else if (kind === 'petals') for (let i = 0; i < 3; i++) spawnAmbient('rgba(255,170,140,0.9)', 3.4, -5);
    else if (kind === 'embers') for (let i = 0; i < 3; i++) spawnAmbient('rgba(255,150,70,0.95)', 3, 4);
    else if (kind === 'leaves') for (let i = 0; i < 2; i++) spawnAmbient('rgba(150,220,120,0.85)', 3, -4);
    else if (kind === 'motes') spawnAmbient('rgba(255,225,160,0.8)', 2.6, 1.5);
    if (light < 0.62 && random() > 0.55) spawnAmbient('rgba(200,255,140,0.95)', 3, 0.6, 90);
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) { state.particles.splice(i, 1); continue; }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.smoke) p.size += dt * 5;
    }
  }

  function handleInteractions(input) {
    const hero = state.hero;
    state.prompt = '';
    if (state.showChart || state.showJournal || state.showHelp) return;
    if (state.trade) {
      if (input.tapped('forward')) state.trade.cursor = (state.trade.cursor + state.trade.stock.length - 1) % state.trade.stock.length;
      if (input.tapped('back')) state.trade.cursor = (state.trade.cursor + 1) % state.trade.stock.length;
      if (input.tapped('interact')) {
        const id = state.trade.stock[state.trade.cursor];
        const price = state.trade.prices[id];
        if (state.gold >= price) {
          state.gold -= price;
          gainItem(id);
          state.counters.trades++;
          state.questFlags.traded = true;
          state.reputation[state.trade.faction] = (state.reputation[state.trade.faction] || 0) + (state.counters.trades % 3 === 0 ? 1 : 0);
          toast(`Bought ${itemName(id)} for ${price} gold.`);
        } else toast(`Not enough gold for ${itemName(id)} (${price}g).`);
      }
      if (input.tapped('trade')) state.trade = null;
      return;
    }
    if (state.cooking) {
      if (input.tapped('forward')) state.cooking.cursor = (state.cooking.cursor + state.cooking.recipes.length - 1) % state.cooking.recipes.length;
      if (input.tapped('back')) state.cooking.cursor = (state.cooking.cursor + 1) % state.cooking.recipes.length;
      if (input.tapped('interact')) {
        const recipe = state.cooking.recipes[state.cooking.cursor];
        const canMake = Object.entries(recipe.needs).every(([id, n]) => (state.inventory[id] || 0) >= n);
        if (canMake) {
          for (const [id, n] of Object.entries(recipe.needs)) state.inventory[id] -= n;
          gainItem(recipe.makes);
          state.counters.recipesMade++;
          toast(`${recipe.kind === 'cooking' ? 'Cooked' : 'Crafted'}: ${recipe.name}. ${recipe.note}`);
          burst(hero.x, hero.y + 4, hero.z, '#ffb03d', 18);
          openCooking();
        } else toast(`Missing ingredients for ${recipe.name}.`);
      }
      if (input.tapped('cookCraft')) state.cooking = null;
      return;
    }
    if (state.fishing) {
      state.fishing.marker = (Math.sin(state.time * 2.7) + 1) / 2;
      if (input.tapped('fish')) {
        const marker = state.fishing.marker;
        state.fishing = null;
        hero.fishing = false;
        if (marker > 0.42 && marker < 0.58) {
          const biome = biomeAt(hero.x, hero.z);
          const golden = goldenAmountAt(state.hour) > 0.4;
          const pool = FISHING_TABLE.filter((f) =>
            (!f.coldOnly || biome === 'snow' || state.weather === 'snowfall')
            && (!f.warmOnly || biome === 'ash' || hero.z < -260)
            && (!f.goldenOnly || golden));
          const catchId = pickWeighted(random, pool.map((f) => ({ value: f.item, weight: f.weight })));
          gainItem(catchId);
          state.counters.fishCaught++;
          state.questFlags.fishCaught = true;
          toast(marker > 0.485 && marker < 0.515
            ? `Perfect catch: ${itemName(catchId)}!`
            : `Caught: ${itemName(catchId)}. Cook it at a campfire (C).`);
          burst(hero.x + Math.sin(hero.yaw) * 9, 1.5, hero.z + Math.cos(hero.yaw) * 9, '#a8e8ff', 20);
          gainXp(14);
        } else toast('The fish slips away with a smug splash. Cast again with R.');
      }
      return;
    }
    if (state.shrinePuzzle && state.shrinePuzzle.phase === 'answer') {
      const puzzle = state.shrinePuzzle;
      const runeKeys = ['runeOne', 'runeTwo', 'runeThree'];
      for (let i = 0; i < 3; i++) {
        if (!input.tapped(runeKeys[i])) continue;
        state.activeRunes[puzzle.index] = i;
        if (i === puzzle.order[puzzle.step]) {
          puzzle.step++;
          burst(hero.x, hero.y + 6, hero.z, '#a8e8ff', 16);
          if (puzzle.step >= 3) {
            state.shrinesWokenSet.add(puzzle.index);
            state.counters.shrinesWoken = state.shrinesWokenSet.size;
            state.shrinePuzzle = null;
            state.activeRunes[puzzle.index] = -1;
            gainXp(90);
            state.gold += 45;
            toast('The shrine wakes! Its crystal heart sings over the isles. (+45 gold)');
            burst(SHRINE_SPOTS[puzzle.index][0], heightAt(...SHRINE_SPOTS[puzzle.index]) + 12, SHRINE_SPOTS[puzzle.index][1], '#ffd94d', 60, 18);
          } else toast(`Rune ${puzzle.step} of 3 answered…`);
        } else {
          toast('Wrong order — the shrine dims. Press E to watch again.');
          state.shrinePuzzle = null;
          state.activeRunes[puzzle.index] = -1;
        }
      }
    }

    const npc = nearestNpc();
    const fire = nearestCampfire();
    const shrineIndex = nearestShrine();
    const cartDist = distance2D(hero.x, hero.z, state.cart.x, state.cart.z);
    const boatDist = distance2D(hero.x, hero.z, state.boat.x, state.boat.z);
    if (hero.riding) state.prompt = hero.riding === 'cart' ? 'Driving the sail-cart — E to step down' : 'Sailing — E to step ashore';
    else if (npc) state.prompt = `E talk to ${npc.name}${npc.shop ? ' · B trade' : ''}`;
    else if (shrineIndex >= 0) state.prompt = 'E wake the shrine (watch the runes, answer 1·2·3)';
    else if (cartDist < 13) state.prompt = 'E drive the sail-cart';
    else if (boatDist < 16) state.prompt = 'E sail the boat';
    else if (fire) state.prompt = fire.lit ? 'C cook & craft at the campfire' : 'E light the campfire';
    else if (nearWater()) state.prompt = 'R fish here';

    if (state.dialogue && (!npc || npc.id !== state.dialogue.npcId)) state.dialogue = null;
    if (input.tapped('interact') && !hero.riding) {
      if (npc) {
        state.dialogue = {
          npcId: npc.id, name: npc.name, role: npc.role,
          line: npc.lines[npc.lineIndex % npc.lines.length], shop: !!npc.shop,
        };
        npc.lineIndex++;
        state.reputation[npc.faction] = (state.reputation[npc.faction] || 0) + (npc.lineIndex % 4 === 0 ? 1 : 0);
      } else if (shrineIndex >= 0) startShrinePuzzle(shrineIndex);
      else if (cartDist < 13) { hero.riding = 'cart'; toast('Sail-cart away! W/S drive, A/D steer.'); }
      else if (boatDist < 16) { hero.riding = 'boat'; toast('Under sail! W/S trim, A/D steer for the Arch.'); }
      else if (fire && !fire.lit) {
        fire.lit = true;
        state.counters.campfiresLit++;
        toast('Campfire lit. The road feels safer already.');
        burst(fire.x, heightAt(fire.x, fire.z) + 4, fire.z, '#ffb03d', 24);
      }
    }
    if (input.tapped('trade') && npc && npc.shop) openTrade(npc);
    if (input.tapped('cookCraft') && fire && fire.lit) openCooking();
    if (input.tapped('fish') && nearWater() && !hero.riding) {
      state.fishing = { marker: 0 };
      hero.fishing = true;
    }
    if (input.tapped('attack')) heroAttack();
    if (input.tapped('whistleCart') && !hero.riding) {
      state.cart.x = hero.x + Math.cos(hero.yaw) * 12;
      state.cart.z = hero.z - Math.sin(hero.yaw) * 12;
      toast('You whistle; the sail-cart trundles over, sail flapping.');
    }
    if (input.tapped('eatMeal')) {
      const edible = Object.keys(state.inventory)
        .filter((id) => state.inventory[id] > 0 && ITEMS[id] && ITEMS[id].heal)
        .sort((a, b) => ITEMS[b].heal - ITEMS[a].heal)[0];
      if (edible) {
        state.inventory[edible]--;
        state.health = Math.min(state.maxHealth, state.health + ITEMS[edible].heal);
        if (ITEMS[edible].buff) {
          state.buff = ITEMS[edible].buff;
          state.buffTimer = 90;
        }
        toast(`Ate ${itemName(edible)} (+${ITEMS[edible].heal} health${ITEMS[edible].buff ? `, ${ITEMS[edible].buff} buff` : ''}).`);
      } else toast('Nothing edible in your pack. Cook at a campfire (C).');
    }
    // Collectibles glint and gather themselves as you pass.
    for (const item of state.collectibles) {
      if (item.taken) continue;
      if (distance2D(hero.x, hero.z, item.x, item.z) < 6.5 && Math.abs(hero.y - heightAt(item.x, item.z)) < 9) {
        item.taken = true;
        gainItem(item.item);
        if (item.item === 'tide-pearl') state.counters.pearls++;
        toast(`Collected ${itemName(item.item)}`);
        burst(item.x, heightAt(item.x, item.z) + 3, item.z, item.colour, 14, 8);
      }
    }
  }

  function updateShrinePuzzle(dt) {
    const puzzle = state.shrinePuzzle;
    if (!puzzle || puzzle.phase !== 'show') return;
    puzzle.timer -= dt;
    if (puzzle.timer <= 0) {
      if (puzzle.showing < 3) {
        state.activeRunes[puzzle.index] = puzzle.order[puzzle.showing];
        puzzle.showing++;
        puzzle.timer = 0.85;
      } else {
        state.activeRunes[puzzle.index] = -1;
        puzzle.phase = 'answer';
        toast('Now answer: press 1, 2, 3 in the order the runes glowed.');
      }
    }
  }

  function update(dt, input) {
    state.time += dt;
    state.titleTtl = Math.max(0, state.titleTtl - dt);
    for (const toastItem of state.toasts) toastItem.ttl -= dt;
    state.toasts = state.toasts.filter((t) => t.ttl > 0);
    if (input.tapped('chart')) state.showChart = !state.showChart;
    if (input.tapped('journal')) state.showJournal = !state.showJournal;
    if (input.tapped('help')) state.showHelp = !state.showHelp;
    state.cameraYaw = input.cameraYaw;
    state.cameraPitch = input.cameraPitch;
    state.cameraDistance = input.cameraDistance;
    const panelOpen = state.trade || state.cooking || state.showChart || state.showJournal || state.showHelp;
    if (!panelOpen && !state.frozen) {
      updateHero(dt, input);
      updateEnemies(dt);
      updateNpcsAndAnimals(dt);
      updateEvents(dt);
      updateWeatherAndClock(dt);
      updateShrinePuzzle(dt);
      checkQuestProgress();
    }
    handleInteractions(input);
  }

  function render() {
    const width = canvas.width, height = canvas.height;
    camera.width = width;
    camera.height = height;
    const hero = state.hero;
    if (state.shotCamera) {
      camera.lookFromTo(state.shotCamera.eye, state.shotCamera.target);
    } else {
      camera.follow(hero.x, hero.y, hero.z, state.cameraYaw, state.cameraPitch, state.cameraDistance);
      const minEyeY = Math.max(heightAt(camera.eye[0], camera.eye[2]), 0) + 4;
      if (camera.eye[1] < minEyeY) {
        camera.eye[1] = minEyeY;
        camera.buildBasis();
      }
    }
    paintSky(ctx, camera, state.hour, state.time, state.weather);
    const golden = goldenAmountAt(state.hour);
    const light = lightLevelAt(state.hour);
    const isNight = light < 0.58;

    // Terrain mesh, streamed by distance from the camera.
    for (const quad of terrainQuads) {
      const dx = quad.cx - camera.eye[0], dz = quad.cz - camera.eye[2];
      if (dx * dx + dz * dz > WORLD.terrainReach * WORLD.terrainReach) continue;
      scene.poly(quad.corners, quad.colour);
    }
    // Coarse far mesh so volcano, snow peak and isles hold the horizon.
    for (const quad of farTerrainQuads) {
      const dx = quad.cx - camera.eye[0], dz = quad.cz - camera.eye[2];
      const d2 = dx * dx + dz * dz;
      if (d2 < 540 * 540 || d2 > 1560 * 1560) continue;
      scene.poly(quad.corners, quad.colour);
    }
    // Water: depth-tinted cells with moving sparkle and a sunset sheen.
    const shallow = C(PALETTE.seaShallow), deep = C(PALETTE.seaDeep), sunset = C(PALETTE.seaSunset);
    for (const cell of waterCells) {
      const dx = cell.cx - camera.eye[0], dz = cell.cz - camera.eye[2];
      if (dx * dx + dz * dz > 1180 * 1180) continue;
      let colour = mixRgb(shallow, deep, clamp(cell.depth / 27, 0, 1));
      const sparkle = Math.sin(state.time * 2.2 + cell.cx * 0.16 + cell.cz * 0.11);
      if (sparkle > 0.93) colour = mixRgb(colour, [255, 240, 200], 0.24);
      colour = mixRgb(colour, sunset, golden * 0.34);
      scene.quad(
        [cell.x, 0, cell.z], [cell.x + cell.step, 0, cell.z],
        [cell.x + cell.step, 0, cell.z + cell.step], [cell.x, 0, cell.z + cell.step],
        colour, { alpha: 0.94 },
      );
    }
    for (const foam of foamPoints) {
      const dx = foam.x - camera.eye[0], dz = foam.z - camera.eye[2];
      if (dx * dx + dz * dz > 460 * 460) continue;
      const pulse = 0.24 + Math.sin(state.time * 1.9 + foam.phase) * 0.16;
      scene.disc(foam.x, 0.32, foam.z, 4.6, [255, 255, 255], { alpha: pulse }, 8);
    }
    // Lava lake in the crater, bubbling and glowing.
    scene.disc(VOLCANO.x, 104.6, VOLCANO.z, 57, C(PALETTE.lava), { flat: true }, 20);
    scene.disc(VOLCANO.x, 105, VOLCANO.z, 34, C(PALETTE.lavaCore), { flat: true }, 16);
    for (let bubble = 0; bubble < 9; bubble++) {
      const a = bubble * 2.4 + state.time * 0.22;
      const r = 14 + (bubble % 4) * 11;
      scene.sphere(VOLCANO.x + Math.cos(a) * r, 105.4 + Math.sin(state.time * 2.4 + bubble * 1.8) * 0.8,
        VOLCANO.z + Math.sin(a) * r, 2.6 + (bubble % 3), C('#ffc23d'));
    }
    scene.glow(VOLCANO.x, 118, VOLCANO.z, 80, 'rgba(255,120,50,0.32)');

    // Gold route dots along the roads near the hero.
    for (const dot of routeDots) {
      const dx = dot.x - hero.x, dz = dot.z - hero.z;
      if (dx * dx + dz * dz > 540 * 540) continue;
      if (distance2D(dot.x, dot.z, camera.eye[0], camera.eye[2]) < 24) continue;
      const y = Math.max(heightAt(dot.x, dot.z), 0.3);
      const pulse = 2.3 + Math.sin(state.time * 3.4 - Math.hypot(dx, dz) * 0.045) * 0.55;
      scene.disc(dot.x, y + 0.42, dot.z, pulse, C('#ffd94d'), { glow: true, flat: true }, 9);
    }
    // Quest beacon: a column of light over the current target.
    const quest = QUEST_CHAIN[state.questIndex];
    if (quest) {
      const target = landmarkById(quest.target);
      const ty = Math.max(heightAt(target.x, target.z), 0);
      scene.quad([target.x - 3.4, ty, target.z], [target.x + 3.4, ty, target.z],
        [target.x + 3.4, ty + 86, target.z], [target.x - 3.4, ty + 86, target.z],
        C('#ffd94d'), { alpha: 0.2, glow: true, flat: true, noFog: true });
      scene.glow(target.x, ty + 14, target.z, 26, 'rgba(255,217,77,0.55)');
    }
    if (state.meteor) {
      const meteor = state.meteor;
      scene.sphere(meteor.x, meteor.y, meteor.z, 2.6, C('#ffb03d'));
      scene.glow(meteor.x, meteor.y, meteor.z, 22, 'rgba(255,160,70,0.8)');
      if (meteor.landed) {
        scene.quad([meteor.x - 2, meteor.y, meteor.z], [meteor.x + 2, meteor.y, meteor.z],
          [meteor.x + 2, meteor.y + 52, meteor.z], [meteor.x - 2, meteor.y + 52, meteor.z],
          C('#ffb03d'), { alpha: 0.24, glow: true, flat: true, noFog: true });
      }
    }

    drawDetail(scene, world.detail, camera, state.time);
    const smokeEmitters = drawProps(scene, world, camera, state.time, isNight || golden > 0.35, state.activeRunes);
    if (distance2D(camera.eye[0], camera.eye[2], 170, -70) < 1450) addCastle(scene, state.time, isNight || golden > 0.35);
    if (distance2D(camera.eye[0], camera.eye[2], 565, -135) < 1450) addLighthouse(scene, state.time, isNight);
    if (distance2D(camera.eye[0], camera.eye[2], 700, 45) < 1450) addStoneArch(scene, state.time);
    if (distance2D(camera.eye[0], camera.eye[2], 128, 38) < 620) addBridge(scene);

    // Collectible glints.
    for (const item of state.collectibles) {
      if (item.taken) continue;
      const dx = item.x - camera.eye[0], dz = item.z - camera.eye[2];
      if (dx * dx + dz * dz > 330 * 330) continue;
      const y = heightAt(item.x, item.z);
      const bob = Math.sin(state.time * 3 + item.phase) * 0.5;
      scene.sphere(item.x, y + 2.1 + bob, item.z, 0.95, C(item.colour));
      scene.glow(item.x, y + 2.1 + bob, item.z, 5.5, 'rgba(255,233,168,0.55)');
    }
    // People, wildlife, enemies, boss, vehicles and hero.
    for (const npc of state.npcs) {
      if (distance2D(npc.x, npc.z, camera.eye[0], camera.eye[2]) > 480) continue;
      addVillager(scene, npc, npc.x, npc.z, npc.yaw, state.time, npc.walking);
      if (distance2D(npc.x, npc.z, hero.x, hero.z) < 95) {
        scene.label(npc.x, heightAt(npc.x, npc.z) + 10.5, npc.z, npc.name, { size: 14, maxDepth: 240 });
      }
    }
    for (const animal of state.animals) {
      if (distance2D(animal.x, animal.z, camera.eye[0], camera.eye[2]) > 460) continue;
      addAnimal(scene, animal, state.time);
    }
    for (const enemy of state.enemies) {
      if (enemy.health <= 0) continue;
      if (distance2D(enemy.x, enemy.z, camera.eye[0], camera.eye[2]) > 620) continue;
      addEnemy(scene, enemy, state.time);
    }
    if (!state.boss.defeated || distance2D(state.boss.x, state.boss.z, hero.x, hero.z) < 200) {
      addBoss(scene, state.boss, state.time);
    }
    if (state.caravan.active) {
      addSailCart(scene, state.caravan, state.time);
      scene.label(state.caravan.x, heightAt(state.caravan.x, state.caravan.z) + 22, state.caravan.z, 'Sunspill Caravan', { size: 15, maxDepth: 420 });
    }
    addSailCart(scene, state.cart, state.time);
    addBoat(scene, state.boat, state.time);
    addHero(scene, hero, state.time);
    for (const gull of state.gulls) {
      const a = state.time * gull.speed + gull.phase;
      const gx = gull.cx + Math.cos(a) * gull.radius;
      const gz = gull.cz + Math.sin(a) * gull.radius;
      if (distance2D(gx, gz, camera.eye[0], camera.eye[2]) > 700) continue;
      addGull(scene, gx, gull.height + Math.sin(state.time * 0.9 + gull.phase) * 4, gz, a + Math.PI / 2, state.time, gull.phase);
    }
    // Landmark labels so the horizon reads at a glance.
    for (const landmark of LANDMARKS) {
      if (landmark.chart > 2) continue;
      const labelHeights = { emberhold: 86, lighthouse: 82, cindervault: 168, veyra: 186, 'stone-arch': 80 };
      const ly = Math.max(heightAt(landmark.x, landmark.z), 0) + (labelHeights[landmark.id] || 40);
      scene.label(landmark.x, ly, landmark.z, landmark.name, { size: landmark.chart === 1 ? 17 : 14, maxDepth: landmark.chart === 1 ? 1080 : 720 });
    }

    const fogScale = WEATHER_DEFS[state.weather].fogScale;
    scene.flush(ctx, camera, state.hour, fogScale);
    updateParticles(state.frozen ? 0 : 1 / 60, smokeEmitters);
    drawParticles();

    // Interface layers.
    hud.drawQuestTracker(ctx, state, width);
    hud.drawCompass(ctx, state, width);
    hud.drawMinimap(ctx, state, width);
    hud.drawVitals(ctx, state, height);
    hud.drawInventoryStrip(ctx, state, width, height);
    hud.drawBossBar(ctx, state, width);
    hud.drawToasts(ctx, state, width);
    hud.drawPrompt(ctx, state, width, height);
    hud.drawDialogue(ctx, state, width, height);
    hud.drawFishingMeter(ctx, state, width, height);
    hud.drawTradePanel(ctx, state, width, height);
    hud.drawCookPanel(ctx, state, width, height);
    if (state.showChart) hud.drawChart(ctx, state, width, height);
    if (state.showJournal) hud.drawJournal(ctx, state, width, height);
    if (state.showHelp) hud.drawHelp(ctx, width, height);
    hud.drawTitleCard(ctx, state, width, height);
    // Vignette for depth.
    const vignette = ctx.createRadialGradient(width / 2, height / 2, height * 0.52, width / 2, height / 2, width * 0.72);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(16,18,36,0.32)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }

  function drawParticles() {
    for (const p of state.particles) {
      const projected = camera.project(p.x, p.y, p.z);
      if (!projected) continue;
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = alpha * 0.92;
      ctx.fillStyle = p.colour;
      const size = clamp(p.size * projected.scale * 0.16, 1, p.smoke ? 42 : 9);
      ctx.beginPath();
      ctx.arc(projected.x, projected.y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        gold: state.gold, level: state.level, questIndex: state.questIndex,
        discovered: [...state.discovered], inventory: state.inventory,
      }));
    } catch { /* hosted pages may refuse storage; the game plays on regardless */ }
  }

  return { state, update, render, toast, save, camera };
}
