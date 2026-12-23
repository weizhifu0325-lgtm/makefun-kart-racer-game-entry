// Item lanterns, harbour coins, ink slicks and lantern rockets.
// Boxes sit in rows on the racing line so the brave line is also the
// rewarding one; coins arc through corners and pay a tiny speed kiss
// plus bragging rights. Rockets fly straight, sparkle, and spin the
// first rival they kiss — bubble shields still say no.

import { ITEMS, angleWrap } from './config.js';
import { pointAt } from './track.js';

const ITEM_KEYS = Object.keys(ITEMS);

export function buildPickups(track) {
  const boxes = [];
  const coins = [];
  const n = track.samples.length;
  for (const frac of [0.08, 0.24, 0.41, 0.57, 0.73, 0.89]) {
    const idx = Math.floor(n * frac);
    for (const lateral of [-46, 0, 46]) {
      const p = pointAt(track, idx, lateral);
      boxes.push({ x: p.x, y: p.y, index: idx, lateral, active: true, respawn: 0, phase: boxes.length * 0.9 });
    }
  }
  for (const frac of [0.15, 0.33, 0.5, 0.66, 0.82, 0.97]) {
    const idx = Math.floor(n * frac);
    for (let k = 0; k < 5; k++) {
      const lateral = Math.sin(k / 4 * Math.PI) * 52 - 26;
      const p = pointAt(track, idx + k * 4, lateral);
      coins.push({ x: p.x, y: p.y, active: true, phase: coins.length * 0.7 });
    }
  }
  return { boxes, coins, slicks: [], rockets: [] };
}

export function rollItem(place) {
  // Leaders get defence, trailers get fireworks. Fair, and funnier.
  const table = place <= 2
    ? ['bubble', 'ink', 'magnet', 'chili']
    : place <= 5
      ? ['chili', 'bubble', 'ink', 'magnet', 'rocket']
      : ['chili', 'rocket', 'magnet', 'bubble', 'rocket'];
  return table[Math.floor(Math.random() * table.length)];
}

export function updatePickups(race, dt) {
  const { boxes, coins, slicks } = race.pickups;
  for (const box of boxes) {
    if (!box.active) {
      box.respawn -= dt;
      if (box.respawn <= 0) box.active = true;
    }
  }
  for (const kart of race.karts) {
    if (race.phase !== 'race' || kart.finishTime != null) continue;
    for (const box of boxes) {
      if (box.active && !kart.item && Math.hypot(box.x - kart.x, box.y - kart.y) < 40) {
        box.active = false;
        box.respawn = 6;
        kart.item = rollItem(kart.place);
        kart.itemTimer = 0.65;
        race.events.push({ type: 'itemBox', kart, item: kart.item });
      }
    }
    for (const coin of coins) {
      if (!coin.active) continue;
      const d = Math.hypot(coin.x - kart.x, coin.y - kart.y);
      if (kart.magnet > 0 && d < 190 && d > 34) {
        coin.x += (kart.x - coin.x) * dt * 5.5;
        coin.y += (kart.y - coin.y) * dt * 5.5;
      }
      if (d < 36) {
        coin.active = false;
        kart.coins += 1;
        kart.speed = Math.min(kart.speed + 14, 470);
        race.events.push({ type: 'coin', kart, x: coin.x, y: coin.y });
        race.particles.burst(coin.x, coin.y, '#ffd93d', 7, 90);
      }
    }
    for (const slick of slicks) {
      if (slick.owner === kart.id || slick.age < 0.8) continue;
      if (Math.hypot(slick.x - kart.x, slick.y - kart.y) < 38 && kart.spin <= 0) {
        slick.dead = true;
        if (kart.shield > 0) {
          kart.shield = 0;
          race.events.push({ type: 'shieldPop', kart });
          race.particles.burst(kart.x, kart.y, '#7dd3fc', 16, 170);
        } else {
          kart.spin = 1.15;
          race.events.push({ type: 'spin', kart });
          race.particles.burst(kart.x, kart.y, '#312e81', 14, 150);
        }
      }
    }
  }
  for (const slick of slicks) slick.age += dt;
  race.pickups.slicks = slicks.filter((s) => !s.dead && s.age < 26);
  updateRockets(race, dt);
  for (const kart of race.karts) if (kart.itemTimer > 0) kart.itemTimer -= dt;
}

