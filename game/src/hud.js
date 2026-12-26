// The warden's interface: quest tracker with route distance, health and stamina bars,
// compass ribbon, circular minimap, boss health bar, dialogue and trade panels, fishing
// meter, toasts, the parchment chart with big landmark labels, journal and help overlay.
import { PALETTE } from './config.js';
import { clamp, distance2D } from './random.js';
import { heightAt, biomeAt, ROAD_CHAINS } from './terrain.js';
import { LANDMARKS, landmarkById } from './landmarks.js';
import { QUEST_CHAIN } from './quests.js';
import { ITEMS, itemName } from './items.js';
import { ACHIEVEMENTS, achievementProgress, JOURNAL_PAGES } from './events.js';
import { FACTIONS, reputationTitle } from './npcs.js';
import { WEATHER_DEFS, formatHour } from './weather.js';

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(24,28,44,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,61,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, fraction, colour, label) {
  ctx.fillStyle = 'rgba(10,12,20,0.72)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  const filled = clamp(fraction, 0, 1) * (w - 4);
  if (filled > 2) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.roundRect(x + 2, y + 2, filled, h - 4, (h - 4) / 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.roundRect(x + 2, y + 2, filled, (h - 4) / 2, (h - 4) / 4); ctx.fill();
  }
  ctx.fillStyle = '#fff7e0';
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + h - 4);
}

export function drawQuestTracker(ctx, state, width) {
  const quest = QUEST_CHAIN[state.questIndex];
  panel(ctx, 18, 16, 392, quest ? 104 : 76);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText(quest ? `QUEST ${state.questIndex + 1}/${QUEST_CHAIN.length} — ${quest.giver.toUpperCase()}` : 'THE EMBER TIDE IS AT PEACE', 34, 40);
  ctx.fillStyle = '#fff7e0';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText(quest ? quest.title : 'Free-roam the isles, warden', 34, 66);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#e8dfc8';
  const objective = quest ? quest.objective : 'Discover landmarks, fish, cook, trade and glide';
  wrapText(ctx, objective, 34, 88, 356, 18, 2);
  if (quest) {
    const target = landmarkById(quest.target);
    const dist = Math.round(distance2D(state.hero.x, state.hero.z, target.x, target.z));
    ctx.fillStyle = '#ffd94d';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(`◆ ${dist}m`, 394, 40);
    ctx.textAlign = 'left';
  }
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return lines;
      line = word;
    } else line = trial;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
  return lines + 1;
}

export function drawVitals(ctx, state, height) {
  const x = 18, y = height - 118;
  panel(ctx, x, y, 300, 100, 0.55);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff7e0';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(`Tidewarden  Lv ${state.level}`, x + 16, y + 26);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${state.gold} gold`, x + 284, y + 26);
  ctx.textAlign = 'left';
  bar(ctx, x + 16, y + 36, 268, 17, state.health / state.maxHealth, PALETTE.healthRed, `${Math.ceil(state.health)} / ${state.maxHealth}`);
  bar(ctx, x + 16, y + 58, 268, 13, state.stamina / 100, PALETTE.staminaGreen, '');
  bar(ctx, x + 16, y + 75, 268, 11, state.xp / state.xpNext, '#c65ae8', `XP ${state.xp}/${state.xpNext}`);
}

export function drawCompass(ctx, state, width) {
  const cx = width / 2, y = 22, w = 430;
  panel(ctx, cx - w / 2, y - 12, w, 40, 0.5);
  const heading = state.cameraYaw;
  const points = [
    { label: 'N', angle: Math.PI }, { label: 'NE', angle: Math.PI * 0.75 },
    { label: 'E', angle: Math.PI / 2 }, { label: 'SE', angle: Math.PI * 0.25 },
    { label: 'S', angle: 0 }, { label: 'SW', angle: -Math.PI * 0.25 },
    { label: 'W', angle: -Math.PI / 2 }, { label: 'NW', angle: -Math.PI * 0.75 },
  ];
  ctx.textAlign = 'center';
  for (const point of points) {
    let diff = Math.atan2(Math.sin(point.angle - heading), Math.cos(point.angle - heading));
    const px = cx - diff * 150;
    if (Math.abs(px - cx) > w / 2 - 18) continue;
    ctx.fillStyle = point.label === 'N' ? '#ff7a59' : '#fff7e0';
    ctx.font = point.label.length === 1 ? '700 19px Georgia, serif' : '700 13px Georgia, serif';
    ctx.fillText(point.label, px, y + 15);
  }
  // Quest marker rides the compass ribbon.
  const quest = QUEST_CHAIN[state.questIndex];
  if (quest) {
    const target = landmarkById(quest.target);
    const bearing = Math.atan2(target.x - state.hero.x, target.z - state.hero.z);
    let diff = Math.atan2(Math.sin(bearing - heading), Math.cos(bearing - heading));
    const px = cx - clamp(diff, -1.35, 1.35) * 150;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(px, y + 24); ctx.lineTo(px - 7, y + 12); ctx.lineTo(px + 7, y + 12);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx, y - 8); ctx.lineTo(cx - 6, y - 16); ctx.lineTo(cx + 6, y - 16);
  ctx.closePath(); ctx.fill();
}

