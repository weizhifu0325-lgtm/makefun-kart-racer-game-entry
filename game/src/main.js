// Lantern Bay Kart Grand Prix — race direction.
// Title on the grid, countdown with a rocket-start window, three laps
// of item-box harbour racing against seven rivals, live standings,
// and a results podium. ?shot=grid|race|items|finish stages the four
// dossier screenshots from real gameplay states; ?autotest=1 drives
// the player kart with the rival brain to prove the race completes.

import { VIEW_W, VIEW_H, TOTAL_LAPS, ITEMS, DIFFICULTIES, ordinal } from './config.js';
import { HarbourWeather } from './weather.js';
import { RaceCommentary } from './commentary.js';
import { buildTrack, buildScenery, pointAt } from './track.js';
import { makeKarts, updateKarts } from './karts.js';
import { buildPickups, updatePickups, activateItem } from './items.js';
import { Particles } from './particles.js';
import { KartAudio } from './audio.js';
import { Input } from './input.js';
import { prerenderWorld, drawKart, drawPickups, drawLanterns, drawStands, drawNameTags, cameraFor, WORLD } from './render.js';
import { drawHud, drawTitle, drawCountdown, drawResults, drawPaused } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const autotest = params.get('autotest') === '1';

const track = buildTrack();
const scenery = buildScenery(track);
const worldCanvas = prerenderWorld(track, scenery);
const audio = new KartAudio();
const input = new Input(canvas);

const weather = new HarbourWeather(WORLD);
const commentary = new RaceCommentary();

// Garage paint shelf: press C on the title screen to respray Pip's
// kart. Pure vanity, deeply important.
const PAINTS = [
  { body: '#ffcf3f', trim: '#e4572e', name: 'Harbour Gold' },
  { body: '#38bdf8', trim: '#075985', name: 'Lagoon Blue' },
  { body: '#a78bfa', trim: '#4c1d95', name: 'Dusk Violet' },
  { body: '#4ade80', trim: '#166534', name: 'Seaweed Green' },
  { body: '#fb7185', trim: '#881337', name: 'Festival Rose' },
  { body: '#f8fafc', trim: '#0f172a', name: 'Lighthouse White' },
];

const race = {
  track, scenery, weather, commentary,
  difficulty: 1, paint: 0,
  karts: makeKarts(track),
  pickups: buildPickups(track),
  particles: new Particles(),
  events: [],
  phase: 'title',
  time: 0, wallTime: 0, countdown: 0, countdownStep: 4,
  standings: [], playerProgress: 0,
  banner: null, toast: null, camera: null,
  autopilot: autotest, paused: false, finishedAt: null,
  useItem: (kart) => activateItem(race, kart),
};
race.standings = [...race.karts];

function banner(text, sub = '', color = '#ffd93d', seconds = 2.2) {
  race.banner = { text, sub, color, until: race.wallTime + seconds };
}
function toast(text, seconds = 2.6) {
  race.toast = { text, until: race.wallTime + seconds };
}
function announce(text) { statusEl.textContent = text; }

function applyPaint() {
  const paint = PAINTS[race.paint];
  race.karts[0].body = paint.body;
  race.karts[0].trim = paint.trim;
}

function resetRace() {
  race.karts = makeKarts(track, DIFFICULTIES[race.difficulty].skillScale);
  applyPaint();
  race.pickups = buildPickups(track);
  race.particles = new Particles();
  race.events = [];
  race.time = 0;
  race.finishedAt = null;
  race.banner = null;
  race.toast = null;
  race.camera = null;
  race.standings = [...race.karts];
}

function startCountdown() {
  resetRace();
  race.phase = 'countdown';
  race.countdown = 3.55;
  race.countdownStep = 4;
  announce('Countdown. Hold accelerate and release on GO for a rocket start.');
}

