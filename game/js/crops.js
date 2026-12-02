// Sunpatch Garden — the seed catalogue: every crop's look, timing and payoff.
// All names, colours and shapes are original to this game.

export const CROPS = [
  {
    id: 'sunpetal',
    name: 'Sunpetal',
    shape: 'flower',
    colour: '#f7c948',
    fruitColour: '#ffdf6b',
    leafColour: '#3f9e4d',
    days: 2,
    seedCost: 4,
    sell: 10,
    seasons: [0, 1], // Spring, Summer
    blurb: 'Fast and sunny. Loves warm soil.',
  },
  {
    id: 'cloudcarrot',
    name: 'Cloud Carrot',
    shape: 'root',
    colour: '#ff8c42',
    fruitColour: '#ff8c42',
    leafColour: '#57a773',
    days: 3,
    seedCost: 6,
    sell: 18,
    seasons: [0, 2], // Spring, Autumn
    blurb: 'Sweet roots that hide underground.',
  },
  {
    id: 'moonbean',
    name: 'Moonbean',
    shape: 'vine',
    colour: '#b8c7ff',
    fruitColour: '#dfe6ff',
    leafColour: '#2e7d5b',
    days: 3,
    seedCost: 8,
    sell: 22,
    seasons: [1], // Summer
    blurb: 'Climbs high and glows at dusk.',
  },
  {
    id: 'embertomato',
    name: 'Ember Tomato',
    shape: 'bush',
    colour: '#e4572e',
    fruitColour: '#e4572e',
    leafColour: '#2f7d32',
    days: 4,
    seedCost: 10,
    sell: 32,
    seasons: [1, 2], // Summer, Autumn
    blurb: 'Slow, heavy and worth the wait.',
  },
  {
    id: 'dewberry',
    name: 'Dewberry',
    shape: 'berry',
    colour: '#7b5ea7',
    fruitColour: '#9b7ed9',
    leafColour: '#3a7d44',
    days: 4,
    seedCost: 9,
    sell: 28,
    seasons: [0, 3], // Spring, Winter
    blurb: 'Hardy berries that shrug off frost.',
  },
  {
    id: 'starmelon',
    name: 'Star Melon',
    shape: 'melon',
    colour: '#7fb069',
    fruitColour: '#a3d977',
    leafColour: '#2e7d32',
    days: 5,
    seedCost: 16,
    sell: 55,
    seasons: [1], // Summer
    blurb: 'The big prize. Needs a whole summer.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

// Coins kept after buying the seed and selling the crop: the margin that
// makes a slow crop worth its bed space.
export function seedProfit(crop) {
  return crop.sell - crop.seedCost;
}

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 ripe.
export function growthStage(crop, growth) {
  if (growth >= crop.days) return 3;
  if (growth >= crop.days * 0.66) return 2;
  if (growth >= crop.days * 0.33) return 1;
  return 0;
}
