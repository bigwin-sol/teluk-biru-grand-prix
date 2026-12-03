// Teluk Biru Grand Prix — configuration: track shape, cars, tuning.
// Every name, colour and number here is original to this game.

export const WORLD = { width: 2400, height: 1600 };
export const VIEW = { width: 1280, height: 720 };
export const TRACK_WIDTH = 132;
export const TOTAL_LAPS = 3;

// Control points of the Teluk Biru circuit (closed loop, Catmull-Rom).
// Main straight along the south, a tight right-hander at the east end,
// a fast sweeper across the north, an S-curve and a hairpin in the west.
export const TRACK_POINTS = [
  [420, 1240], // start / finish straight
  [900, 1250],
  [1450, 1240], // main straight
  [1900, 1180], // T1 approach
  [2120, 980], // T1, tight right
  [2160, 700], // short chute
  [1980, 470], // T2, right
  [1620, 360], // fast sweeper, left
  [1200, 380],
  [880, 470], // S-curve, left
  [700, 680], // S-curve, right
  [660, 950],
  [820, 1150], // hairpin, left
  [600, 1320], // back onto the straight
];

// Where the start/finish line sits on the main straight.
export const START_ANCHOR = { x: 900, y: 1250 };

// The eight cars of the Teluk Biru Grand Prix. The player starts last (P8)
// and fights through the field. Each car has its own silhouette (body
// style), colour and driver name, so the field reads at a glance.
export const CARS = [
  {
    id: 'player',
    name: 'KOMET 07',
    driver: 'Kamu',
    color: '#2b6cff',
    dark: '#17408f',
    accent: '#ffffff',
    body: 'sport',
    topSpeed: 262,
    accel: 150,
    grip: 1.0,
    isPlayer: true,
  },
  {
    id: 'merah',
    name: 'API 21',
    driver: 'Rani',
    color: '#e5322d',
    dark: '#8f1712',
    accent: '#ffe14d',
    body: 'gt',
    topSpeed: 252,
    accel: 142,
    grip: 0.97,
    isPlayer: false,
  },
  {
    id: 'kuning',
    name: 'KILAT 55',
    driver: 'Dimas',
    color: '#f5b301',
    dark: '#8a6400',
    accent: '#222222',
    body: 'f1',
    topSpeed: 248,
    accel: 146,
    grip: 0.96,
    isPlayer: false,
  },
  {
    id: 'hijau',
    name: 'DAUN 33',
    driver: 'Sinta',
    color: '#22a355',
    dark: '#0f5c2c',
    accent: '#ffffff',
    body: 'rally',
    topSpeed: 244,
    accel: 138,
    grip: 0.95,
    isPlayer: false,
  },
  {
    id: 'oranye',
    name: 'PETIR 12',
    driver: 'Bagas',
    color: '#ff7a1a',
    dark: '#9a4300',
    accent: '#ffffff',
    body: 'sport',
    topSpeed: 250,
    accel: 144,
    grip: 0.96,
    isPlayer: false,
  },
  {
    id: 'putih',
    name: 'SALJU 88',
    driver: 'Kirana',
    color: '#e8ecf2',
    dark: '#8a93a3',
    accent: '#e5322d',
    body: 'gt',
    topSpeed: 246,
    accel: 140,
    grip: 0.97,
    isPlayer: false,
  },
  {
    id: 'ungu',
    name: 'BADAI 04',
    driver: 'Rizky',
    color: '#8b46e8',
    dark: '#4d1e91',
    accent: '#ffe14d',
    body: 'f1',
    topSpeed: 254,
    accel: 141,
    grip: 0.95,
    isPlayer: false,
  },
  {
    id: 'toska',
    name: 'KARANG 77',
    driver: 'Dewi',
    color: '#12b5a5',
    dark: '#076b60',
    accent: '#ffffff',
    body: 'rally',
    topSpeed: 242,
    accel: 143,
    grip: 0.98,
    isPlayer: false,
  },
];

// Nitro boost: hold Shift or Space. Drains while held, refills slowly and
// tops up on every completed lap. A visible mechanic: flames, speed lines
// and a HUD meter.
export const NITRO = {
  max: 100,
  drainPerSec: 34,
  refillPerSec: 6,
  lapBonus: 18,
  accelMultiplier: 1.8,
  topSpeedBonus: 46,
};

// Landmark of the circuit: Danau Teluk, the lake in the infield, with a
// small island. It makes the track shape memorable from one screenshot.
export const LAKE = { x: 1380, y: 830, rx: 330, ry: 210, islandRx: 90, islandRy: 55 };

// Colours of the world: coastal grass, sea, sand, asphalt, curbs.
export const COLORS = {
  grassLight: '#69b455',
  grassDark: '#5aa348',
  grassPatch: '#7cc06a',
  sea: '#2f7fc9',
  seaDeep: '#2568a8',
  sand: '#e8d29a',
  asphalt: '#3d3f45',
  asphaltEdge: '#2c2e33',
  curbRed: '#d93a2b',
  curbWhite: '#f2f2f2',
  lineWhite: '#e8e8e8',
  lineYellow: '#f7c948',
  tree: '#2e7d32',
  treeDark: '#1f5c22',
  grandstandA: '#c94f43',
  grandstandB: '#3f6fb5',
  grandstandC: '#e8a13a',
  hudBg: 'rgba(10, 16, 28, 0.72)',
  hudText: '#ffffff',
  hudAccent: '#ffd23e',
};

// Seeded random: deterministic scenery and AI jitter, so every run of the
// same seed looks the same.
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
