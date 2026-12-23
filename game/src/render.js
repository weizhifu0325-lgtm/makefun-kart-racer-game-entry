// Drawing Lantern Bay: a prerendered harbour (water, island, road,
// kerbs, stalls, palms, lighthouse) under live karts, item lanterns,
// coins, ink and particles. Dusk light, long shadows, bright paint.

import { TRACK_HALF_WIDTH, clamp } from './config.js';

export const WORLD = { minX: -1550, minY: -1550, w: 3100, h: 3100 };

function pathFromSamples(ctx, samples, offset = 0) {
  ctx.beginPath();
  samples.forEach((s, i) => {
    const x = s.x + s.nx * offset, y = s.y + s.ny * offset;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function drawPalm(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.s, p.s);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, 8); ctx.quadraticCurveTo(16, -12, 24, -30); ctx.stroke();
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -20, 16, -38); ctx.stroke();
  ctx.strokeStyle = '#2d9d5f';
  ctx.lineWidth = 6;
  for (let i = 0; i < 7; i++) {
    const a = p.lean + i / 7 * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(16, -38);
    ctx.quadraticCurveTo(16 + Math.cos(a) * 26, -38 + Math.sin(a) * 20 - 8, 16 + Math.cos(a) * 44, -38 + Math.sin(a) * 34 + 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b4423';
  ctx.beginPath(); ctx.arc(12, -34, 5, 0, 7); ctx.arc(20, -33, 5, 0, 7); ctx.fill();
  ctx.restore();
}

function drawStall(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.r + Math.PI / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(-34, -20, 76, 52);
  ctx.fillStyle = '#7c4a2d';
  ctx.fillRect(-38, -26, 76, 48);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#fff7e6' : `hsl(${s.hue} 78% 55%)`;
    ctx.fillRect(-42 + i * 14, -34, 14, 30);
  }
  ctx.fillStyle = '#ffd93d';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-26 + i * 13, 8, 5.5, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ff6b9d';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-20 + i * 13, 18, 5, 0, 7); ctx.fill(); }
  ctx.restore();
}

function drawLighthouse(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(16, 20, 62, 26, 0.4, 0, 7); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#f8fafc' : '#e4572e';
    const w = 44 - i * 4;
    ctx.fillRect(-w / 2, -i * 34 - 34, w, 34);
  }
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-17, -196, 34, 26);
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath(); ctx.arc(0, -183, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.moveTo(-22, -196); ctx.lineTo(0, -224); ctx.lineTo(22, -196); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function prerenderWorld(track, scenery) {
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const ctx = c.getContext('2d');
  ctx.translate(-WORLD.minX, -WORLD.minY);

  const water = ctx.createRadialGradient(0, 0, 300, 0, 0, 1700);
  water.addColorStop(0, '#155e75');
  water.addColorStop(0.6, '#0e4a63');
  water.addColorStop(1, '#082f45');
  ctx.fillStyle = water;
  ctx.fillRect(WORLD.minX, WORLD.minY, WORLD.w, WORLD.h);
  ctx.strokeStyle = 'rgba(165,243,252,0.16)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  let seed = 777;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 340; i++) {
    const x = WORLD.minX + rand() * WORLD.w, y = WORLD.minY + rand() * WORLD.h;
    ctx.beginPath(); ctx.arc(x, y, 12 + rand() * 26, rand() * 3, rand() * 2 + 1.2); ctx.stroke();
  }
  for (const b of scenery.buoys) {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(b.x, b.y, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff7e6';
    ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, 7); ctx.fill();
  }

  // Island: sand rim, grass, then the road itself, all as fat strokes
  // of the same centre line so they can never disagree.
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  pathFromSamples(ctx, track.samples);
  ctx.strokeStyle = '#e8cf9a'; ctx.lineWidth = TRACK_HALF_WIDTH * 2 + 300; ctx.stroke();
  pathFromSamples(ctx, track.samples);
  ctx.strokeStyle = '#3f9e57'; ctx.lineWidth = TRACK_HALF_WIDTH * 2 + 220; ctx.stroke();
  pathFromSamples(ctx, track.samples);
  ctx.strokeStyle = '#35914d'; ctx.lineWidth = TRACK_HALF_WIDTH * 2 + 130; ctx.stroke();
  for (let i = 0; i < 500; i++) {
    const s = track.samples[Math.floor(rand() * track.samples.length)];
    const side = rand() > 0.5 ? 1 : -1;
    const off = TRACK_HALF_WIDTH + 24 + rand() * 120;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,60,20,0.14)';
    ctx.beginPath(); ctx.arc(s.x + s.nx * side * off, s.y + s.ny * side * off, 3 + rand() * 7, 0, 7); ctx.fill();
  }

  // Kerbs: alternating red and cream blocks along both edges.
  for (const side of [-1, 1]) {
    for (let i = 0; i < track.samples.length; i += 6) {
      const a = track.samples[i], b = track.samples[(i + 6) % track.samples.length];
      ctx.strokeStyle = (i / 6) % 2 ? '#f8fafc' : '#dc2626';
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(a.x + a.nx * side * (TRACK_HALF_WIDTH + 4), a.y + a.ny * side * (TRACK_HALF_WIDTH + 4));
      ctx.lineTo(b.x + b.nx * side * (TRACK_HALF_WIDTH + 4), b.y + b.ny * side * (TRACK_HALF_WIDTH + 4));
      ctx.stroke();
    }
  }
  pathFromSamples(ctx, track.samples);
  ctx.strokeStyle = '#3d4451'; ctx.lineWidth = TRACK_HALF_WIDTH * 2; ctx.stroke();
  pathFromSamples(ctx, track.samples);
  ctx.strokeStyle = '#454e5e'; ctx.lineWidth = TRACK_HALF_WIDTH * 2 - 26; ctx.stroke();
  ctx.setLineDash([34, 40]);
  pathFromSamples(ctx, track.samples);
  ctx.strokeStyle = 'rgba(255,247,230,0.55)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.setLineDash([]);

  // Start/finish chequer band and the eight grid slots behind it.
  const s0 = track.samples[0];
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(Math.atan2(s0.ty, s0.tx));
  const cell = TRACK_HALF_WIDTH * 2 / 8;
  for (let r = 0; r < 2; r++) for (let col = 0; col < 8; col++) {
    ctx.fillStyle = (r + col) % 2 ? '#111827' : '#f8fafc';
    ctx.fillRect(-cell + r * cell, -TRACK_HALF_WIDTH + col * cell, cell, cell);
  }
  ctx.restore();
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 2), col = i % 2 === 0 ? -38 : 38;
    const idx = track.samples.length - 26 - row * 13;
    const s = track.samples[idx];
    ctx.save();
    ctx.translate(s.x + s.nx * col, s.y + s.ny * col);
    ctx.rotate(Math.atan2(s.ty, s.tx));
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4;
    ctx.strokeRect(-26, -19, 52, 38);
    ctx.restore();
  }

  for (const crate of scenery.crates) {
    ctx.save();
    ctx.translate(crate.x, crate.y);
    ctx.rotate(crate.r);
    ctx.scale(crate.s, crate.s);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(-20, -14, 46, 42);
    ctx.fillStyle = '#a9743f'; ctx.fillRect(-23, -23, 46, 46);
    ctx.strokeStyle = '#7c4a2d'; ctx.lineWidth = 5;
    ctx.strokeRect(-23, -23, 46, 46);
    ctx.beginPath(); ctx.moveTo(-23, -23); ctx.lineTo(23, 23); ctx.moveTo(23, -23); ctx.lineTo(-23, 23); ctx.stroke();
    ctx.restore();
  }
  for (const stall of scenery.stalls) drawStall(ctx, stall);
  for (const palm of scenery.palms) drawPalm(ctx, palm);
  drawLighthouse(ctx, 1180, -1150);
  drawLighthouse(ctx, -1240, 1080);

  // Gantry over the start line with the race name.
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(Math.atan2(s0.ty, s0.tx) + Math.PI / 2);
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(-TRACK_HALF_WIDTH - 46, -12, 20, 24);
  ctx.fillRect(TRACK_HALF_WIDTH + 26, -12, 20, 24);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(-TRACK_HALF_WIDTH - 52, -34, (TRACK_HALF_WIDTH + 52) * 2, 44);
  ctx.fillStyle = '#ffe66d';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('🏮 LANTERN BAY GP 🏮', 0, -11);
  ctx.restore();

  return c;
}

