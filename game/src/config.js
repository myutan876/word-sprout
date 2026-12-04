// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 668 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const POT = {
  width: 118,
  height: 46,
  speed: 620,
  y: 618,
};

export const LIVES = 3;

/** A falling letter: how big, how fast, how often one appears. */
export const LETTER = {
  size: 44,
  speed: 150,
  speedPerLevel: 22,
  maxSpeed: 420,
  interval: 1.15,
  intervalScale: 0.94,
  minInterval: 0.45,
};

/** Chance a spawned letter is one that can keep the sprout growing (a "good" letter). */
export const GOOD_LETTER_CHANCE = 0.66;

/** Seconds of play per level; speeds and spawn rates stop growing at the last level. */
export const LEVEL = { seconds: 20, max: 10 };

/** A harvest scores length x length x this many points: longer words pay much more. */
export const HARVEST_POINTS_PER_LETTER_SQUARED = 10;

/** How many falling letters can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 48;

export const PALETTE = {
  backdrop: '#101d16',
  skyTop: '#16281f',
  skyBottom: '#0d1812',
  soil: '#3a2a1c',
  soilTop: '#4a3826',
  pot: '#c96f3b',
  potRim: '#e08a52',
  sprout: '#7ddb6a',
  sproutDark: '#4da63e',
  leaf: '#8be07a',
  letterGood: '#ffe9a8',
  letterWeed: '#ff9d9d',
  letterTile: '#f7f3e8',
  letterTileEdge: '#cbbf9d',
  letterText: '#2c2416',
  panel: '#1d2f24',
  panelEdge: '#33503f',
  text: '#f2f6ef',
  muted: '#9db3a4',
  gold: '#ffd94d',
  danger: '#ff6b5e',
  harvest: '#8be07a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-sprout.best';