function handleEvents() {
  for (const e of race.events) {
    commentary.handleEvent(e, race.wallTime);
    const player = race.karts[0];
    if (e.type === 'coin' && e.kart.isPlayer) audio.coin();
    if (e.type === 'itemBox' && e.kart.isPlayer) {
      audio.itemBox();
      toast(`${ITEMS[e.item].icon} ${ITEMS[e.item].label} — ${ITEMS[e.item].blurb}`);
    }
    if (e.type === 'boost' && e.kart.isPlayer) audio.boost();
    if (e.type === 'driftBoost' && e.kart.isPlayer) { audio.boost(); toast('💨 Drift boost!'); }
    if (e.type === 'shield' && e.kart.isPlayer) audio.shield();
    if (e.type === 'spin') {
      if (e.kart.isPlayer) { audio.spin(); banner('🦑 INKED!', 'You spun out — bubble shields block ink', '#a5b4fc', 1.6); }
      else if (Math.hypot(e.kart.x - player.x, e.kart.y - player.y) < 700) toast(`🦑 ${e.kart.name} spun out on ink!`);
    }
    if (e.type === 'shieldPop' && e.kart.isPlayer) { audio.shield(); toast('🫧 Bubble shield saved you!'); }
    if (e.type === 'rocket') {
      if (e.kart.isPlayer) { audio.rocket(); toast('🎆 Lantern rocket away!'); }
      else if (Math.hypot(e.kart.x - player.x, e.kart.y - player.y) < 800) toast(`🎆 ${e.kart.name} fired a lantern rocket!`);
    }
    if (e.type === 'slipstream' && e.kart.isPlayer) { audio.slipstream(); toast('💨 Slipstream burst!'); }
    if (e.type === 'bump' && e.kart.isPlayer) audio.bump();
    if (e.type === 'lap' && e.kart.isPlayer) {
      audio.lap(e.finalLap);
      banner(e.finalLap ? '🔔 FINAL LAP!' : `LAP ${e.kart.lap} / ${TOTAL_LAPS}`,
        e.finalLap ? 'Everything you have got, Pip!' : `Last lap ${e.kart.lastLap.toFixed(1)}s — ${ordinal(e.kart.place)} place`,
        e.finalLap ? '#fb8500' : '#ffd93d');
      announce(e.finalLap ? 'Final lap.' : `Lap ${e.kart.lap} of ${TOTAL_LAPS}.`);
    }
    if (e.type === 'finish') {
      if (e.kart.isPlayer) {
        race.phase = 'results';
        race.finishedAt = race.time;
        audio.fanfare();
        race.particles.confetti(e.kart.x, e.kart.y, 120);
        announce(`Finished ${ordinal(e.kart.place)} of ${race.karts.length}.`);
      } else {
        toast(`🏁 ${e.kart.name} finished ${ordinal(e.kart.place)}`);
      }
    }
  }
  race.events = [];
}

function emitKartParticles(dt) {
  for (const kart of race.karts) {
    const bx = kart.x - Math.cos(kart.angle) * 26;
    const by = kart.y - Math.sin(kart.angle) * 26;
    if (kart.boost > 0 && Math.random() < 0.85) race.particles.flame(bx, by, kart.angle);
    if (kart.drifting && Math.random() < 0.8) {
      race.particles.smoke(bx + (Math.random() - 0.5) * 22, by + (Math.random() - 0.5) * 22);
      if (kart.driftCharge > 0.55) race.particles.burst(bx, by, '#ffd93d', 1, 70, 0.35, 3);
    }
    if (kart.offRoad && Math.abs(kart.speed) > 120 && Math.random() < 0.5) {
      race.particles.smoke(kart.x, kart.y, 'rgba(190,160,110,0.45)');
    }
    if (kart.inSlipstream && Math.random() < 0.9) {
      race.particles.wind(kart.x, kart.y, kart.angle, 0.4 + kart.slipCharge);
    }
  }
}