const minimapLand = [];
for (let gz = -980; gz <= 980; gz += 46) {
  for (let gx = -980; gx <= 980; gx += 46) {
    const h = heightAt(gx, gz);
    if (h > 0.4) minimapLand.push({ x: gx, z: gz, biome: biomeAt(gx, gz, h) });
  }
}
const BIOME_MAP_COLOURS = {
  beach: '#ecd9a4', meadow: '#69b455', pine: '#3e7d46', autumn: '#d97b3f', desert: '#e8c078',
  marsh: '#5d8a6a', snow: '#f4f8fc', ash: '#6a5458', crystal: '#7fd8d0', sea: '#1d5f86',
};

export function drawMinimap(ctx, state, width) {
  const radius = 86;
  const cx = width - radius - 22;
  const cy = radius + 22;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#1d5f86';
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  const scale = radius / 620;
  for (const cell of minimapLand) {
    const px = cx + (cell.x - state.hero.x) * scale;
    const py = cy + (cell.z - state.hero.z) * scale;
    if (px < cx - radius - 8 || px > cx + radius + 8 || py < cy - radius - 8 || py > cy + radius + 8) continue;
    ctx.fillStyle = BIOME_MAP_COLOURS[cell.biome];
    ctx.beginPath(); ctx.arc(px, py, 46 * scale * 0.78, 0, Math.PI * 2); ctx.fill();
  }
  // Golden road and quest target.
  ctx.strokeStyle = 'rgba(255,217,77,0.9)';
  ctx.lineWidth = 2.4;
  for (const chain of ROAD_CHAINS) {
    ctx.beginPath();
    chain.forEach(([x, z], i) => {
      const px = cx + (x - state.hero.x) * scale;
      const py = cy + (z - state.hero.z) * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  for (const landmark of LANDMARKS) {
    if (!state.discovered.has(landmark.id)) continue;
    const px = cx + (landmark.x - state.hero.x) * scale;
    const py = cy + (landmark.z - state.hero.z) * scale;
    if (Math.hypot(px - cx, py - cy) > radius - 5) continue;
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  const quest = QUEST_CHAIN[state.questIndex];
  if (quest) {
    const target = landmarkById(quest.target);
    let px = cx + (target.x - state.hero.x) * scale;
    let py = cy + (target.z - state.hero.z) * scale;
    const d = Math.hypot(px - cx, py - cy);
    if (d > radius - 14) {
      px = cx + ((px - cx) / d) * (radius - 14);
      py = cy + ((py - cy) / d) * (radius - 14);
    }
    const pulse = 6 + Math.sin(state.time * 4) * 1.6;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(px, py - pulse); ctx.lineTo(px + pulse * 0.7, py); ctx.lineTo(px, py + pulse); ctx.lineTo(px - pulse * 0.7, py);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  if (state.meteor) {
    const px = cx + (state.meteor.x - state.hero.x) * scale;
    const py = cy + (state.meteor.z - state.hero.z) * scale;
    ctx.fillStyle = '#ff8a3d';
    ctx.beginPath(); ctx.arc(clamp(px, cx - radius + 8, cx + radius - 8), clamp(py, cy - radius + 8, cy + radius - 8), 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#e8a83d'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, radius - 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,247,224,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
  // Hero arrow at the centre, turned with the camera.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.atan2(Math.sin(state.hero.yaw), -Math.cos(state.hero.yaw)) + Math.PI);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#177e7a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ff7a59';
  ctx.font = '700 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - radius + 20);
  // Clock and weather under the minimap.
  panel(ctx, cx - 86, cy + radius + 8, 172, 34, 0.5);
  ctx.fillStyle = '#fff7e0';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText(`${formatHour(state.hour)} · ${WEATHER_DEFS[state.weather].label}`, cx, cy + radius + 30);
}

export function drawInventoryStrip(ctx, state, width, height) {
  const entries = Object.entries(state.inventory).filter(([, n]) => n > 0).slice(0, 8);
  if (!entries.length) return;
  const w = entries.length * 86 + 24;
  const x = width - w - 18, y = height - 86;
  panel(ctx, x, y, w, 68, 0.52);
  entries.forEach(([id, count], i) => {
    const cx = x + 52 + i * 86;
    ctx.fillStyle = 'rgba(255,247,224,0.14)';
    ctx.beginPath(); ctx.roundRect(cx - 38, y + 8, 76, 52, 9); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.font = '700 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`×${count}`, cx, y + 32);
    ctx.fillStyle = '#fff7e0';
    ctx.font = '11px Georgia, serif';
    const name = itemName(id);
    ctx.fillText(name.length > 13 ? `${name.slice(0, 12)}…` : name, cx, y + 50);
  });
}

export function drawBossBar(ctx, state, width) {
  if (!state.bossActive || state.boss.health <= 0) return;
  const w = 540, x = width / 2 - w / 2, y = 116;
  panel(ctx, x - 14, y - 30, w + 28, 76, 0.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb03d';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('PYRRHOS, WARDEN OF CINDERVAULT', width / 2, y);
  bar(ctx, x, y + 12, w, 19, state.boss.health / state.boss.maxHealth, '#ff6a26', `${Math.ceil(state.boss.health)} / ${state.boss.maxHealth}`);
}

export function drawToasts(ctx, state, width) {
  ctx.textAlign = 'center';
  state.toasts.slice(-3).forEach((toast, i) => {
    const alpha = clamp(toast.ttl, 0, 1);
    const y = (state.bossActive ? 212 : 128) + i * 42;
    ctx.globalAlpha = alpha;
    const w = Math.min(760, ctx.measureText(toast.text).width + 90);
    panel(ctx, width / 2 - w / 2, y - 26, w, 38, 0.66);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '700 17px Georgia, serif';
    ctx.fillText(toast.text, width / 2, y);
    ctx.globalAlpha = 1;
  });
}

export function drawPrompt(ctx, state, width, height) {
  if (!state.prompt) return;
  ctx.textAlign = 'center';
  ctx.font = '700 18px Georgia, serif';
  const w = ctx.measureText(state.prompt).width + 56;
  panel(ctx, width / 2 - w / 2, height - 148, w, 42, 0.68);
  ctx.fillStyle = '#fff7e0';
  ctx.fillText(state.prompt, width / 2, height - 121);
}

export function drawDialogue(ctx, state, width, height) {
  if (!state.dialogue) return;
  const w = 720, x = width / 2 - w / 2, y = height - 238;
  panel(ctx, x, y, w, 118, 0.78);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`${state.dialogue.name} — ${state.dialogue.role}`, x + 24, y + 34);
  ctx.fillStyle = '#fff7e0';
  ctx.font = '18px Georgia, serif';
  wrapText(ctx, `“${state.dialogue.line}”`, x + 24, y + 64, w - 48, 23, 2);
  ctx.fillStyle = '#cbb98f';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(state.dialogue.shop ? 'E talk again · B trade · walk away to close' : 'E talk again · walk away to close', x + 24, y + 104);
}

export function drawTradePanel(ctx, state, width, height) {
  if (!state.trade) return;
  const w = 560, x = width / 2 - w / 2, y = 150;
  const rows = state.trade.stock.length;
  panel(ctx, x, y, w, 118 + rows * 44, 0.85);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(`${state.trade.name}'s stall`, x + 26, y + 38);
  ctx.fillStyle = '#e8dfc8';
  ctx.font = '14px Georgia, serif';
  const faction = FACTIONS[state.trade.faction];
  ctx.fillText(`${faction} reputation: ${state.reputation[state.trade.faction] || 0} (${reputationTitle(state.reputation[state.trade.faction] || 0)}) · You hold ${state.gold} gold`, x + 26, y + 62);
  state.trade.stock.forEach((id, i) => {
    const ry = y + 92 + i * 44;
    const price = state.trade.prices[id];
    ctx.fillStyle = i === state.trade.cursor ? 'rgba(255,217,77,0.22)' : 'rgba(255,247,224,0.07)';
    ctx.beginPath(); ctx.roundRect(x + 18, ry - 26, w - 36, 38, 9); ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.font = '700 17px Georgia, serif';
    ctx.fillText(itemName(id), x + 34, ry);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#cbb98f';
    ctx.fillText(ITEMS[id].blurb.slice(0, 52), x + 34, ry + 0 + 0);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd94d';
    ctx.font = '700 17px Georgia, serif';
    ctx.fillText(`${price}g`, x + w - 34, ry);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#cbb98f';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('W/S choose · E buy · B close', x + 26, y + 100 + rows * 44);
}

export function drawFishingMeter(ctx, state, width, height) {
  if (!state.fishing) return;
  const w = 520, x = width / 2 - w / 2, y = height - 210;
  panel(ctx, x - 16, y - 44, w + 32, 92, 0.72);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff7e0';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('Press R when the marker crosses the green!', width / 2, y - 16);
  ctx.fillStyle = 'rgba(10,12,20,0.8)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 26, 13); ctx.fill();
  ctx.fillStyle = '#7ed957';
  ctx.beginPath(); ctx.roundRect(x + w * 0.42, y + 3, w * 0.16, 20, 10); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.roundRect(x + w * 0.485, y + 3, w * 0.03, 20, 8); ctx.fill();
  const markerX = x + state.fishing.marker * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(markerX, y - 6); ctx.lineTo(markerX - 8, y - 18); ctx.lineTo(markerX + 8, y - 18);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(markerX - 2, y, 4, 26);
}

export function drawCookPanel(ctx, state, width, height) {
  if (!state.cooking) return;
  const w = 600, x = width / 2 - w / 2, y = 132;
  const rows = state.cooking.recipes.length;
  panel(ctx, x, y, w, 112 + rows * 42, 0.85);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb03d';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('Campfire cooking & crafting', x + 26, y + 38);
  state.cooking.recipes.forEach((recipe, i) => {
    const ry = y + 78 + i * 42;
    const canMake = recipe.canMake;
    ctx.fillStyle = i === state.cooking.cursor ? 'rgba(255,176,61,0.22)' : 'rgba(255,247,224,0.07)';
    ctx.beginPath(); ctx.roundRect(x + 18, ry - 25, w - 36, 37, 9); ctx.fill();
    ctx.fillStyle = canMake ? '#fff7e0' : '#8a8478';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(`${recipe.kind === 'cooking' ? '🍳' : '⚒'} ${recipe.name}`, x + 34, ry);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = canMake ? '#cbb98f' : '#6a6558';
    const needs = Object.entries(recipe.needs).map(([id, n]) => `${itemName(id)} ×${n}`).join(' + ');
    ctx.fillText(needs, x + 250, ry);
  });
  ctx.fillStyle = '#cbb98f';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('W/S choose · E make · C close · Q eat a meal', x + 26, y + 92 + rows * 42);
}

const chartLand = [];
for (let gz = -1020; gz <= 1020; gz += 34) {
  for (let gx = -1020; gx <= 1020; gx += 34) {
    const h = heightAt(gx, gz);
    if (h > 0.2) chartLand.push({ x: gx, z: gz, biome: biomeAt(gx, gz, h), h });
  }
}

const CHART_ICONS = {
  castle: '♜', lighthouse: '♖', volcano: '▲', peak: '△', house: '⌂', anchor: '⚓', windmill: '✳',
  arch: '∩', palm: '♣', crystal: '◆', tree: '♠', pine: '♠', shrine: '✦', bell: '♪', isle: '●',
  stall: '▣', bridge: '═', bones: '☠', banner: '⚑',
};

export function drawChart(ctx, state, width, height) {
  const margin = 54;
  const w = width - margin * 2, h = height - margin * 2;
  // Aged parchment with a torn-edge double border; the living world glows around it.
  ctx.fillStyle = 'rgba(20,24,40,0.45)';
  ctx.fillRect(0, 0, width, height);
  const gradient = ctx.createRadialGradient(width / 2, height / 2, 120, width / 2, height / 2, width * 0.62);
  gradient.addColorStop(0, '#f6e7bc');
  gradient.addColorStop(0.75, PALETTE.parchment);
  gradient.addColorStop(1, '#ddc08a');
  ctx.fillStyle = gradient;
  ctx.beginPath(); ctx.roundRect(margin, margin, w, h, 18); ctx.fill();
  ctx.strokeStyle = PALETTE.parchmentEdge; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(margin + 7, margin + 7, w - 14, h - 14, 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(122,82,48,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(margin + 17, margin + 17, w - 34, h - 34, 10); ctx.stroke();

  const mapX = margin + 46, mapY = margin + 78;
  const mapW = w - 92, mapH = h - 150;
  const scale = Math.min(mapW, mapH * 1.62) / 2140;
  const toMap = (x, z) => [width / 2 + x * scale, mapY + mapH / 2 + z * scale];
  // Sea shading and rhumb lines.
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mapX, mapY, mapW, mapH, 12); ctx.clip();
  ctx.fillStyle = '#b8d4c8';
  ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.strokeStyle = 'rgba(74,90,114,0.16)';
  ctx.lineWidth = 1;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath(); ctx.moveTo(width / 2 + i * 90, mapY); ctx.lineTo(width / 2 - i * 40, mapY + mapH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mapX, mapY + mapH / 2 + i * 62); ctx.lineTo(mapX + mapW, mapY + mapH / 2 - i * 30); ctx.stroke();
  }
  // Painted landmasses in biome colours with a soft coast shadow.
  for (const cell of chartLand) {
    const [px, py] = toMap(cell.x, cell.z);
    ctx.fillStyle = 'rgba(74,52,31,0.28)';
    ctx.beginPath(); ctx.arc(px + 2.5, py + 3, 34 * scale * 0.82, 0, Math.PI * 2); ctx.fill();
  }
  for (const cell of chartLand) {
    const [px, py] = toMap(cell.x, cell.z);
    ctx.fillStyle = BIOME_MAP_COLOURS[cell.biome];
    ctx.beginPath(); ctx.arc(px, py, 34 * scale * 0.82, 0, Math.PI * 2); ctx.fill();
  }
  // Golden road, dashed like a treasure route.
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  for (const chain of ROAD_CHAINS) {
    ctx.beginPath();
    chain.forEach(([x, z], i) => {
      const [px, py] = toMap(x, z);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();

  // Title cartouche and compass rose.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('THE EMBER TIDE ISLES', width / 2, margin + 52);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#7a5a34';
  ctx.fillText('charted by the Tidewarden · gold dashes mark the golden road · M to close', width / 2, margin + 74);
  const roseX = margin + w - 92, roseY = margin + 118;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const long = i % 2 === 0;
    ctx.fillStyle = i === 0 ? '#b83a4a' : '#7a5a34';
    ctx.beginPath();
    ctx.moveTo(roseX + Math.sin(a) * (long ? 42 : 26), roseY - Math.cos(a) * (long ? 42 : 26));
    ctx.lineTo(roseX + Math.sin(a + 0.32) * 9, roseY - Math.cos(a + 0.32) * 9);
    ctx.lineTo(roseX + Math.sin(a - 0.32) * 9, roseY - Math.cos(a - 0.32) * 9);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('N', roseX, roseY - 50);

  // Landmark icons with big readable labels; undiscovered places stay as faint rumours.
  for (const landmark of LANDMARKS) {
    const [px, py] = toMap(landmark.x, landmark.z);
    const discovered = state.discovered.has(landmark.id);
    const quest = QUEST_CHAIN[state.questIndex];
    const isTarget = quest && quest.target === landmark.id;
    ctx.globalAlpha = discovered || landmark.chart === 1 ? 1 : 0.45;
    ctx.fillStyle = isTarget ? '#b8860b' : '#4a341f';
    ctx.font = `${landmark.chart === 1 ? 25 : 19}px Georgia, serif`;
    ctx.fillText(CHART_ICONS[landmark.icon] || '●', px, py + 7);
    if (isTarget) {
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(px, py, 17 + Math.sin(state.time * 4) * 2.5, 0, Math.PI * 2); ctx.stroke();
    }
    if (landmark.chart <= 2) {
      ctx.font = landmark.chart === 1 ? '700 19px Georgia, serif' : '700 15px Georgia, serif';
      const label = landmark.name;
      const labelOffsets = { gullharbor: [-34, 0], 'crystal-cove': [26, 0], pinewatch: [-30, 0], 'shrine-ember': [36, 0], 'shrine-frost': [0, 16], lanternwick: [0, 4] };
      const [labelDx, labelDy] = labelOffsets[landmark.id] || [0, 0];
      const labelW = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(246,231,188,0.82)';
      ctx.beginPath(); ctx.roundRect(px + labelDx - labelW / 2 - 6, py + labelDy + 12, labelW + 12, landmark.chart === 1 ? 25 : 21, 6); ctx.fill();
      ctx.fillStyle = '#4a341f';
      ctx.fillText(label, px + labelDx, py + labelDy + (landmark.chart === 1 ? 31 : 27));
    }
    ctx.globalAlpha = 1;
  }
  // Hero marker and legend.
  const [hx, hy] = toMap(state.hero.x, state.hero.z);
  ctx.fillStyle = '#b83a4a';
  ctx.beginPath();
  ctx.moveTo(hx, hy - 13); ctx.lineTo(hx + 9, hy + 8); ctx.lineTo(hx, hy + 3); ctx.lineTo(hx - 9, hy + 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff7e0'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(`Discovered ${state.discovered.size} / ${LANDMARKS.length} landmarks`, margin + 42, margin + h - 30);
  ctx.textAlign = 'right';
  ctx.fillText('♜ castle   ♖ lighthouse   ▲ volcano   ✦ shrine   ⚓ harbor', margin + w - 42, margin + h - 30);
  ctx.textAlign = 'center';
}

export function drawJournal(ctx, state, width, height) {
  const w = 780, h = height - 110, x = width / 2 - w / 2, y = 55;
  panel(ctx, x, y, w, h, 0.9);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText("Warden's Journal", x + 30, y + 44);
  ctx.fillStyle = '#e8dfc8';
  ctx.font = 'italic 15px Georgia, serif';
  wrapText(ctx, JOURNAL_PAGES[Math.min(state.questIndex, JOURNAL_PAGES.length - 1)], x + 30, y + 74, w - 60, 20, 2);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('Achievements', x + 30, y + 132);
  ACHIEVEMENTS.forEach((achievement, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const ax = x + 30 + col * (w / 2 - 18);
    const ay = y + 162 + row * 44;
    const progress = Math.min(achievementProgress(state, achievement.id), achievement.goal);
    const done = state.achievements.has(achievement.id);
    ctx.fillStyle = done ? '#ffd94d' : '#8a8478';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(`${done ? '★' : '☆'} ${achievement.name}`, ax, ay);
    ctx.fillStyle = done ? '#e8dfc8' : '#a89f8c';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(`${achievement.detail}  (${progress}/${achievement.goal})`, ax + 22, ay + 18);
  });
  const quest = QUEST_CHAIN[state.questIndex];
  ctx.fillStyle = '#ffd94d';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('Current quest', x + 30, y + h - 86);
  ctx.fillStyle = '#fff7e0';
  ctx.font = '16px Georgia, serif';
  if (quest) wrapText(ctx, `${quest.title}: ${quest.detail}`, x + 30, y + h - 60, w - 60, 21, 3);
  else ctx.fillText('The isles are at peace. The journal remains open.', x + 30, y + h - 60);
  ctx.fillStyle = '#cbb98f';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('J to close', x + 30, y + h - 18);
}

export function drawHelp(ctx, width, height) {
  const w = 640, x = width / 2 - w / 2, y = 84;
  panel(ctx, x, y, w, 520, 0.9);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText('How to warden', x + 30, y + 46);
  const lines = [
    ['W A S D', 'Walk the isles (Shift to sprint)'],
    ['Mouse drag / wheel', 'Orbit and zoom the camera'],
    ['Space', 'Jump — hold in the air to glide from heights'],
    ['F', 'Swing your sword'],
    ['E', 'Talk, drive the sail-cart, sail the boat, gather'],
    ['R', 'Fish near water; press again in the green'],
    ['C', 'Cook and craft at a lit campfire'],
    ['Q', 'Eat a meal or drink a potion'],
    ['B', 'Trade with a nearby merchant'],
    ['V', 'Whistle the sail-cart to you'],
    ['1 2 3', 'Answer a shrine\'s rune order'],
    ['M / J / H', 'Parchment chart / journal / this help'],
  ];
  lines.forEach(([key, action], i) => {
    const ly = y + 92 + i * 34;
    ctx.fillStyle = '#ffd94d';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(key, x + 30, ly);
    ctx.fillStyle = '#fff7e0';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(action, x + 220, ly);
  });
}

export function drawTitleCard(ctx, state, width, height) {
  if (state.titleTtl <= 0) return;
  const alpha = clamp(state.titleTtl, 0, 1);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,24,40,0.35)';
  ctx.fillRect(0, height * 0.3, width, 150);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('TIDEWARDEN', width / 2, height * 0.3 + 72);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillStyle = '#fff7e0';
  ctx.fillText('Isles of the Ember Tide — walk, sail, glide, fish, cook, trade, quest', width / 2, height * 0.3 + 114);
  ctx.globalAlpha = 1;
}
