// Sunpatch Garden — bootstrap: build the state (or a screenshot preset from
// ?shot=…&seed=…), wire input, and run the animation loop.

import { attachInput } from './input.js';
import { drawGame } from './render.js';
import { restart } from './state.js';
import { stateForUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = stateForUrl(window.location.href);

// Restart mutates the same state object in place, so the input listeners
// attached once below keep working across years — no re-attaching.
attachInput(canvas, state, (action) => {
  if (action === 'restart') {
    restart(state);
    state.toast = 'A new year begins — fresh beds, fresh seeds.';
    state.toastUntil = performance.now() + 3000;
  }
});

function frame(t) {
  drawGame(ctx, state, t);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