let lastPlace = 8;
let wrongWayBeepAt = 0;
function update(dt) {
  race.wallTime += dt;
  if (input.consume('m')) { audio.ensure(); audio.setMuted(!audio.muted); toast(audio.muted ? '🔇 Sound off' : '🔊 Sound on'); }
  if (input.consume('p') && (race.phase === 'race' || race.phase === 'countdown')) race.paused = !race.paused;
  if (race.paused) { input.endFrame(); return; }
  if (input.consume('r') && race.phase !== 'title') startCountdown();

  weather.update(dt, race.wallTime);

  if (race.phase === 'title' || race.phase === 'results') {
    for (let i = 0; i < DIFFICULTIES.length; i++) {
      if (input.consume(DIFFICULTIES[i].key)) {
        race.difficulty = i;
        audio.ensure();
        audio.itemBox();
        announce(`Difficulty ${DIFFICULTIES[i].name}: ${DIFFICULTIES[i].blurb}.`);
      }
    }
    if (input.consume('c')) {
      race.paint = (race.paint + 1) % PAINTS.length;
      applyPaint();
      audio.ensure();
      audio.coin();
      announce(`Paint: ${PAINTS[race.paint].name}.`);
    }
    if (input.consume('enter', ' ') || race.tapStart) {
      race.tapStart = false;
      audio.ensure();
      startCountdown();
    }
    race.particles.update(dt);
    input.endFrame();
    return;
  }

  if (race.phase === 'countdown') {
    race.countdown -= dt;
    const step = Math.ceil(race.countdown - 0.55);
    if (step !== race.countdownStep && step >= 0) {
      race.countdownStep = step;
      audio.ensure();
      audio.countdown(step === 0);
    }
    if (race.countdown <= 0) {
      race.phase = 'race';
      const player = race.karts[0];
      if (input.gas && !race.autopilot) {
        player.boost = 0.9;
        banner('🚀 ROCKET START!', '', '#4ade80', 1.4);
        audio.boost();
      } else {
        banner('GO!', 'First item lanterns are up the road', '#4ade80', 1.2);
      }
      lastPlace = player.place;
    }
    input.endFrame();
    return;
  }

  race.time += dt;
  if (input.consume(' ') && !race.autopilot) activateItem(race, race.karts[0]);
  const control = { steer: input.steer, gas: input.gas, brake: input.brake, drift: input.drift };
  updateKarts(race, dt, control);
  updatePickups(race, dt);
  emitKartParticles(dt);
  race.particles.update(dt);
  handleEvents();

  const player = race.karts[0];
  commentary.update(race.wallTime, race.phase === 'race');
  if (player.place < lastPlace && race.time > 4) {
    toast(`⬆️ Up to ${ordinal(player.place)}!`);
    commentary.handleOvertake(player, race.wallTime);
  }
  if (player.place > lastPlace && race.time > 4 && player.spin <= 0) toast(`⬇️ Down to ${ordinal(player.place)} — fight back!`);
  lastPlace = player.place;
  if (player.wrongWay > 0.45 && race.wallTime - wrongWayBeepAt > 1.1) {
    wrongWayBeepAt = race.wallTime;
    audio.wrongWay();
    announce('Wrong way. Turn around.');
  }
  audio.engine(player.speed / 430, player.drifting, race.phase === 'race');
  input.endFrame();
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}

