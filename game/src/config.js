// VOIDBLOOM — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 430,
  damping: 4.2,
  dashSpeed: 980,
  dashTime: 0.22,
  dashCooldown: 1.5,
  invulnerable: 1.8,
};

export const LIVES = 3;

/** Petals are the harvest: drift slowly, glow, and feed the combo. */
export const PETAL = {
  radius: 13,
  points: 10,
  spawnInterval: 0.85,
  lifetime: 10,
  drift: 26,
};

/** A golden bloom is rare and worth five petals at the current combo. */
export const BLOOM = {
  radius: 20,
  points: 50,
  spawnEveryPetals: 22,
};

/** Thorn comets drift in from the edges; their speed and numbers grow with the wave. */
export const COMET = {
  minRadius: 14,
  maxRadius: 30,
  baseSpeed: 125,
  speedPerWave: 20,
  speedJitter: 70,
  spawnInterval: 1.5,
  intervalScale: 0.9,
  minInterval: 0.45,
  shatterPoints: 25,
  nearMissPoints: 5,
  nearMissRange: 30,
};

/** Waves are cleared by harvesting petals; each wave asks for a few more. */
export const WAVE = {
  quotaBase: 6,
  quotaPerWave: 2,
  clearBonusPerWave: 100,
  max: 99,
};

/** A combo grows while petals keep coming, and pays more the longer it lasts. */
export const COMBO = {
  window: 3.5,
  max: 8,
};

/** Particle and popup pools, allocated once at boot. */
export const PARTICLE_MAX = 420;
export const POPUP_MAX = 24;

export const PALETTE = {
  backdropTop: '#0b0620',
  backdropBottom: '#170b33',
  nebulaA: '#2a1155',
  nebulaB: '#0e2a4a',
  star: '#cfd8ff',
  player: '#7df9d8',
  playerCore: '#eafff6',
  petalGold: '#ffd166',
  petalPink: '#ff8fb3',
  petalCyan: '#8be9ff',
  bloom: '#ffe066',
  comet: '#b388ff',
  cometCore: '#5b2a86',
  stalker: '#ff5d73',
  splinter: '#c77dff',
  heart: '#ff5d73',
  text: '#f2f0ff',
  muted: '#a49ec7',
  danger: '#ff5d73',
  dash: '#7df9d8',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'voidbloom.best';
