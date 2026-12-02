// Sunpatch Garden — everything the player sees: the beds, the plants at every
// growth stage, the watering can in hand, the seed and harvest inventories,
// the season calendar, and the toolbar. All art is drawn with canvas shapes.

import { CROPS, cropById, growthStage } from './crops.js';
import { DAYS_PER_SEASON, SEASONS, YEAR_DAYS, seasonOf, seasonBonusText } from './seasons.js';
import { GOAL_COINS, PLOT_COLS, PLOT_ROWS, isRipe, totalHarvestCount, totalSeedCount } from './state.js';

export const W = 1280;
export const H = 720;

// ---- layout: beds, plots, panels (shared with input.js via hitRegions) ----
const BED_X = 36;
const BED_Y = 92;
const BED_W = 390;
const BED_H = 218;
const BED_GAP = 12;
const PLOT_W = 118;
const PLOT_H = 96;
const PLOT_GAP = 10;
const PAD = 8;

export function plotRect(col, row) {
  const bed = Math.floor(row / 2) * 2 + Math.floor(col / 3);
  const bx = BED_X + (bed % 2) * (BED_W + BED_GAP);
  const by = BED_Y + Math.floor(bed / 2) * (BED_H + BED_GAP);
  const lx = col % 3;
  const ly = row % 2;
  return {
    x: bx + PAD + lx * (PLOT_W + PLOT_GAP),
    y: by + PAD + ly * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

const PANEL_X = 856;
const PANEL_W = 408;
const CAL_Y = 72;
const CAL_H = 164;
const SEED_Y = 244;
const SEED_H = 206;
const HARV_Y = 458;
const HARV_H = 102;
const TOOL_Y = 568;
const TOOL_H = 132;
export const END_DAY = { x: 36, y: 596, w: 240, h: 64 };
export const MUTE_BTN = { x: 1170, y: 10, w: 94, h: 36 };

export function hitRegions(state) {
  const regions = { plots: [], seedRows: [], tools: [], endDay: END_DAY, mute: MUTE_BTN };
  for (let row = 0; row < PLOT_ROWS; row++) {
    for (let col = 0; col < PLOT_COLS; col++) {
      regions.plots.push({ ...plotRect(col, row), index: row * PLOT_COLS + col });
    }
  }
  CROPS.forEach((crop, i) => {
    regions.seedRows.push({
      x: PANEL_X + 10,
      y: SEED_Y + 34 + i * 26,
      w: PANEL_W - 20,
      h: 24,
      cropId: crop.id,
    });
  });
  const tools = ['seed', 'water', 'harvest', 'shovel'];
  tools.forEach((tool, i) => {
    regions.tools.push({
      x: PANEL_X + 10 + i * 100,
      y: TOOL_Y + 34,
      w: 92,
      h: 62,
      tool,
    });
  });
  return regions;
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function pickRegion(state, x, y) {
  const regions = hitRegions(state);
  for (const p of regions.plots) if (inRect(x, y, p)) return { kind: 'plot', index: p.index };
  for (const s of regions.seedRows) if (inRect(x, y, s)) return { kind: 'seed', cropId: s.cropId };
  for (const t of regions.tools) if (inRect(x, y, t)) return { kind: 'tool', tool: t.tool };
  if (inRect(x, y, regions.endDay)) return { kind: 'endDay' };
  if (inRect(x, y, regions.mute)) return { kind: 'mute' };
  return null;
}

// ---- small drawing helpers ----
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- the watering can, drawn "in hand" at the cursor and in the toolbar ----
export function drawWateringCan(ctx, x, y, scale, tilt = -0.25) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // body
  ctx.fillStyle = '#5b8c5a';
  rr(ctx, -16, -12, 32, 26, 7);
  ctx.fill();
  ctx.fillStyle = '#6fae6d';
  rr(ctx, -16, -12, 32, 10, 7);
  ctx.fill();
  // spout
  ctx.strokeStyle = '#4a7a49';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(30, -14);
  ctx.stroke();
  // rose (sprinkler head)
  ctx.fillStyle = '#3e6b3d';
  circle(ctx, 32, -16, 5);
  // handle
  ctx.strokeStyle = '#4a7a49';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 1, 11, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  // shine
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ellipse(ctx, -6, -6, 7, 3);
  ctx.restore();
}

function drawDroplets(ctx, x, y, t) {
  ctx.fillStyle = '#7ec8f7';
  for (let i = 0; i < 3; i++) {
    const dy = ((t * 0.09 + i * 13) % 26);
    circle(ctx, x + 30 + i * 7 - 7, y + 4 + dy, 2.4);
  }
}

// ---- plants, one shape per crop, four visible stages ----
function drawPlant(ctx, crop, stage, cx, baseY, t, thirsty) {
  const droop = thirsty ? 0.35 : 0;
  const sway = Math.sin(t / 900 + cx) * 2 * (stage >= 2 ? 1 : 0.4);
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 0) {
    // seeds: three dots in the soil
    ctx.fillStyle = '#5a3a22';
    circle(ctx, -12, -4, 3);
    circle(ctx, 2, -7, 3);
    circle(ctx, 13, -3, 3);
    ctx.restore();
    return;
  }
  // stem
  ctx.strokeStyle = crop.leafColour;
  ctx.lineWidth = stage === 1 ? 3 : 5;
  ctx.lineCap = 'round';
  const h = stage === 1 ? 16 : stage === 2 ? 30 : 40;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -h * 0.6, droop * 22, -h);
  ctx.stroke();
  // leaves
  leaf(ctx, -2, -h * 0.45, 18, Math.PI + 0.5 + droop, crop.leafColour);
  leaf(ctx, 2, -h * 0.6, 18, -0.5 - droop, crop.leafColour);
  if (stage >= 2) leaf(ctx, 0, -h * 0.8, 16, Math.PI - 0.9, crop.leafColour);

  const topX = droop * 22;
  const topY = -h;
  if (stage === 2) {
    // a bud: the promise of the crop
    ctx.fillStyle = crop.fruitColour;
    circle(ctx, topX, topY - 4, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    circle(ctx, topX - 2, topY - 6, 1.6);
  }
  if (stage === 3) {
    if (crop.shape === 'flower') {
      ctx.fillStyle = crop.fruitColour;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ellipse(ctx, topX + Math.cos(a) * 10, topY - 8 + Math.sin(a) * 10, 7, 5);
      }
      ctx.fillStyle = '#e8890c';
      circle(ctx, topX, topY - 8, 6);
    } else if (crop.shape === 'vine') {
      ctx.strokeStyle = crop.leafColour;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.5);
      ctx.quadraticCurveTo(18, -h * 0.9, 8, -h - 18);
      ctx.stroke();
      ctx.fillStyle = crop.fruitColour;
      ellipse(ctx, 12, -h - 12, 5, 9);
      ellipse(ctx, 2, -h - 22, 5, 9);
      ellipse(ctx, 18, -h - 26, 5, 9);
    } else if (crop.shape === 'bush') {
      ctx.fillStyle = crop.leafColour;
      circle(ctx, -12, -h - 2, 13);
      circle(ctx, 10, -h - 4, 14);
      circle(ctx, 0, -h - 12, 13);
      ctx.fillStyle = crop.fruitColour;
      circle(ctx, -12, -h - 4, 5.5);
      circle(ctx, 10, -h - 6, 5.5);
      circle(ctx, 1, -h - 14, 5.5);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      circle(ctx, -14, -h - 6, 1.8);
      circle(ctx, 8, -h - 8, 1.8);
    } else if (crop.shape === 'root') {
      leaf(ctx, -6, -h * 0.7, 22, Math.PI + 0.4, crop.leafColour);
      leaf(ctx, 6, -h * 0.7, 22, -0.4, crop.leafColour);
      leaf(ctx, 0, -h, 20, -Math.PI / 2 + 0.2, crop.leafColour);
      ctx.fillStyle = crop.fruitColour;
      ellipse(ctx, -8, -2, 7, 5);
      ellipse(ctx, 9, -2, 7, 5);
    } else if (crop.shape === 'melon') {
      ctx.fillStyle = crop.leafColour;
      ellipse(ctx, -16, -h * 0.4, 16, 9);
      ellipse(ctx, 16, -h * 0.5, 16, 9);
      ctx.fillStyle = crop.fruitColour;
      circle(ctx, 4, -8, 13);
      ctx.strokeStyle = '#5a8f4a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(4, -8, 13, -2.4, -0.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4, -8, 13, 0.6, 2.4);
      ctx.stroke();
    } else if (crop.shape === 'berry') {
      ctx.fillStyle = crop.leafColour;
      circle(ctx, -10, -h - 2, 12);
      circle(ctx, 10, -h - 2, 12);
      circle(ctx, 0, -h - 10, 12);
      ctx.fillStyle = crop.fruitColour;
      circle(ctx, -11, -h - 2, 4);
      circle(ctx, 9, -h - 4, 4);
      circle(ctx, 0, -h - 12, 4);
      circle(ctx, -2, -h + 2, 4);
    }
  }
  ctx.restore();
}