export function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(5, 9, 30, 19, kart.angle, 0, 7); ctx.fill();
  ctx.rotate(kart.angle);

  // Wheels, front pair visibly steering.
  ctx.fillStyle = '#16181d';
  for (const [wx, wy, front] of [[16, -19, 1], [16, 19, 1], [-17, -20, 0], [-17, 20, 0]]) {
    ctx.save();
    ctx.translate(wx, wy);
    if (front) ctx.rotate(kart.steerVis);
    ctx.beginPath(); ctx.roundRect(-9, -6, 18, 12, 4); ctx.fill();
    ctx.fillStyle = '#9ca3af';
    ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#16181d';
    ctx.restore();
  }
  // Body: nose cone, side pods, seat, spoiler.
  ctx.fillStyle = kart.body;
  ctx.beginPath(); ctx.roundRect(-24, -17, 52, 34, 12); ctx.fill();
  ctx.fillStyle = kart.trim;
  ctx.beginPath(); ctx.roundRect(12, -11, 20, 22, 8); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-30, -22, 10, 44, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(20, 0, 6.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.font = '900 9px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.id + 1), 20, 0.5);
  // Driver: shoulders, head, helmet stripe.
  ctx.fillStyle = kart.trim;
  ctx.beginPath(); ctx.ellipse(-6, 0, 12, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = kart.skin;
  ctx.beginPath(); ctx.arc(-4, 0, 9.5, 0, 7); ctx.fill();
  ctx.fillStyle = kart.hat;
  ctx.beginPath(); ctx.arc(-4, 0, 9.5, Math.PI * 0.55, Math.PI * 1.45); ctx.fill();
  ctx.fillRect(-13.5, -9.5, 5, 19);
  ctx.fillStyle = '#111827';
  ctx.beginPath(); ctx.arc(2.5, -3.4, 1.7, 0, 7); ctx.arc(2.5, 3.4, 1.7, 0, 7); ctx.fill();
  // Exhausts.
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(-31, -9, 6, 5); ctx.fillRect(-31, 4, 6, 5);
  ctx.restore();

  if (kart.shield > 0) {
    const pulse = 1 + Math.sin(time * 6 + kart.id) * 0.06;
    ctx.save();
    ctx.translate(kart.x, kart.y);
    ctx.fillStyle = 'rgba(125,211,252,0.20)';
    ctx.strokeStyle = 'rgba(186,230,253,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 42 * pulse, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-15, -17, 11, 6, -0.7, 0, 7); ctx.fill();
    ctx.restore();
  }
  if (kart.spin > 0) {
    ctx.save();
    ctx.translate(kart.x, kart.y - 40);
    ctx.font = '22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💫', Math.sin(time * 14) * 12, Math.cos(time * 14) * 4);
    ctx.restore();
  }
}