// Lantern rockets: launched from the nose, they steer gently toward
// the nearest rival ahead (a nudge, not a homing missile), trail
// sparks, and burst on contact or after 2.6 seconds of glory.
function updateRockets(race, dt) {
  const rockets = race.pickups.rockets;
  for (const r of rockets) {
    r.age += dt;
    let best = null, bestScore = Infinity;
    for (const kart of race.karts) {
      if (kart.id === r.owner || kart.finishTime != null) continue;
      const dx = kart.x - r.x, dy = kart.y - r.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 520) continue;
      const off = Math.abs(angleWrap(Math.atan2(dy, dx) - r.angle));
      if (off > 0.9) continue;
      const score = dist + off * 260;
      if (score < bestScore) { bestScore = score; best = kart; }
    }
    if (best) {
      const want = Math.atan2(best.y - r.y, best.x - r.x);
      const turn = Math.max(-1.9 * dt, Math.min(1.9 * dt, angleWrap(want - r.angle)));
      r.angle += turn;
    }
    r.x += Math.cos(r.angle) * r.speed * dt;
    r.y += Math.sin(r.angle) * r.speed * dt;
    race.particles.burst(r.x, r.y, Math.random() > 0.5 ? '#fb7185' : '#ffd93d', 2, 60, 0.4, 3.5);
    for (const kart of race.karts) {
      if (kart.id === r.owner || kart.finishTime != null || r.dead) continue;
      if (Math.hypot(kart.x - r.x, kart.y - r.y) < 42) {
        r.dead = true;
        race.particles.burst(r.x, r.y, '#fb7185', 26, 240);
        race.particles.confetti(r.x, r.y, 18);
        if (kart.shield > 0) {
          kart.shield = 0;
          race.events.push({ type: 'shieldPop', kart });
        } else if (kart.spin <= 0) {
          kart.spin = 1.3;
          race.events.push({ type: 'spin', kart, byRocket: true });
        }
      }
    }
    if (r.age > 2.6 && !r.dead) {
      r.dead = true;
      race.particles.burst(r.x, r.y, '#ffd93d', 18, 190);
    }
  }
  race.pickups.rockets = rockets.filter((r) => !r.dead);
}

export function activateItem(race, kart) {
  if (!kart.item || kart.itemTimer > 0 || race.phase !== 'race') return false;
  const item = kart.item;
  kart.item = null;
  if (item === 'chili') {
    kart.boost = Math.max(kart.boost, 1.9);
    race.particles.burst(kart.x, kart.y, '#ef4444', 20, 220);
    race.events.push({ type: 'boost', kart });
  } else if (item === 'bubble') {
    kart.shield = 9;
    race.events.push({ type: 'shield', kart });
  } else if (item === 'magnet') {
    kart.magnet = 7;
    race.events.push({ type: 'magnet', kart });
  } else if (item === 'ink') {
    const bx = kart.x - Math.cos(kart.angle) * 44;
    const by = kart.y - Math.sin(kart.angle) * 44;
    race.pickups.slicks.push({ x: bx, y: by, owner: kart.id, age: 0, dead: false });
    race.events.push({ type: 'ink', kart });
  } else if (item === 'rocket') {
    race.pickups.rockets.push({
      x: kart.x + Math.cos(kart.angle) * 46,
      y: kart.y + Math.sin(kart.angle) * 46,
      angle: kart.angle, speed: 640, owner: kart.id, age: 0, dead: false,
    });
    race.particles.burst(kart.x, kart.y, '#fb7185', 12, 150);
    race.events.push({ type: 'rocket', kart });
  }
  return true;
}