// ---- the whole frame ----
export function drawGame(ctx, state, t) {
  const season = SEASONS[seasonOf(Math.min(state.day, YEAR_DAYS))];
  // sky / grass backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.12, '#eaf7d8');
  sky.addColorStop(0.13, season.grass);
  sky.addColorStop(1, shade(season.grass, -18));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  drawTopBar(ctx, state, season);
  drawBeds(ctx, state, t);
  drawCalendar(ctx, state);
  drawSeedShop(ctx, state);
  drawHarvestPanel(ctx, state);
  drawTools(ctx, state);
  drawBottomBar(ctx, state);
  drawParticles(ctx, state, t);
  if (state.tool === 'water' && state.mouse.x >= 0) {
    drawWateringCan(ctx, state.mouse.x - 6, state.mouse.y - 14, 1.15);
    drawDroplets(ctx, state.mouse.x - 6, state.mouse.y - 14, t);
  }
  if (state.over) drawGameOver(ctx, state);
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

function drawTopBar(ctx, state, season) {
  ctx.fillStyle = '#5d4030';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#7b5a44';
  ctx.fillRect(0, 52, W, 4);
  // title + little sun
  ctx.fillStyle = '#ffd23f';
  circle(ctx, 36, 28, 13);
  ctx.fillStyle = '#e8890c';
  circle(ctx, 36, 28, 6);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Sunpatch Garden', 58, 29);
  // coins
  ctx.fillStyle = '#ffd23f';
  circle(ctx, 330, 28, 11);
  ctx.fillStyle = '#8a6d00';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('¢', 330, 29);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${state.coins} coins`, 348, 29);
  // day + season
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Day ${Math.min(state.day, YEAR_DAYS)} of ${YEAR_DAYS}  ·  ${season.name}`, 660, 24);
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`Harvest earnings ${state.earned} / ${GOAL_COINS} coins — goal ${GOAL_COINS}`, 660, 44);
  // sound toggle
  ctx.fillStyle = state.muted ? '#8a6d5a' : '#6fae6d';
  rr(ctx, MUTE_BTN.x, MUTE_BTN.y, MUTE_BTN.w, MUTE_BTN.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.muted ? 'Sound: off' : 'Sound: on', MUTE_BTN.x + MUTE_BTN.w / 2, MUTE_BTN.y + 19);
}

