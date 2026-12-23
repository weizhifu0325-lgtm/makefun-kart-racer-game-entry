// Kart physics and rival brains. Karts are little arcade machines:
// grip, drift with a chargeable release boost, off-road drag on the
// pier planks, bumpable rivals, and AI that follows a wobbly racing
// line, brakes for hairpins and spends its items like it means it.

import { RACERS, TOTAL_LAPS, SLIPSTREAM, clamp, angleWrap } from './config.js';
import { nearestSample, pointAt } from './track.js';

const TOP_SPEED = 430;
const BOOST_SPEED = 585;

export function makeKarts(track, skillScale = 1) {
  return RACERS.map((r, i) => {
    const row = Math.floor(i / 2);
    const col = i % 2 === 0 ? -38 : 38;
    const idx = track.samples.length - 26 - row * 13;
    const p = pointAt(track, idx, col);
    return {
      id: i, ...r, isPlayer: i === 0,
      x: p.x, y: p.y, angle: p.angle, speed: 0, steerVis: 0,
      sampleIndex: ((idx % track.samples.length) + track.samples.length) % track.samples.length,
      lateral: col, progress: -26 - row * 13, lap: 1, lapStart: 0,
      bestLap: null, lastLap: null, finishTime: null, place: i + 1,
      item: null, itemTimer: 0, boost: 0, shield: 0, magnet: 0, spin: 0,
      drifting: false, driftCharge: 0, driftDir: 0, coins: 0,
      slipCharge: 0, inSlipstream: false, wrongWay: 0, headingHome: 1,
      skill: i === 0 ? 1 : (0.9 + ((i * 37) % 10) / 62) * skillScale,
      lineOffset: ((i * 53) % 90) - 45,
      aiItemDelay: 2 + (i % 4), wobble: i * 1.7, offRoad: false,
      trail: [],
    };
  });
}

export function resetKartToGrid(kart, track) {
  const fresh = makeKarts(track)[kart.id];
  Object.assign(kart, fresh);
}

function driveKart(kart, control, dt, track, events) {
  const near = nearestSample(track, kart.x, kart.y, kart.sampleIndex);
  const n = track.samples.length;
  let delta = near.index - kart.sampleIndex;
  if (delta > n / 2) delta -= n;
  if (delta < -n / 2) delta += n;
  kart.progress += delta;
  kart.sampleIndex = near.index;
  kart.lateral = near.lateral;
  kart.offRoad = Math.abs(near.lateral) > track.halfWidth - 6;

  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += dt * 11;
    kart.speed = Math.max(0, kart.speed - 520 * dt);
    control = { steer: 0, gas: false, brake: false, drift: false };
  }

  const boosting = kart.boost > 0;
  if (kart.boost > 0) kart.boost -= dt;
  if (kart.shield > 0) kart.shield -= dt;
  if (kart.magnet > 0) kart.magnet -= dt;

  let top = (boosting ? BOOST_SPEED : TOP_SPEED) * (kart.isPlayer ? 1 : kart.skill);
  if (kart.offRoad && !boosting) top = Math.min(top, 205);

  if (control.gas) kart.speed += (boosting ? 460 : 300) * dt;
  else kart.speed -= 130 * dt;
  if (control.brake) kart.speed -= (kart.speed > 8 ? 520 : 190) * dt;
  kart.speed -= kart.speed * (kart.offRoad ? 0.85 : 0.32) * dt;
  kart.speed = clamp(kart.speed, -120, top);

  const speedRatio = clamp(Math.abs(kart.speed) / TOP_SPEED, 0, 1.4);
  const wantDrift = control.drift && Math.abs(kart.speed) > 215 && control.steer !== 0;
  if (wantDrift && !kart.drifting) { kart.drifting = true; kart.driftDir = control.steer; kart.driftCharge = 0; }
  if (kart.drifting) {
    if (!control.drift || Math.abs(kart.speed) < 150) {
      if (kart.driftCharge > 0.55) {
        kart.boost = Math.max(kart.boost, 0.55 + kart.driftCharge * 0.5);
        if (kart.isPlayer) events.push({ type: 'driftBoost', kart });
      }
      kart.drifting = false; kart.driftCharge = 0;
    } else {
      kart.driftCharge = Math.min(1.4, kart.driftCharge + dt);
    }
  }

  const steerPower = (kart.drifting ? 2.65 : 2.05) * clamp(speedRatio * 1.6, 0, 1);
  const steerInput = kart.drifting
    ? kart.driftDir * (0.72 + 0.45 * Math.max(0, control.steer * kart.driftDir))
    : control.steer;
  kart.angle += steerInput * steerPower * dt * (kart.speed < 0 ? -1 : 1);
  kart.steerVis += ((control.steer * 0.5) - kart.steerVis) * Math.min(1, dt * 12);

  const slip = kart.drifting ? kart.driftDir * 0.34 : 0;
  kart.x += Math.cos(kart.angle + slip) * kart.speed * dt;
  kart.y += Math.sin(kart.angle + slip) * kart.speed * dt;

  kart.trail.push({ x: kart.x, y: kart.y, drift: kart.drifting, boost: boosting });
  if (kart.trail.length > 26) kart.trail.shift();
}