function draw() {
  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#082f45';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW_W * scale) / 2, (canvas.height - VIEW_H * scale) / 2);

  const cam = cameraFor(race, 1 / 60);
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  ctx.drawImage(worldCanvas, WORLD.minX, WORLD.minY);
  drawStands(ctx, scenery, race, race.wallTime);
  drawPickups(ctx, race, race.wallTime);
  drawLanterns(ctx, scenery, race.wallTime);
  weather.drawMist(ctx, race.wallTime);
  for (const kart of [...race.karts].sort((a, b) => a.y - b.y)) drawKart(ctx, kart, race.wallTime);
  drawNameTags(ctx, race);
  race.particles.draw(ctx);
  weather.drawAir(ctx, race.wallTime);
  ctx.restore();

  // Dusk vignette.
  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vig.addColorStop(0, 'rgba(10,20,50,0)');
  vig.addColorStop(1, 'rgba(10,20,50,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (race.phase === 'title') drawTitle(ctx, race);
  else if (race.phase === 'results') drawResults(ctx, race);
  else {
    drawHud(ctx, race);
    if (race.phase === 'countdown') drawCountdown(ctx, race);
  }
  if (race.paused) drawPaused(ctx);
}

// --- Screenshot staging: real states, fast-forwarded deterministically.
function stageShot(name) {
  resetRace();
  if (name === 'grid') {
    race.phase = 'title';
    race.wallTime = 1.2;
    return;
  }
  race.phase = 'race';
  race.autopilot = true;
  const seconds = name === 'race' ? 16 : name === 'items' ? 34 : 400;
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) {
    race.wallTime += dt;
    race.time += dt;
    updateKarts(race, dt, { steer: 0, gas: true, brake: false, drift: false });
    updatePickups(race, dt);
    race.particles.update(dt);
    race.events = [];
    if (name === 'finish' && race.karts[0].finishTime != null) break;
    if (name === 'items' && t > seconds - 2.5) {
      // Guarantee the money shot: player mid-boost with shield up,
      // rivals around, item slot full.
      const p = race.karts[0];
      p.boost = Math.max(p.boost, 1.2);
      p.shield = Math.max(p.shield, 6);
      if (!p.item) p.item = 'rocket';
      p.itemTimer = 0;
      p.inSlipstream = true;
      p.slipCharge = Math.max(p.slipCharge, 0.8);
      // A rival's lantern rocket mid-flight, sparks and all.
      if (race.pickups.rockets.length === 0) {
        race.pickups.rockets.push({
          x: p.x + Math.cos(p.angle) * 190, y: p.y + Math.sin(p.angle) * 190,
          angle: p.angle, speed: 640, owner: 1, age: 0.4, dead: false,
        });
      }
    }
  }
  emitKartParticles(0.016);
  for (let i = 0; i < 14; i++) emitKartParticles(0.016);
  race.camera = null;
  cameraFor(race, 10);
  if (name === 'race') banner(`${ordinal(race.karts[0].place).toUpperCase()} PLACE!`, 'Drift the hairpin, grab the lanterns', '#ffd93d', 99);
  if (name === 'items') toast('🎆 LANTERN ROCKET — SPACE to fire it!', 99);
  if (name === 'finish') {
    race.phase = 'results';
    race.particles.confetti(race.karts[0].x, race.karts[0].y, 110);
    for (let i = 0; i < 40; i++) race.particles.update(1 / 60);
  }
  race.autopilot = false;
}

canvas.addEventListener('pointerdown', () => {
  audio.ensure();
  if (race.phase === 'title' || race.phase === 'results') race.tapStart = true;
});
window.addEventListener('resize', resize);
resize();

if (shot) {
  stageShot(shot);
  draw();
  document.title = `shot:${shot} place=${race.karts[0].place} lap=${race.karts[0].lap} time=${race.time.toFixed(1)}`;
} else if (autotest) {
  // Headless proof: autopilot the whole Grand Prix at 60 Hz steps.
  startCountdown();
  race.phase = 'race';
  race.autopilot = true;
  const dt = 1 / 60;
  let guard = 0;
  while (race.karts[0].finishTime == null && guard < 60 * 600) {
    race.wallTime += dt;
    race.time += dt;
    updateKarts(race, dt, { steer: 0, gas: true, brake: false, drift: false });
    updatePickups(race, dt);
    race.particles.update(dt);
    race.events = [];
    guard++;
  }
  const p = race.karts[0];
  const finished = race.karts.filter((k) => k.finishTime != null).length;
  document.title = `autotest:finished=${p.finishTime != null} place=${p.place} time=${p.finishTime?.toFixed(1)} bestLap=${p.bestLap?.toFixed(1)} coins=${p.coins} fieldFinished=${finished}`;
  statusEl.textContent = document.title;
  draw();
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

window.__lanternBay = { race, track, startCountdown };
