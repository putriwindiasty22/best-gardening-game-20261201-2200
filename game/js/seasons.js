// Sunpatch Garden — the year's calendar: four seasons, ten days each.
// A crop grows at full speed in its own seasons and at half speed elsewhere;
// winter halves everything again, so planning around the calendar matters.

export const DAYS_PER_SEASON = 10;
export const SEASON_COUNT = 4;
export const YEAR_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

export const SEASONS = [
  { name: 'Spring', short: 'SPR', sky: '#aee7ff', grass: '#7ec850', accent: '#ff8fab' },
  { name: 'Summer', short: 'SUM', sky: '#8fd8ff', grass: '#5da93f', accent: '#ffd23f' },
  { name: 'Autumn', short: 'AUT', sky: '#ffd9a0', grass: '#a8a04a', accent: '#e4572e' },
  { name: 'Winter', short: 'WIN', sky: '#dfe9f5', grass: '#9db89a', accent: '#7fb3d5' },
];

export function seasonOf(day) {
  // day is 1-based; returns 0..3.
  return Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}

// Daily growth points for a crop on a given day: 1 in season, 0.5 out of
// season, halved again in winter. A watered plot is what lets it count.
export function growthRate(crop, day) {
  const s = seasonOf(day);
  let rate = crop.seasons.includes(s) ? 1 : 0.5;
  if (s === 3) rate *= 0.5;
  return rate;
}

export function seasonBonusText(crop, day) {
  const s = seasonOf(day);
  if (crop.seasons.includes(s)) return s === 3 ? 'in season · frost slows growth' : 'in season';
  if (s === 3) return 'winter chill';
  return 'out of season';
}
