// Sunpatch Garden — mouse and keyboard: tools, planting, watering, harvesting,
// buying seed, ending the day, and the sound toggle.

import { CROPS } from './crops.js';
import { buySeed, clearPlot, endDay, harvestPlot, plantPlot, say, waterPlot } from './state.js';
import { pickRegion } from './render.js';
import { setMuted, sounds } from './audio.js';

function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

export function attachInput(canvas, state, onAction) {
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(canvas, event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    const hit = pickRegion(state, p.x, p.y);
    state.hoverPlot = hit && hit.kind === 'plot' ? hit.index : -1;
    canvas.style.cursor = hit ? 'pointer' : 'crosshair';
  });

  canvas.addEventListener('mouseleave', () => {
    state.mouse.x = -1;
    state.mouse.y = -1;
    state.hoverPlot = -1;
  });

  canvas.addEventListener('click', (event) => {
    sounds.unlock();
    if (state.over) return;
    const p = canvasPos(canvas, event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    const hit = pickRegion(state, p.x, p.y);
    if (!hit) return;
    if (hit.kind === 'plot') {
      actOnPlot(state, hit.index, onAction);
    } else if (hit.kind === 'seed') {
      const ok = buySeed(state, hit.cropId);
      if (ok) sounds.coin();
      else sounds.error();
      onAction?.();
    } else if (hit.kind === 'tool') {
      state.tool = hit.tool;
      say(state, toolHint(state.tool));
      onAction?.();
    } else if (hit.kind === 'endDay') {
      endDay(state);
      sounds.dayEnd();
      onAction?.();
    } else if (hit.kind === 'mute') {
      state.muted = !state.muted;
      setMuted(state.muted);
      say(state, state.muted ? 'Sound off.' : 'Sound on.');
      onAction?.();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const k = event.key.toLowerCase();
    if (k === '1' || k === '2' || k === '3' || k === '4') {
      const tool = ['seed', 'water', 'harvest', 'shovel'][Number(k) - 1];
      state.tool = tool;
      say(state, toolHint(tool));
    } else if (k === ' ') {
      event.preventDefault();
      if (!state.over) {
        endDay(state);
        sounds.dayEnd();
      }
    } else if (k === 'enter') {
      if (!state.over) {
        endDay(state);
        sounds.dayEnd();
      }
    } else if (k === 'm') {
      state.muted = !state.muted;
      setMuted(state.muted);
      say(state, state.muted ? 'Sound off.' : 'Sound on.');
    } else if (k === 'r') {
      onAction?.('restart');
      return; // restart already reports itself; do not fire onAction twice
    } else if (k === 'q' || k === 'e') {
      // Cycle the selected seed with Q / E.
      const i = CROPS.findIndex((c) => c.id === state.selectedCrop);
      const next = CROPS[(i + (k === 'q' ? CROPS.length - 1 : 1)) % CROPS.length];
      state.selectedCrop = next.id;
      state.tool = 'seed';
      say(state, `Selected ${next.name} seeds — ${next.blurb}`);
    }
    onAction?.();
  });
}

function toolHint(tool) {
  if (tool === 'seed') return 'Seeds selected — click a bed to plant.';
  if (tool === 'water') return 'Watering can in hand — click a bed to water it.';
  if (tool === 'harvest') return 'Harvest basket ready — click a ripe, glowing crop.';
  return 'Shovel ready — click a plant to clear it.';
}

function actOnPlot(state, index, onAction) {
  let ok = false;
  if (state.tool === 'seed') {
    ok = plantPlot(state, index);
    if (ok) sounds.plant();
  } else if (state.tool === 'water') {
    ok = waterPlot(state, index);
    if (ok) sounds.water();
  } else if (state.tool === 'harvest') {
    ok = harvestPlot(state, index);
    if (ok) sounds.harvest();
  } else if (state.tool === 'shovel') {
    ok = clearPlot(state, index);
    if (ok) sounds.plant();
  }
  if (!ok && state.tool !== 'water') sounds.error();
  onAction?.();
}