function drawBeds(ctx, state, t) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (let bed = 0; bed < 4; bed++) {
    const bx = BED_X + (bed % 2) * (BED_W + BED_GAP);
    const by = BED_Y + Math.floor(bed / 2) * (BED_H + BED_GAP);
    ctx.fillStyle = '#6d4c2f';
    rr(ctx, bx, by, BED_W, BED_H, 12);
    ctx.fill();
    ctx.fillStyle = '#8a6a45';
    rr(ctx, bx + 4, by + 4, BED_W - 8, BED_H - 8, 9);
    ctx.fill();
  }
  state.plots.forEach((plot, i) => {
    const col = i % PLOT_COLS;
    const row = Math.floor(i / PLOT_COLS);
    const r = plotRect(col, row);
    const hover = state.hoverPlot === i;
    // soil: darker when wet
    ctx.fillStyle = plot.moisture > 0 ? '#5e3d24' : '#8a5a3b';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = plot.moisture > 0 ? '#6f4a2e' : '#9c6b47';
    rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 6);
    ctx.fill();
    if (hover) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
      ctx.stroke();
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const stage = growthStage(crop, plot.growth);
      drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 12, t, plot.thirsty);
      if (stage === 3) {
        // ripe: golden glow so the player can spot it at a glance
        ctx.strokeStyle = 'rgba(255,210,63,0.9)';
        ctx.lineWidth = 2;
        rr(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 7);
        ctx.stroke();
        ctx.fillStyle = '#ffd23f';
        ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RIPE!', r.x + r.w / 2, r.y + 16);
      }
      if (plot.thirsty && stage < 3) {
        ctx.fillStyle = '#ff8c42';
        ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('thirsty!', r.x + r.w - 8, r.y + 16);
      }
      // moisture pips
      for (let m = 0; m < 2; m++) {
        ctx.fillStyle = m < plot.moisture ? '#7ec8f7' : 'rgba(255,255,255,0.25)';
        circle(ctx, r.x + 14 + m * 14, r.y + r.h - 12, 5);
      }
    } else {
      // empty tilled soil: faint furrows
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f++) {
        ctx.beginPath();
        ctx.moveTo(r.x + 12, r.y + f * 22);
        ctx.lineTo(r.x + r.w - 12, r.y + f * 22);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty', r.x + r.w / 2, r.y + r.h / 2 + 5);
    }
  });
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(255,251,240,0.96)';
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = '#5d4030';
  ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, x + 12, y + 22);
}