export function drawPickups(ctx, race, time) {
  // Lantern rockets in flight: a glowing paper lantern with fins,
  // nose cone and a spark trail, wobbling like it is enjoying itself.
  for (const r of race.pickups.rockets || []) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.angle + Math.sin(time * 22 + r.owner) * 0.05);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
    glow.addColorStop(0, 'rgba(251,113,133,0.55)');
    glow.addColorStop(1, 'rgba(251,113,133,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.fill();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(-16, 0); ctx.lineTo(-30, -13); ctx.lineTo(-26, 0); ctx.lineTo(-30, 13);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath(); ctx.ellipse(0, 0, 24, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath(); ctx.ellipse(4, 0, 15, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(22, -7); ctx.lineTo(36, 0); ctx.lineTo(22, 7);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#881337';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('福', 2, 1);
    ctx.restore();
  }
  for (const slick of race.pickups.slicks) {
    ctx.save();
    ctx.translate(slick.x, slick.y);
    ctx.fillStyle = 'rgba(30,27,75,0.88)';
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 21, slick.x % 3, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(129,140,248,0.55)';
    ctx.beginPath(); ctx.ellipse(-8, -5, 13, 7, 0.4, 0, 7); ctx.fill();
    ctx.restore();
  }
  for (const coin of race.pickups.coins) {
    if (!coin.active) continue;
    const squash = Math.abs(Math.cos(time * 3.4 + coin.phase));
    ctx.save();
    ctx.translate(coin.x, coin.y + Math.sin(time * 2.6 + coin.phase) * 3);
    ctx.scale(0.3 + squash * 0.7, 1);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd93d';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('¢', 0, 1);
    ctx.restore();
  }
  for (const box of race.pickups.boxes) {
    if (!box.active) continue;
    const bob = Math.sin(time * 3 + box.phase) * 5;
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    ctx.rotate(Math.sin(time * 2 + box.phase) * 0.14);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
    glow.addColorStop(0, 'rgba(255,214,64,0.5)');
    glow.addColorStop(1, 'rgba(255,214,64,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.roundRect(-19, -23, 38, 46, 12); ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.roundRect(-15, -19, 30, 38, 9); ctx.fill();
    ctx.fillStyle = '#fff7e6';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 1);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-8, -29, 16, 7);
    ctx.restore();
  }
}

