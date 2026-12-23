// The Lantern Bay circuit: a closed Catmull-Rom loop around the harbour.
// Samples carry position, tangent and normal so karts, AI, items and the
// minimap all agree about where the road is and how far round it runs.

import { TRACK_HALF_WIDTH } from './config.js';

const CONTROL_POINTS = [
  [0, -980], [520, -940], [900, -700], [980, -320], [760, -60],
  [860, 300], [620, 560], [700, 900], [330, 1080], [-60, 920],
  [-420, 1060], [-760, 820], [-640, 420], [-900, 140], [-820, -260],
  [-980, -620], [-620, -900], [-300, -760],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack(samplesPerSegment = 36) {
  const pts = [];
  const n = CONTROL_POINTS.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let j = 0; j < samplesPerSegment; j++) {
      pts.push(catmullRom(p0, p1, p2, p3, j / samplesPerSegment));
    }
  }
  const samples = pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    const [px, py] = pts[(i - 1 + pts.length) % pts.length];
    let tx = nx - px, ty = ny - py;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len; ty /= len;
    return { x, y, tx, ty, nx: -ty, ny: tx, dist: 0 };
  });
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    a.dist = total;
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return { samples, length: total, halfWidth: TRACK_HALF_WIDTH };
}

// Nearest sample near a hint index (karts move continuously, so a local
// window search is exact and cheap); falls back to a full scan if lost.
export function nearestSample(track, x, y, hint = 0) {
  const s = track.samples, n = s.length;
  let best = hint, bestD = Infinity;
  for (let k = -40; k <= 40; k++) {
    const i = ((hint + k) % n + n) % n;
    const d = (s[i].x - x) ** 2 + (s[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  if (bestD > 420 * 420) {
    for (let i = 0; i < n; i++) {
      const d = (s[i].x - x) ** 2 + (s[i].y - y) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
  }
  const sm = s[best];
  const lateral = (x - sm.x) * sm.nx + (y - sm.y) * sm.ny;
  return { index: best, sample: sm, lateral, distance: Math.sqrt(bestD) };
}

export function pointAt(track, index, lateral = 0) {
  const n = track.samples.length;
  const sm = track.samples[((index % n) + n) % n];
  return { x: sm.x + sm.nx * lateral, y: sm.y + sm.ny * lateral, angle: Math.atan2(sm.ty, sm.tx) };
}

// Deterministic scenery anchors: lanterns, stalls, palms, crates, boats.
// Seeded so every screenshot and every race shows the same harbour.
export function buildScenery(track) {
  let seed = 20261222;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const lanterns = [], palms = [], crates = [], stalls = [], buoys = [];
  const n = track.samples.length;
  for (let i = 0; i < n; i += 14) {
    const side = (i / 14) % 2 === 0 ? 1 : -1;
    const p = pointAt(track, i, side * (TRACK_HALF_WIDTH + 34));
    lanterns.push({ x: p.x, y: p.y, hue: [18, 42, 350, 160][Math.floor(rand() * 4)], phase: rand() * 6.28 });
  }
  for (let i = 0; i < 90; i++) {
    const idx = Math.floor(rand() * n);
    const side = rand() > 0.5 ? 1 : -1;
    const off = TRACK_HALF_WIDTH + 90 + rand() * 320;
    const p = pointAt(track, idx, side * off);
    const near = nearestSample(track, p.x, p.y, idx);
    if (Math.abs(near.lateral) < TRACK_HALF_WIDTH + 55) continue;
    const kind = rand();
    if (kind < 0.45) palms.push({ x: p.x, y: p.y, s: 0.8 + rand() * 0.7, lean: rand() * 6.28 });
    else if (kind < 0.75) crates.push({ x: p.x, y: p.y, r: rand() * 6.28, s: 0.7 + rand() * 0.8 });
    else stalls.push({ x: p.x, y: p.y, r: Math.atan2(track.samples[idx].y - p.y, track.samples[idx].x - p.x), hue: Math.floor(rand() * 360) });
  }
  for (let i = 0; i < 26; i++) {
    const idx = Math.floor(rand() * n);
    const p = pointAt(track, idx, (rand() > 0.5 ? 1 : -1) * (TRACK_HALF_WIDTH + 420 + rand() * 500));
    buoys.push({ x: p.x, y: p.y, phase: rand() * 6.28 });
  }
  // Crowd stands at the corners everyone watches: start/finish, the
  // hairpin and the harbour straight. Each stand is a little terrace
  // of bobbing heads with flags, angled to face the road.
  const stands = [];
  for (const frac of [0.0, 0.18, 0.38, 0.55, 0.74, 0.9]) {
    const idx = Math.floor(n * frac);
    for (const side of [1, -1]) {
      if (side < 0 && frac !== 0.0 && frac !== 0.55) continue;
      const p = pointAt(track, idx, side * (TRACK_HALF_WIDTH + 118));
      const near = nearestSample(track, p.x, p.y, idx);
      if (Math.abs(near.lateral) < TRACK_HALF_WIDTH + 60) continue;
      const fans = [];
      for (let row = 0; row < 3; row++) {
        for (let seat = 0; seat < 9; seat++) {
          fans.push({
            row, seat,
            hue: Math.floor(rand() * 360),
            phase: rand() * Math.PI * 2,
            flag: rand() > 0.72,
          });
        }
      }
      stands.push({
        x: p.x, y: p.y,
        angle: Math.atan2(track.samples[idx].y - p.y, track.samples[idx].x - p.x),
        fans,
        bannerHue: Math.floor(rand() * 360),
      });
    }
  }
  return { lanterns, palms, crates, stalls, buoys, stands };
}