function drawCalendar(ctx, state) {
  panel(ctx, PANEL_X, CAL_Y, PANEL_W, CAL_H, `Season calendar — Day ${Math.min(state.day, YEAR_DAYS)} of ${YEAR_DAYS}`);
  const cell = 30;
  const x0 = PANEL_X + 78;
  const y0 = CAL_Y + 32;
  SEASONS.forEach((s, si) => {
    ctx.fillStyle = '#5d4030';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(s.name, PANEL_X + 12, y0 + si * 30 + 20);
    for (let d = 1; d <= DAYS_PER_SEASON; d++) {
      const dayNum = si * DAYS_PER_SEASON + d;
      const x = x0 + (d - 1) * (cell + 2);
      const y = y0 + si * 30;
      const isToday = dayNum === Math.min(state.day, YEAR_DAYS);
      const isPast = dayNum < state.day;
      ctx.fillStyle = isToday ? '#ffd23f' : isPast ? s.accent : '#fff';
      rr(ctx, x, y, cell, 26, 5);
      ctx.fill();
      ctx.strokeStyle = isToday ? '#b8860b' : '#cbbd9a';
      ctx.lineWidth = isToday ? 2.5 : 1;
      rr(ctx, x, y, cell, 26, 5);
      ctx.stroke();
      ctx.fillStyle = isPast || isToday ? '#4a3226' : '#8a7a5a';
      ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(d), x + cell / 2, y + 18);
    }
  });
  ctx.fillStyle = '#6b5a44';
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Gold = today. Crops grow fastest in their own season.', PANEL_X + 12, CAL_Y + CAL_H - 8);
}

