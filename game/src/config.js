// LANTERN HARBOUR — tuning numbers and colours in one place.
// A night-harbour arcade game: keep the lighthouse lit through 12 waves.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 22,
  speed: 340,
  fireInterval: 0.22,
  boltSpeed: 720,
  boltDamage: 1,
  invulnerable: 2.0,
  fireRange: 560,
};

export const LIVES = 3;

/** Fuel: the lantern burns down; oil pickups refill it. Light radius follows fuel. */
export const FUEL = { max: 100, drainPerSecond: 1.0, oilPickup: 25, lowAt: 25 };

/** Combo: a kill within 3 s of the last one raises the chain; multiplier caps at x8. */
export const COMBO = { window: 3.0, nearMissRadius: 48, nearMissPoints: 25 };

/** One named foe per row: hp, speed, points, radius. All eight appear in the bestiary. */
export const FOES = {
  moth: { name: 'EMBER MOTH', hp: 1, speed: 70, points: 10, radius: 14 },
  crab: { name: 'TIDE CRAB', hp: 3, speed: 45, points: 25, radius: 20 },
  wisp: { name: 'FOG WISP', hp: 1, speed: 130, points: 15, radius: 12 },
  gull: { name: 'RUST GULL', hp: 2, speed: 100, points: 20, radius: 16 },
  bell: { name: 'DROWNED BELL', hp: 5, speed: 35, points: 40, radius: 24 },
  hound: { name: 'SALT HOUND', hp: 2, speed: 150, points: 30, radius: 15 },
  squid: { name: 'INK SQUID', hp: 4, speed: 60, points: 35, radius: 19 },
  herald: { name: 'STORM HERALD', hp: 60, speed: 40, points: 500, radius: 44 },
};
export const FOE_ORDER = ['moth', 'crab', 'wisp', 'gull', 'bell', 'hound', 'squid', 'herald'];

/** The 12-wave campaign: name, goal type, goal target, spawn list. */
export const WAVES = [
  { name: 'DOCK', goal: 'clear', target: 8, spawn: ['moth', 'moth', 'moth', 'moth', 'moth', 'moth', 'moth', 'moth'] },
  { name: 'REEF', goal: 'clear', target: 10, spawn: ['moth', 'moth', 'moth', 'crab', 'moth', 'crab', 'moth', 'moth', 'crab', 'moth'] },
  { name: 'BREAKWATER', goal: 'collect', target: 12, spawn: ['moth', 'moth', 'crab', 'moth', 'wisp', 'moth', 'crab', 'moth', 'wisp', 'moth', 'crab', 'moth'] },
  { name: 'FOG BANK', goal: 'clear', target: 12, spawn: ['wisp', 'wisp', 'moth', 'wisp', 'wisp', 'moth', 'wisp', 'wisp', 'moth', 'wisp', 'wisp', 'moth'] },
  { name: 'GULL ROCK', goal: 'clear', target: 14, spawn: ['gull', 'moth', 'gull', 'wisp', 'gull', 'moth', 'gull', 'crab', 'gull', 'wisp', 'gull', 'moth', 'gull', 'gull'] },
  { name: 'BELL TOWER', goal: 'clear', target: 11, spawn: ['bell', 'moth', 'moth', 'bell', 'wisp', 'moth', 'bell', 'crab', 'moth', 'wisp', 'moth'] },
  { name: 'HOUND SHORE', goal: 'survive', target: 45, spawn: ['hound', 'hound', 'moth', 'hound', 'wisp', 'hound', 'moth', 'hound', 'gull', 'hound', 'moth', 'hound'] },
  { name: 'SQUID DEEP', goal: 'clear', target: 14, spawn: ['squid', 'wisp', 'moth', 'squid', 'crab', 'squid', 'wisp', 'squid', 'moth', 'crab', 'wisp', 'moth', 'gull', 'moth'] },
  { name: 'LANTERN ROW', goal: 'protect', target: 16, spawn: ['moth', 'gull', 'crab', 'wisp', 'hound', 'moth', 'gull', 'crab', 'wisp', 'hound', 'moth', 'gull', 'crab', 'wisp', 'hound', 'moth'] },
  { name: 'STORM GATE', goal: 'clear', target: 20, spawn: ['moth', 'crab', 'wisp', 'gull', 'hound', 'bell', 'squid', 'moth', 'crab', 'wisp', 'gull', 'hound', 'bell', 'squid', 'moth', 'crab', 'wisp', 'gull', 'hound', 'moth'] },
  { name: "KEEPER'S TRIAL", goal: 'collect', target: 20, spawn: ['moth', 'wisp', 'crab', 'gull', 'hound', 'squid', 'bell', 'moth', 'wisp', 'crab', 'gull', 'hound', 'squid', 'bell', 'moth', 'wisp', 'crab', 'gull', 'hound', 'moth'] },
  { name: "HERALD'S NIGHT", goal: 'boss', target: 1, spawn: ['herald', 'wisp', 'wisp', 'moth', 'moth', 'wisp', 'moth'] },
];

/** Shop upgrades between waves: 3 tracks, ember costs per level. */
export const UPGRADES = [
  { key: 'wick', name: 'WICK', desc: '+1 bolt damage', costs: [40, 70, 100] },
  { key: 'lens', name: 'LENS', desc: '+25% fire rate', costs: [50, 80, 110] },
  { key: 'prism', name: 'PRISM', desc: '+1 bolt per shot', costs: [80, 120] },
];

/** Eight feats, each with a score bonus, shown on the title and end screens. */
export const FEATS = [
  { key: 'firstLight', name: 'FIRST LIGHT', desc: 'Clear Wave 1', bonus: 100 },
  { key: 'combo4', name: 'CHAIN x4', desc: 'Reach combo x4', bonus: 150 },
  { key: 'nearMiss5', name: 'CLOSE CALL', desc: '5 near-misses', bonus: 150 },
  { key: 'rich', name: 'EMBER RICH', desc: 'Hold 100 embers', bonus: 200 },
  { key: 'fullFuel', name: 'FULL FLAME', desc: 'Finish a wave above 80 fuel', bonus: 150 },
  { key: 'noHit', name: 'UNTOUCHED', desc: 'Clear a wave without a hit', bonus: 200 },
  { key: 'boss', name: 'HERALD SLAIN', desc: 'Defeat the Storm Herald', bonus: 500 },
  { key: 'twelve', name: 'TWELVE WAVES', desc: 'Clear all 12 waves', bonus: 1000 },
];

export const PALETTE = {
  backdrop: '#070b16',
  sea: '#0b1526',
  seaDeep: '#0a1220',
  dock: '#1d2b45',
  player: '#ffd166',
  playerCore: '#fff3c4',
  bolt: '#ffe08a',
  ember: '#ff9f1c',
  oil: '#2ec4b6',
  panel: '#101a2e',
  panelLine: '#2c3e5f',
  text: '#f4f1e6',
  muted: '#93a1bd',
  danger: '#ef476f',
  foeMoth: '#ff8c42',
  foeCrab: '#e36414',
  foeWisp: '#b8c7e0',
  foeGull: '#c1666b',
  foeBell: '#7fb069',
  foeHound: '#f4845f',
  foeSquid: '#9b5de5',
  foeHerald: '#ef476f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Best score kept between visits (this browser only). */
export const BEST_KEY = 'lantern-harbour.best';
