// Sunpatch Garden — game state and the rules that move it: planting, watering,
// harvesting, buying seed, and ending the day. Soil moisture carries between
// days, so watering today still helps tomorrow.

import { CROPS, cropById, growthStage } from './crops.js';
import { SEASONS, YEAR_DAYS, growthRate, seasonOf } from './seasons.js';

export const PLOT_COLS = 6;
export const PLOT_ROWS = 4;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;
export const START_COINS = 40;
export const GOAL_COINS = 300;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createState(seed = 1) {
  const state = {
    seed,
    rng: mulberry32(seed),
    day: 1,
    coins: START_COINS,
    earned: 0, // coins earned from harvests (the score)
    harvested: 0, // crops picked in total
    planted: 0,
    watered: 0,
    tool: 'seed', // 'seed' | 'water' | 'harvest' | 'shovel'
    selectedCrop: 'sunpetal',
    seeds: { sunpetal: 3, cloudcarrot: 2, moonbean: 1, embertomato: 0, dewberry: 0, starmelon: 0 },
    harvest: {}, // crop id -> count picked
    plots: [],
    toast: 'Welcome to Sunpatch Garden! Plant a seed to begin.',
    toastUntil: 0,
    over: false,
    muted: false,
    hoverPlot: -1,
    mouse: { x: -1, y: -1 },
    drops: [], // watering splash particles
    sparkles: [], // harvest sparkles
    dayLog: [],
  };
  for (let i = 0; i < PLOT_COUNT; i++) {
    state.plots.push({ crop: null, growth: 0, moisture: 0, thirsty: false });
  }
  return state;
}

export function say(state, text, ms = 2600) {
  state.toast = text;
  state.toastUntil = performance.now() + ms;
}

export function isRipe(plot) {
  if (!plot.crop) return false;
  return growthStage(cropById(plot.crop), plot.growth) === 3;
}

export function plantPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.crop) return false;
  const crop = cropById(state.selectedCrop);
  if (!crop) return false;
  if ((state.seeds[crop.id] ?? 0) <= 0) {
    say(state, `No ${crop.name} seeds left — buy more in the seed shop.`);
    return false;
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.moisture = 0;
  plot.thirsty = false;
  state.planted += 1;
  say(state, `Planted ${crop.name}. Water it so it can grow!`);
  return true;
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return false;
  if (plot.moisture >= 2) {
    say(state, 'This soil is soaked already.');
    return false;
  }
  plot.moisture = 2;
  plot.thirsty = false;
  state.watered += 1;
  // Splash particles for the watering can.
  for (let i = 0; i < 10; i++) {
    state.drops.push({
      x: state.mouse.x + (state.rng() - 0.5) * 46,
      y: state.mouse.y + (state.rng() - 0.5) * 20,
      vy: 60 + state.rng() * 80,
      life: 0.5 + state.rng() * 0.3,
    });
  }
  if (plot.crop) say(state, `Watered the ${cropById(plot.crop).name}.`);
  return true;
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop) return false;
  if (!isRipe(plot)) {
    const crop = cropById(plot.crop);
    say(state, `${crop.name} is not ripe yet — give it water and time.`);
    return false;
  }
  const crop = cropById(plot.crop);
  state.coins += crop.sell;
  state.earned += crop.sell;
  state.harvested += 1;
  state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + 1;
  for (let i = 0; i < 12; i++) {
    state.sparkles.push({
      x: state.mouse.x + (state.rng() - 0.5) * 70,
      y: state.mouse.y + (state.rng() - 0.5) * 50,
      vy: -40 - state.rng() * 60,
      life: 0.7 + state.rng() * 0.4,
      colour: crop.fruitColour,
    });
  }
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 0;
  say(state, `Harvested ${crop.name} for ${crop.sell} coins!`);
  return true;
}

export function clearPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop) return false;
  const crop = cropById(plot.crop);
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 0;
  say(state, `Cleared the ${crop.name} plant.`);
  return true;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seedCost) {
    say(state, `Not enough coins for ${crop.name} seeds (${crop.seedCost} coins).`);
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[crop.id] = (state.seeds[crop.id] ?? 0) + 1;
  state.selectedCrop = crop.id;
  state.tool = 'seed';
  say(state, `Bought a ${crop.name} seed for ${crop.seedCost} coins.`);
  return true;
}

// End the day: watered crops grow, soil dries one step, the calendar moves.
export function endDay(state) {
  if (state.over) return;
  let grown = 0;
  let ripened = 0;
  for (const plot of state.plots) {
    if (!plot.crop) {
      plot.moisture = Math.max(0, plot.moisture - 1);
      continue;
    }
    const crop = cropById(plot.crop);
    const wasRipe = isRipe(plot);
    if (plot.moisture > 0) {
      plot.growth += growthRate(crop, state.day);
      plot.thirsty = false;
      grown += 1;
    } else {
      plot.thirsty = true;
    }
    plot.moisture = Math.max(0, plot.moisture - 1);
    if (!wasRipe && isRipe(plot)) ripened += 1;
  }
  state.day += 1;
  let note = `Day ${state.day - 1} done: ${grown} crops grew`;
  if (ripened > 0) note += `, ${ripened} ripened`;
  note += '.';
  if (state.day > YEAR_DAYS) {
    state.over = true;
    note = `The year is over! You earned ${state.earned} coins from ${state.harvested} harvests.`;
  } else if (state.day % 10 === 1) {
    note += ` A new season begins: ${SEASONS[seasonOf(state.day)].name}.`;
  }
  state.dayLog.push(note);
  say(state, note, 3200);
}

export function restart(state) {
  const fresh = createState(state.seed);
  fresh.muted = state.muted;
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh);
}

export function scoreText(state) {
  return `${state.earned} / ${GOAL_COINS}`;
}

export function totalSeedCount(state) {
  return Object.values(state.seeds).reduce((a, b) => a + b, 0);
}

export function totalHarvestCount(state) {
  return Object.values(state.harvest).reduce((a, b) => a + b, 0);
}
