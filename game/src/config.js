// EMBER CLASH — tuning constants.
// Every number that decides how the fight feels lives here, so the
// match-up can be rebalanced without touching the fighter logic.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  groundY: 560,
  gravity: 0.55,
  roundTime: 60,
  roundsToWin: 2,
  walkSpeedKira: 4.6,
  walkSpeedRook: 3.1,
  jumpVelocityKira: -13.5,
  jumpVelocityRook: -11.5,
  fighterWidth: 64,
  fighterHeight: 118,
  // Meter: 0..100. Light hits give 8, heavy 14, taking a hit gives 5.
  meterPerLightHit: 8,
  meterPerHeavyHit: 14,
  meterPerTakenHit: 5,
  specialCost: 30,
  // Hitstop freezes the whole simulation for a few frames on a clean hit.
  hitstopLight: 4,
  hitstopHeavy: 7,
  hitstopSpecial: 9,
  // Screen shake in pixels, decays every frame.
  shakeOnHeavy: 7,
  shakeOnKO: 12,
  // KO slow-motion: the world crawls for this many frames after a KO.
  koSlowmoFrames: 45,
  // Colours.
  kiraPrimary: '#ff7a1a',
  kiraSecondary: '#ffd23e',
  kiraDark: '#7a2d00',
  rookPrimary: '#4f8cff',
  rookSecondary: '#9fd0ff',
  rookDark: '#12294d',
  healthFull: '#59d867',
  healthLow: '#ff5340',
  stageSkyTop: '#2b1055',
  stageSkyMid: '#7b2d8b',
  stageSkyLow: '#ff7a3c',
  stageSun: '#ffd23e',
};

export const MOVES = {
  // Kira — fast ember sword slashes.
  kiraLight: {
    name: 'Ember Slash', damage: 6, range: 92, startup: 5, active: 3,
    recovery: 10, hitstun: 14, blockstun: 8, knockback: 3.5, hitstop: 4,
    meterGain: 8, arc: 150, colour: '#ffb347',
  },
  kiraHeavy: {
    name: 'Flame Arc', damage: 12, range: 128, startup: 11, active: 4,
    recovery: 18, hitstun: 22, blockstun: 13, knockback: 7, hitstop: 7,
    meterGain: 14, arc: 210, colour: '#ff5e1a',
  },
  kiraSpecial: {
    name: 'Ember Bolt', damage: 10, range: 0, startup: 9, active: 2,
    recovery: 16, hitstun: 18, blockstun: 11, knockback: 5, hitstop: 6,
    meterGain: 0, arc: 0, colour: '#ff9d00', projectileSpeed: 9, cost: 30,
  },
  // Rook — slow stone fists, huge reach on the heavy slam.
  rookLight: {
    name: 'Stone Jab', damage: 7, range: 84, startup: 7, active: 3,
    recovery: 12, hitstun: 15, blockstun: 9, knockback: 4, hitstop: 4,
    meterGain: 8, arc: 120, colour: '#9fd0ff',
  },
  rookHeavy: {
    name: 'Quake Slam', damage: 15, range: 118, startup: 15, active: 5,
    recovery: 24, hitstun: 26, blockstun: 15, knockback: 10, hitstop: 8,
    meterGain: 14, arc: 190, colour: '#6ea8ff',
  },
  rookSpecial: {
    name: 'Stone Shot', damage: 11, range: 0, startup: 12, active: 2,
    recovery: 20, hitstun: 19, blockstun: 12, knockback: 6, hitstop: 6,
    meterGain: 0, arc: 0, colour: '#b8d4ff', projectileSpeed: 7, cost: 30,
  },
};