function drawSeedShop(ctx, state) {
  panel(ctx, PANEL_X, SEED_Y, PANEL_W, SEED_H, `Seed inventory — ${totalSeedCount(state)} seeds in your pocket`);
  ctx.textAlign = 'left';
  CROPS.forEach((crop, i) => {
    const y = SEED_Y + 34 + i * 26;
    const selected = state.selectedCrop === crop.id;
    if (selected) {
      ctx.fillStyle = '#fff0b3';
      rr(ctx, PANEL_X + 8, y - 2, PANEL_W - 16, 24, 6);
      ctx.fill();
      ctx.strokeStyle = '#d9a400';
      ctx.lineWidth = 1.5;
      rr(ctx, PANEL_X + 8, y - 2, PANEL_W - 16, 24, 6);
      ctx.stroke();
    }
    ctx.fillStyle = crop.colour;
    circle(ctx, PANEL_X + 24, y + 10, 7);
    ctx.fillStyle = '#4a3226';
    ctx.font = `${selected ? 'bold ' : ''}14px "Trebuchet MS", Verdana, sans-serif`;
    ctx.fillText(crop.name, PANEL_X + 38, y + 15);
    ctx.fillStyle = '#6b5a44';
    ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
    const tag = seasonBonusText(crop, Math.min(state.day, YEAR_DAYS));
    ctx.fillText(`${crop.days}d · ${tag}`, PANEL_X + 168, y + 15);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#4a3226';
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`×${state.seeds[crop.id] ?? 0}`, PANEL_X + PANEL_W - 92, y + 15);
    ctx.fillStyle = '#8a6d00';
    ctx.fillText(`buy ${crop.seedCost}¢`, PANEL_X + PANEL_W - 14, y + 15);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#6b5a44';
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Click a seed to buy one and select it. Click a bed to plant.', PANEL_X + 12, SEED_Y + SEED_H - 8);
}

function drawHarvestPanel(ctx, state) {
  panel(ctx, PANEL_X, HARV_Y, PANEL_W, HARV_H, `Harvest basket — ${totalHarvestCount(state)} picked so far`);
  const picked = CROPS.filter((c) => (state.harvest[c.id] ?? 0) > 0);
  ctx.textAlign = 'left';
  if (picked.length === 0) {
    ctx.fillStyle = '#8a7a5a';
    ctx.font = 'italic 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Nothing harvested yet — ripe crops glow gold.', PANEL_X + 12, HARV_Y + 52);
    ctx.fillText('Pick them with the Harvest Basket tool.', PANEL_X + 12, HARV_Y + 74);
  } else {
    // Picked crops flow left to right and wrap to a second line if needed,
    // so a big harvest never runs off the panel's edge.
    let x = PANEL_X + 14;
    let y = HARV_Y + 52;
    picked.forEach((crop) => {
      const label = `${crop.name} ×${state.harvest[crop.id]}`;
      ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
      const w = 22 + ctx.measureText(label).width + 18;
      if (x + w > PANEL_X + PANEL_W - 12 && x > PANEL_X + 14) {
        x = PANEL_X + 14;
        y += 22;
      }
      ctx.fillStyle = crop.fruitColour;
      circle(ctx, x + 8, y, 9);
      ctx.fillStyle = '#4a3226';
      ctx.fillText(label, x + 22, y + 4);
      x += w;
    });
    ctx.fillStyle = '#6b5a44';
    ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`Sold for ${state.earned} coins in total.`, PANEL_X + 12, HARV_Y + HARV_H - 10);
  }
}

