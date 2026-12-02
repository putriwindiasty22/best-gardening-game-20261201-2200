// Sunpatch Garden — screenshot presets for ?shot=…&seed=….
// The same game, three moments in its year, set up deterministically so the
// screenshots show the garden at its best: beds at several growth stages,
// the watering can in hand, the seed and harvest inventories, the calendar.

import { CROPS } from './crops.js';
import { createState } from './state.js';

// Plant a deterministic mix across the beds: every crop, every stage.
function fillMixedGarden(state) {
  const plan = [
    // [plot index, crop id, growth points, moisture]
    [0, 'sunpetal', 2, 2],
    [1, 'sunpetal', 1, 1],
    [2, 'cloudcarrot', 2, 2],
    [3, 'cloudcarrot', 3, 0],
    [4, 'moonbean', 3, 2],
    [5, 'moonbean', 1, 1],
    [6, 'embertomato', 4, 2],
    [7, 'embertomato', 2, 0],
    [8, 'dewberry', 4, 2],
    [9, 'dewberry', 1, 1],
    [10, 'starmelon', 5, 2],
    [11, 'starmelon', 2, 1],
    [12, 'sunpetal', 2, 2],
    [13, 'cloudcarrot', 0, 2],
    [14, 'moonbean', 3, 1],
    [15, 'embertomato', 4, 2],
    [16, 'dewberry', 2, 0],
    [17, 'starmelon', 3, 2],
    [18, 'sunpetal', 1, 1],
    [19, 'cloudcarrot', 3, 2],
  ];
  for (const [index, cropId, growth, moisture] of plan) {
    const plot = state.plots[index];
    plot.crop = cropId;
    plot.growth = growth;
    plot.moisture = moisture;
    plot.thirsty = moisture === 0 && growth < CROPS.find((c) => c.id === cropId).days;
  }
  state.planted = plan.length;
  state.watered = plan.filter(([, , , m]) => m > 0).length;
}

export function applyShot(state, params) {
  const shot = params.get('shot');
  if (!shot) return state;
  if (shot === 'start') {
    // Day 1 of spring: fresh tilled beds, a pocketful of seeds, can in hand.
    state.tool = 'water';
    state.mouse.x = 470;
    state.mouse.y = 240;
    state.hoverPlot = 7;
    state.toast = 'Welcome to Sunpatch Garden! Plant a seed to begin.';
    state.toastUntil = performance.now() + 60000;
    return state;
  }
  if (shot === 'play') {
    // Mid-summer: every bed busy, crops at all four stages, can in hand.
    state.day = 14;
    state.coins = 86;
    state.earned = 74;
    state.harvested = 5;
    state.harvest = { sunpetal: 3, cloudcarrot: 2 };
    state.seeds = { sunpetal: 4, cloudcarrot: 3, moonbean: 2, embertomato: 1, dewberry: 2, starmelon: 1 };
    fillMixedGarden(state);
    state.tool = 'water';
    state.mouse.x = 560;
    state.mouse.y = 300;
    state.hoverPlot = 10;
    state.toast = 'Watered the Star Melon. Summer suits it — it grows fast now.';
    state.toastUntil = performance.now() + 60000;
    return state;
  }
  if (shot === 'harvest') {
    // Late autumn: a big harvest day, baskets full, most crops ripe.
    state.day = 27;
    state.coins = 214;
    state.earned = 238;
    state.harvested = 14;
    state.harvest = { sunpetal: 5, cloudcarrot: 4, moonbean: 3, embertomato: 2 };
    state.seeds = { sunpetal: 2, cloudcarrot: 1, moonbean: 1, embertomato: 0, dewberry: 3, starmelon: 0 };
    fillMixedGarden(state);
    for (const plot of state.plots) {
      if (plot.crop) {
        const crop = CROPS.find((c) => c.id === plot.crop);
        plot.growth = crop.days;
      }
    }
    state.tool = 'harvest';
    state.mouse.x = 300;
    state.mouse.y = 200;
    state.hoverPlot = 6;
    state.toast = 'Harvested Ember Tomato for 32 coins!';
    state.toastUntil = performance.now() + 60000;
    return state;
  }
  if (shot === 'end') {
    // The last day of winter: the year's summary on screen.
    state.day = 40;
    state.coins = 322;
    state.earned = 312;
    state.harvested = 19;
    state.harvest = { sunpetal: 6, cloudcarrot: 5, moonbean: 4, embertomato: 2, dewberry: 2 };
    state.seeds = { sunpetal: 1, cloudcarrot: 0, moonbean: 0, embertomato: 0, dewberry: 1, starmelon: 0 };
    fillMixedGarden(state);
    state.over = true;
    state.toast = '';
    return state;
  }
  return state;
}

// A fresh state for interactive play, with the shot applied on top.
export function stateForUrl(url) {
  const params = new URL(url, 'http://localhost').searchParams;
  const seed = Number(params.get('seed') ?? 1) || 1;
  const state = createState(seed);
  applyShot(state, params);
  return state;
}
