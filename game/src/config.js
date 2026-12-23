// Lantern Bay Kart Grand Prix — shared tuning and palette.
// One harbour circuit at dusk: lanterns, market stalls, a lighthouse,
// and eight little karts fighting over three laps of item-box chaos.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TOTAL_LAPS = 3;
export const KART_COUNT = 8;
export const TRACK_HALF_WIDTH = 86;

export const RACERS = [
  { name: 'YOU',   driver: 'Pip',    body: '#ffcf3f', trim: '#e4572e', skin: '#f2c49b', hat: '#e4572e' },
  { name: 'MOMO',  driver: 'Momo',   body: '#ff6b9d', trim: '#7b2d8b', skin: '#8d5524', hat: '#ffd93d' },
  { name: 'BRUNO', driver: 'Bruno',  body: '#4ecdc4', trim: '#1a535c', skin: '#f2c49b', hat: '#1a535c' },
  { name: 'SUKI',  driver: 'Suki',   body: '#a78bfa', trim: '#4c1d95', skin: '#ffdbac', hat: '#f472b6' },
  { name: 'OTTO',  driver: 'Otto',   body: '#95d5b2', trim: '#1b4332', skin: '#c68642', hat: '#e4572e' },
  { name: 'LULU',  driver: 'Lulu',   body: '#f9a826', trim: '#9a3412', skin: '#f2c49b', hat: '#0ea5e9' },
  { name: 'KAI',   driver: 'Kai',    body: '#38bdf8', trim: '#075985', skin: '#8d5524', hat: '#facc15' },
  { name: 'PEPPA', driver: 'Peppa',  body: '#f87171', trim: '#7f1d1d', skin: '#ffdbac', hat: '#22c55e' },
];

export const ITEMS = {
  chili:  { label: 'CHILI BOOST', icon: '🌶', color: '#ef4444', blurb: 'A mouthful of harbour chili. Hold on!' },
  bubble: { label: 'BUBBLE SHIELD', icon: '🫧', color: '#38bdf8', blurb: 'One free mistake, wrapped in soap.' },
  ink:    { label: 'INK SLICK', icon: '🦑', color: '#312e81', blurb: 'Drop it behind you. Sorry, not sorry.' },
  magnet: { label: 'COIN MAGNET', icon: '🧲', color: '#f59e0b', blurb: 'Every coin on the pier wants you.' },
  rocket: { label: 'LANTERN ROCKET', icon: '🎆', color: '#fb7185', blurb: 'A firework with opinions. Point it at a rival.' },
};

// Slipstream: tuck in behind a rival, hold the line, and the harbour
// air itself shoves you forward. Rewards brave following, punishes
// nobody — the kart ahead never even feels it.
export const SLIPSTREAM = {
  range: 225,        // how far behind a rival the draft reaches
  cone: 0.52,        // radians either side of straight-ahead
  chargeTime: 0.75,  // seconds in the pocket before the burst
  boostSeconds: 0.85,
};

// Rival difficulty, picked on the title screen with 1 / 2 / 3.
// It scales rival top speed and corner bravery, never the player's
// kart — losing should feel like their fault, winning like yours.
export const DIFFICULTIES = [
  { key: '1', name: 'CRUISE', skillScale: 0.9, blurb: 'A gentle harbour parade' },
  { key: '2', name: 'REGATTA', skillScale: 1.0, blurb: 'The proper Grand Prix' },
  { key: '3', name: 'TEMPEST', skillScale: 1.07, blurb: 'Rivals with something to prove' },
];

export const KEYS_HELP = [
  ['↑ / W', 'accelerate'], ['↓ / S', 'brake · reverse'],
  ['← → / A D', 'steer'], ['SHIFT', 'drift (release = boost)'],
  ['SPACE', 'use item'], ['P', 'pause'], ['M', 'mute'], ['R', 'restart'],
];

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function angleWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
export function formatTime(seconds) {
  if (!isFinite(seconds) || seconds == null) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
export function ordinal(n) {
  return n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : Math.min(n % 10, 4)] || 'th');
}