function drawTools(ctx, state) {
  panel(ctx, PANEL_X, TOOL_Y, PANEL_W, TOOL_H, 'Tools — click or press 1–4');
  const tools = [
    { id: 'seed', label: 'Seeds', key: '1' },
    { id: 'water', label: 'Watering can', key: '2' },
    { id: 'harvest', label: 'Harvest', key: '3' },
    { id: 'shovel', label: 'Shovel', key: '4' },
  ];
  tools.forEach((t, i) => {
    const x = PANEL_X + 10 + i * 100;
    const y = TOOL_Y + 34;
    const selected = state.tool === t.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#f3ead2';
    rr(ctx, x, y, 92, 62, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? '#d9a400' : '#cbbd9a';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    rr(ctx, x, y, 92, 62, 9);
    ctx.stroke();
    if (t.id === 'water') drawWateringCan(ctx, x + 46, y + 24, 0.85);
    else if (t.id === 'seed') {
      ctx.fillStyle = '#8a6a45';
      rr(ctx, x + 32, y + 10, 28, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#f7c948';
      circle(ctx, x + 40, y + 18, 3);
      circle(ctx, x + 48, y + 24, 3);
      circle(ctx, x + 54, y + 16, 3);
    } else if (t.id === 'harvest') {
      ctx.fillStyle = '#b5763a';
      ctx.beginPath();
      ctx.moveTo(x + 28, y + 14);
      ctx.lineTo(x + 64, y + 14);
      ctx.lineTo(x + 58, y + 34);
      ctx.lineTo(x + 34, y + 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e4572e';
      circle(ctx, x + 40, y + 12, 5);
      circle(ctx, x + 52, y + 10, 5);
      ctx.fillStyle = '#7fb069';
      circle(ctx, x + 46, y + 8, 4);
    } else {
      ctx.strokeStyle = '#7a6a55';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 32, y + 34);
      ctx.lineTo(x + 56, y + 12);
      ctx.stroke();
      ctx.fillStyle = '#9aa0a6';
      ctx.beginPath();
      ctx.moveTo(x + 56, y + 10);
      ctx.lineTo(x + 66, y + 20);
      ctx.lineTo(x + 58, y + 28);
      ctx.lineTo(x + 50, y + 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#4a3226';
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${t.label} (${t.key})`, x + 46, y + 52);
  });
  ctx.fillStyle = '#6b5a44';
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Watering can in hand: click a bed to water it.', PANEL_X + 12, TOOL_Y + TOOL_H - 8);
}

function drawBottomBar(ctx, state) {
  // toast / message line (measure with the toast font, not the previous one)
  const now = performance.now();
  if (state.toast && now < state.toastUntil) {
    ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(93,64,48,0.92)';
    const tw = Math.min(780, ctx.measureText(state.toast).width + 28);
    rr(ctx, 36, 552, tw, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.textAlign = 'left';
    ctx.fillText(state.toast, 50, 572);
  }
  // End Day button
  const r = END_DAY;
  ctx.fillStyle = state.over ? '#9a8a76' : '#e4572e';
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a2f16';
  ctx.lineWidth = 2;
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.over ? 'Year over' : 'End Day  ⏎', r.x + r.w / 2, r.y + 40);
  // goal progress
  const px = 300;
  const pw = 528;
  const py = 612;
  ctx.fillStyle = 'rgba(255,251,240,0.9)';
  rr(ctx, px, py, pw, 34, 9);
  ctx.fill();
  const frac = Math.min(1, state.earned / GOAL_COINS);
  ctx.fillStyle = '#ffd23f';
  rr(ctx, px + 4, py + 4, (pw - 8) * frac, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#4a3226';
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Goal: earn ${GOAL_COINS} coins before winter ends — ${state.earned} so far`, px + pw / 2, py + 22);
  // counters
  ctx.fillStyle = '#fff3d6';
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Planted ${state.planted} · Watered ${state.watered} · Harvested ${state.harvested}`, 36, 690);
  ctx.textAlign = 'right';
  ctx.fillText('Sunpatch Garden — an original game', 828, 690);
}

function drawParticles(ctx, state, t) {
  const now = t / 1000;
  state.drops = state.drops.filter((d) => {
    d.life -= 0.016;
    d.y += d.vy * 0.016;
    if (d.life <= 0) return false;
    ctx.fillStyle = `rgba(126,200,247,${Math.min(1, d.life * 2)})`;
    circle(ctx, d.x, d.y, 3);
    return true;
  });
  state.sparkles = state.sparkles.filter((s) => {
    s.life -= 0.016;
    s.y += s.vy * 0.016;
    if (s.life <= 0) return false;
    ctx.fillStyle = s.colour;
    ctx.globalAlpha = Math.min(1, s.life * 2);
    circle(ctx, s.x, s.y, 3.5);
    ctx.globalAlpha = 1;
    return true;
  });
  void now;
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(30,25,15,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8e6';
  rr(ctx, 340, 180, 600, 330, 18);
  ctx.fill();
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 3;
  rr(ctx, 340, 180, 600, 330, 18);
  ctx.stroke();
  ctx.fillStyle = '#5d4030';
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('The year is over!', 640, 240);
  const won = state.earned >= GOAL_COINS;
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = won ? '#2e7d32' : '#8a5a2e';
  ctx.fillText(
    won
      ? `You did it — ${state.earned} coins earned, goal ${GOAL_COINS} reached!`
      : `You earned ${state.earned} of ${GOAL_COINS} coins. The garden rests now.`,
    640, 286,
  );
  ctx.fillStyle = '#4a3226';
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Harvests: ${state.harvested}  ·  Planted: ${state.planted}  ·  Watered: ${state.watered}`, 640, 330);
  ctx.fillText(`Days played: ${YEAR_DAYS} across Spring, Summer, Autumn and Winter.`, 640, 360);
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#e4572e';
  ctx.fillText('Press R to plant a new year', 640, 420);
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#6b5a44';
  ctx.fillText('Thank you for playing Sunpatch Garden.', 640, 460);
}