export function aiControl(kart, track, race, dt) {
  const lookAhead = 26 + Math.abs(kart.speed) * 0.085;
  const wobble = Math.sin(race.time * 0.35 + kart.wobble) * 26;
  const target = pointAt(track, kart.sampleIndex + Math.round(lookAhead), clamp(kart.lineOffset + wobble, -58, 58));
  const wanted = Math.atan2(target.y - kart.y, target.x - kart.x);
  const diff = angleWrap(wanted - kart.angle);

  const ahead = track.samples[(kart.sampleIndex + 34) % track.samples.length];
  const here = track.samples[kart.sampleIndex];
  const curvature = Math.abs(angleWrap(Math.atan2(ahead.ty, ahead.tx) - Math.atan2(here.ty, here.tx)));
  const cornerSpeed = clamp(470 - curvature * 560, 215, 470) * kart.skill;

  // Gentle rubber-banding keeps the pack honest without cheating visibly.
  const gap = race.playerProgress - kart.progress;
  const catchUp = clamp(gap / 900, -0.045, 0.06);

  const control = {
    steer: clamp(diff * 2.4, -1, 1),
    gas: kart.speed < cornerSpeed * (1 + catchUp),
    brake: kart.speed > cornerSpeed + 55,
    drift: Math.abs(diff) > 0.62 && kart.speed > 300,
  };
  if (kart.item && race.phase === 'race') {
    kart.aiItemDelay -= dt;
    if (kart.aiItemDelay <= 0) {
      race.useItem(kart);
      kart.aiItemDelay = 2.5 + Math.random() * 3.5;
    }
  }
  return control;
}

// Slipstream + wrong-way sense. Drafting: sit in the pocket behind
// a rival at speed and a charge builds; full charge pops a boost.
// Wrong-way: compare the kart's nose with the track tangent where
// it stands — facing home for a beat raises the flag the HUD waves.
function updateDraftAndHeading(race, dt) {
  const { track, karts, events } = race;
  for (const kart of karts) {
    const sample = track.samples[kart.sampleIndex];
    const tangent = Math.atan2(sample.ty, sample.tx);
    kart.headingHome = Math.cos(angleWrap(kart.angle - tangent));
    if (race.phase === 'race' && kart.finishTime == null
        && kart.headingHome < -0.35 && Math.abs(kart.speed) > 60) {
      kart.wrongWay += dt;
    } else {
      kart.wrongWay = Math.max(0, kart.wrongWay - dt * 2.5);
    }

    kart.inSlipstream = false;
    if (race.phase !== 'race' || kart.finishTime != null
        || kart.speed < 250 || kart.spin > 0 || kart.boost > 0) {
      kart.slipCharge = Math.max(0, kart.slipCharge - dt * 0.8);
      continue;
    }
    for (const rival of karts) {
      if (rival === kart || rival.finishTime != null) continue;
      const dx = rival.x - kart.x, dy = rival.y - kart.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 52 || dist > SLIPSTREAM.range) continue;
      const off = Math.abs(angleWrap(Math.atan2(dy, dx) - kart.angle));
      if (off < SLIPSTREAM.cone && rival.speed > 200) {
        kart.inSlipstream = true;
        break;
      }
    }
    if (kart.inSlipstream) {
      kart.slipCharge += dt;
      if (kart.slipCharge >= SLIPSTREAM.chargeTime) {
        kart.slipCharge = 0;
        kart.boost = Math.max(kart.boost, SLIPSTREAM.boostSeconds);
        events.push({ type: 'slipstream', kart });
      }
    } else {
      kart.slipCharge = Math.max(0, kart.slipCharge - dt * 0.8);
    }
  }
}

export function updateKarts(race, dt, playerControl) {
  const { track, karts, events } = race;
  for (const kart of karts) {
    if (race.phase === 'countdown' || race.phase === 'title') {
      kart.speed = 0;
      continue;
    }
    let control;
    if (kart.finishTime != null) {
      control = aiControl(kart, track, race, dt);
      control.gas = kart.speed < 240;
    } else if (kart.isPlayer && !race.autopilot) {
      control = playerControl;
    } else {
      control = aiControl(kart, track, race, dt);
    }
    driveKart(kart, control, dt, track, events);
  }

  // Kart-on-kart bumps: soft separation, a little speed traded, no spin.
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0.01 && d2 < 46 * 46) {
        const d = Math.sqrt(d2), push = (46 - d) / 2;
        const ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const rel = Math.abs(a.speed - b.speed);
        if (rel > 90 && (a.isPlayer || b.isPlayer)) events.push({ type: 'bump', kart: a.isPlayer ? a : b });
        const avg = (a.speed + b.speed) / 2;
        a.speed += (avg - a.speed) * 0.25;
        b.speed += (avg - b.speed) * 0.25;
      }
    }
  }

  updateDraftAndHeading(race, dt);

  const n = track.samples.length;
  for (const kart of karts) {
    const lapNow = Math.floor(kart.progress / n) + 1;
    if (lapNow > kart.lap && kart.finishTime == null && race.phase === 'race') {
      const lapTime = race.time - kart.lapStart;
      kart.lastLap = lapTime;
      if (kart.bestLap == null || lapTime < kart.bestLap) kart.bestLap = lapTime;
      kart.lapStart = race.time;
      kart.lap = lapNow;
      if (lapNow > TOTAL_LAPS) {
        kart.finishTime = race.time;
        events.push({ type: 'finish', kart });
      } else if (kart.isPlayer) {
        events.push({ type: 'lap', kart, finalLap: lapNow === TOTAL_LAPS });
      }
    }
  }

  const ranked = [...karts].sort((a, b) => {
    if (a.finishTime != null && b.finishTime != null) return a.finishTime - b.finishTime;
    if (a.finishTime != null) return -1;
    if (b.finishTime != null) return 1;
    return b.progress - a.progress;
  });
  ranked.forEach((kart, i) => { kart.place = i + 1; });
  race.standings = ranked;
  race.playerProgress = karts[0].progress;
}