// Animated crowd stands: terraces of bobbing fans who jump higher
// when the player kart is near, flags waving, banner across the top.
export function drawStands(ctx, scenery, race, time) {
  const player = race.karts[0];
  for (const stand of scenery.stands || []) {
    const dist = Math.hypot(player.x - stand.x, player.y - stand.y);
    const excitement = Math.max(0.25, Math.min(1.6, 900 / Math.max(220, dist)));
    ctx.save();
    ctx.translate(stand.x, stand.y);
    ctx.rotate(stand.angle + Math.PI / 2);
    // Terrace steps.
    for (let row = 0; row < 3; row++) {
      ctx.fillStyle = ['#7c4a2d', '#8f5a36', '#a56a40'][row];
      ctx.beginPath();
      ctx.roundRect(-118, -34 + row * 26, 236, 24, 6);
      ctx.fill();
    }
    // Banner with bunting.
    ctx.fillStyle = `hsl(${stand.bannerHue}, 70%, 42%)`;
    ctx.beginPath();
    ctx.roundRect(-118, -72, 236, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff7e6';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏮 LANTERN BAY 🏮', 0, -56);
    for (let i = 0; i < 12; i++) {
      const bx = -110 + i * 20;
      ctx.fillStyle = `hsl(${(stand.bannerHue + i * 37) % 360}, 85%, 62%)`;
      ctx.beginPath();
      ctx.moveTo(bx, -42);
      ctx.lineTo(bx + 16, -42);
      ctx.lineTo(bx + 8, -28 + Math.sin(time * 5 + i) * 2);
      ctx.closePath();
      ctx.fill();
    }
    // Fans: body blob, head, occasional flag.
    for (const fan of stand.fans) {
      const fx = -104 + fan.seat * 26;
      const fy = -22 + fan.row * 26;
      const bounce = Math.abs(Math.sin(time * (3 + excitement * 2.4) + fan.phase)) * 5 * excitement;
      ctx.fillStyle = `hsl(${fan.hue}, 65%, 55%)`;
      ctx.beginPath();
      ctx.roundRect(fx - 8, fy - bounce, 16, 15, 6);
      ctx.fill();
      ctx.fillStyle = ['#f2c49b', '#8d5524', '#ffdbac', '#c68642'][fan.seat % 4];
      ctx.beginPath();
      ctx.arc(fx, fy - 7 - bounce, 6.5, 0, Math.PI * 2);
      ctx.fill();
      if (fan.flag) {
        const wave = Math.sin(time * 7 + fan.phase) * 4;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx + 8, fy - 4 - bounce);
        ctx.lineTo(fx + 8, fy - 30 - bounce);
        ctx.stroke();
        ctx.fillStyle = `hsl(${(fan.hue + 140) % 360}, 85%, 60%)`;
        ctx.beginPath();
        ctx.moveTo(fx + 8, fy - 30 - bounce);
        ctx.lineTo(fx + 26, fy - 25 - bounce + wave);
        ctx.lineTo(fx + 8, fy - 19 - bounce);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

export function drawLanterns(ctx, scenery, time) {
  for (const l of scenery.lanterns) {
    const flicker = 0.82 + Math.sin(time * 7 + l.phase) * 0.18;
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -22); ctx.stroke();
    const glow = ctx.createRadialGradient(0, -30, 2, 0, -30, 52 * flicker);
    glow.addColorStop(0, `hsla(${l.hue} 95% 68% / 0.55)`);
    glow.addColorStop(1, `hsla(${l.hue} 95% 68% / 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -30, 52 * flicker, 0, 7); ctx.fill();
    ctx.fillStyle = `hsl(${l.hue} 92% 60%)`;
    ctx.beginPath(); ctx.ellipse(0, -30, 13, 16, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,30,10,0.5)';
    ctx.lineWidth = 2;
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(dx, -45); ctx.quadraticCurveTo(dx * 1.5, -30, dx, -15); ctx.stroke(); }
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(-6, -49, 12, 5); ctx.fillRect(-6, -16, 12, 5);
    ctx.restore();
  }
}

export function drawNameTags(ctx, race) {
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const kart of race.karts) {
    if (kart.isPlayer) continue;
    const label = `${kart.place} ${kart.name}`;
    const w = ctx.measureText(label).width + 16;
    ctx.fillStyle = 'rgba(8,25,38,0.72)';
    ctx.beginPath(); ctx.roundRect(kart.x - w / 2, kart.y - 58, w, 22, 11); ctx.fill();
    ctx.fillStyle = kart.body;
    ctx.beginPath(); ctx.arc(kart.x - w / 2 + 11, kart.y - 47, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(label, kart.x + 6, kart.y - 42);
  }
}

export function cameraFor(race, dt) {
  const player = race.karts[0];
  const lookX = player.x + Math.cos(player.angle) * clamp(player.speed, 0, 430) * 0.34;
  const lookY = player.y + Math.sin(player.angle) * clamp(player.speed, 0, 430) * 0.34
    + (race.phase === 'title' ? 150 : 0);
  if (!race.camera) race.camera = { x: lookX, y: lookY, zoom: 1.02 };
  const k = 1 - Math.exp(-dt * 4.2);
  race.camera.x += (lookX - race.camera.x) * k;
  race.camera.y += (lookY - race.camera.y) * k;
  const targetZoom = race.phase === 'title' ? 0.86 : 1.04 - clamp(Math.abs(player.speed) / 430, 0, 1) * 0.13;
  race.camera.zoom += (targetZoom - race.camera.zoom) * (1 - Math.exp(-dt * 2.2));
  return race.camera;
}
