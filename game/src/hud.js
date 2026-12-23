// Heads-up display and screens: position, lap, clock, speedometer,
// item slot, live standings, minimap, title, countdown and results.
// Everything the screenshots need to prove a complete kart racer.

import { VIEW_W, VIEW_H, TOTAL_LAPS, ITEMS, KEYS_HELP, DIFFICULTIES, formatTime, ordinal, clamp } from './config.js';

function panel(ctx, x, y, w, h, r = 16, fill = 'rgba(7,26,40,0.78)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,64,0.35)';
  ctx.lineWidth = 2; ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#f8fafc', align = 'left', weight = 800) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawMinimap(ctx, race) {
  const x = VIEW_W - 218, y = 18, w = 200, h = 200;
  panel(ctx, x, y, w, h, 18);
  const scale = 0.068;
  const cx = x + w / 2, cy = y + h / 2;
  ctx.strokeStyle = 'rgba(248,250,252,0.9)';
  ctx.lineWidth = 9; ctx.lineJoin = 'round';
  ctx.beginPath();
  race.track.samples.forEach((s, i) => {
    const px = cx + s.x * scale, py = cy + s.y * scale;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 5; ctx.stroke();
  const s0 = race.track.samples[0];
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx + s0.x * scale - 5, cy + s0.y * scale - 5, 10, 10);
  for (const kart of [...race.karts].reverse()) {
    ctx.fillStyle = kart.body;
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(0,0,0,0.5)';
    ctx.lineWidth = kart.isPlayer ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(cx + kart.x * scale, cy + kart.y * scale, kart.isPlayer ? 7 : 5.5, 0, 7);
    ctx.fill(); ctx.stroke();
  }
  text(ctx, 'LANTERN BAY', cx, y + h - 15, 12, '#fde68a', 'center', 900);
}

export function drawHud(ctx, race) {
  const player = race.karts[0];
  // Position + lap, top left.
  panel(ctx, 18, 18, 208, 104);
  text(ctx, ordinal(player.place), 34, 56, 46, '#ffd93d', 'left', 900);
  text(ctx, `/ ${race.karts.length}`, 142, 64, 24, '#cbd5e1', 'left', 800);
  text(ctx, `LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 36, 102, 22, '#f8fafc', 'left', 900);
  // Clock, top centre.
  panel(ctx, VIEW_W / 2 - 128, 18, 256, 62);
  text(ctx, formatTime(race.time), VIEW_W / 2, 42, 30, '#f8fafc', 'center', 900);
  text(ctx, `BEST ${formatTime(player.bestLap)} · 🪙 ${player.coins}`, VIEW_W / 2, 68, 15, '#fde68a', 'center', 800);
  drawMinimap(ctx, race);

  // Live standings, left edge.
  panel(ctx, 18, 138, 168, 8 * 27 + 16);
  race.standings.forEach((kart, i) => {
    const y = 160 + i * 27;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,214,64,0.22)';
      ctx.beginPath(); ctx.roundRect(26, y - 12, 152, 24, 8); ctx.fill();
    }
    ctx.fillStyle = kart.body;
    ctx.beginPath(); ctx.arc(44, y, 7, 0, 7); ctx.fill();
    text(ctx, `${i + 1}`, 62, y, 16, '#f8fafc', 'left', 900);
    text(ctx, kart.name, 84, y, 15, kart.isPlayer ? '#ffd93d' : '#e2e8f0', 'left', 800);
    if (kart.finishTime != null) text(ctx, '🏁', 168, y, 14, '#fff', 'right');
  });

  // Item slot, bottom left.
  panel(ctx, 18, VIEW_H - 122, 104, 104, 20);
  if (player.item) {
    const item = ITEMS[player.item];
    const rolling = player.itemTimer > 0;
    text(ctx, rolling ? '🎰' : item.icon, 70, VIEW_H - 84, 48, '#fff', 'center');
    text(ctx, rolling ? 'ROLLING…' : item.label, 70, VIEW_H - 42, 12.5, item.color === '#312e81' ? '#a5b4fc' : item.color, 'center', 900);
    if (!rolling) text(ctx, 'SPACE = USE', 70, VIEW_H - 132, 13, '#fde68a', 'center', 900);
  } else {
    text(ctx, '🏮', 70, VIEW_H - 84, 40, '#fff', 'center');
    text(ctx, 'NO ITEM', 70, VIEW_H - 42, 13, '#94a3b8', 'center', 900);
  }
  if (player.shield > 0) text(ctx, `🫧 ${player.shield.toFixed(0)}s`, 132, VIEW_H - 100, 15, '#7dd3fc', 'left', 900);
  if (player.magnet > 0) text(ctx, `🧲 ${player.magnet.toFixed(0)}s`, 150, VIEW_H - 42, 15, '#fbbf24', 'left', 900);

  // Speedometer + drift charge, bottom right.
  const kmh = Math.round(Math.abs(player.speed) * 0.32);
  panel(ctx, VIEW_W - 226, VIEW_H - 122, 208, 104, 20);
  text(ctx, String(kmh), VIEW_W - 96, VIEW_H - 78, 48, player.boost > 0 ? '#fb8500' : '#f8fafc', 'right', 900);
  text(ctx, 'km/h', VIEW_W - 88, VIEW_H - 64, 16, '#cbd5e1', 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(VIEW_W - 206, VIEW_H - 44, 168, 13, 7); ctx.fill();
  const charge = clamp(player.driftCharge / 0.55, 0, 1);
  ctx.fillStyle = player.boost > 0 ? '#fb8500' : charge >= 1 ? '#ffd93d' : '#38bdf8';
  if (player.drifting || player.boost > 0) {
    ctx.beginPath(); ctx.roundRect(VIEW_W - 206, VIEW_H - 44, 168 * (player.boost > 0 ? 1 : charge), 13, 7); ctx.fill();
  }
  text(ctx, player.boost > 0 ? 'BOOST!' : player.drifting ? (charge >= 1 ? 'RELEASE SHIFT!' : 'DRIFTING…') : 'SHIFT = DRIFT', VIEW_W - 160, VIEW_H - 104, 14, '#fde68a', 'center', 900);

  // Slipstream meter: a thin sky-blue bar under the clock that fills
  // while you draft a rival, so the burst never feels random.
  if (player.inSlipstream || player.slipCharge > 0.05) {
    const frac = clamp(player.slipCharge / 0.75, 0, 1);
    panel(ctx, VIEW_W / 2 - 110, 88, 220, 30, 15);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 98, 99, 196, 8, 4); ctx.fill();
    ctx.fillStyle = frac >= 0.99 ? '#ffd93d' : '#7dd3fc';
    ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 98, 99, 196 * frac, 8, 4); ctx.fill();
    text(ctx, '💨 SLIPSTREAM', VIEW_W / 2, 82, 13, '#bae6fd', 'center', 900);
  }

  // Wrong way: big, red, impossible to miss, with an arrow home.
  if (player.wrongWay > 0.45 && race.phase === 'race') {
    const pulse = 0.75 + Math.sin(race.wallTime * 9) * 0.25;
    ctx.globalAlpha = pulse;
    panel(ctx, VIEW_W / 2 - 210, 210, 420, 86, 20);
    text(ctx, '⚠️ WRONG WAY!', VIEW_W / 2, 246, 40, '#f87171', 'center', 900);
    text(ctx, 'Turn around — the lanterns are behind you', VIEW_W / 2, 278, 16, '#fecaca', 'center', 800);
    ctx.globalAlpha = 1;
  }

  if (race.banner && race.banner.until > race.wallTime) {
    const a = clamp((race.banner.until - race.wallTime) / 0.4, 0, 1);
    ctx.globalAlpha = a;
    text(ctx, race.banner.text, VIEW_W / 2, 150, 54, race.banner.color || '#ffd93d', 'center', 900);
    if (race.banner.sub) text(ctx, race.banner.sub, VIEW_W / 2, 192, 21, '#f8fafc', 'center', 800);
    ctx.globalAlpha = 1;
  }
  // Radio commentary ticker along the bottom centre.
  const line = race.commentary ? race.commentary.visible(race.wallTime) : '';
  if (line && race.phase === 'race') {
    panel(ctx, VIEW_W / 2 - 330, VIEW_H - 46, 660, 34, 17, 'rgba(7,26,40,0.72)');
    text(ctx, `📻 ${line}`, VIEW_W / 2, VIEW_H - 29, 16.5, '#e0f2fe', 'center', 700);
  }
  if (race.toast && race.toast.until > race.wallTime) {
    panel(ctx, VIEW_W / 2 - 230, VIEW_H - 92, 460, 46, 23);
    text(ctx, race.toast.text, VIEW_W / 2, VIEW_H - 69, 18, '#fde68a', 'center', 800);
  }
}

export function drawTitle(ctx, race) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, 'rgba(6,24,40,0.25)');
  grad.addColorStop(0.55, 'rgba(6,24,40,0.05)');
  grad.addColorStop(1, 'rgba(6,24,40,0.62)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '🏮 LANTERN BAY 🏮', VIEW_W / 2, 92, 74, '#ffd93d', 'center', 900);
  text(ctx, 'KART GRAND PRIX', VIEW_W / 2, 156, 58, '#f8fafc', 'center', 900);
  text(ctx, '8 karts · 3 laps · item lanterns · drift boost · one harbour at dusk', VIEW_W / 2, 202, 21, '#bae6fd', 'center', 800);

  // Difficulty picker: three harbour moods, keys 1 / 2 / 3.
  DIFFICULTIES.forEach((diff, i) => {
    const x = VIEW_W / 2 - 330 + i * 228;
    const chosen = race.difficulty === i;
    panel(ctx, x, 226, 212, 74, 16, chosen ? 'rgba(255,214,64,0.92)' : 'rgba(7,26,40,0.82)');
    text(ctx, `${diff.key} · ${diff.name}`, x + 106, 252, 21, chosen ? '#7c2d12' : '#ffd93d', 'center', 900);
    text(ctx, diff.blurb, x + 106, 280, 13.5, chosen ? '#9a3412' : '#cbd5e1', 'center', 700);
  });

  panel(ctx, VIEW_W / 2 - 330, VIEW_H - 238, 660, 150, 22, 'rgba(7,26,40,0.86)');
  KEYS_HELP.forEach(([key, what], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = VIEW_W / 2 - 300 + col * 330;
    const y = VIEW_H - 208 + row * 34;
    text(ctx, key, x, y, 16, '#ffd93d', 'left', 900);
    text(ctx, what, x + 128, y, 16, '#e2e8f0', 'left', 700);
  });
  text(ctx, 'C = respray your kart · 1/2/3 = difficulty', VIEW_W / 2, VIEW_H - 88, 16, '#bae6fd', 'center', 800);
  const pulse = 1 + Math.sin(race.wallTime * 4) * 0.03;
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H - 52);
  ctx.scale(pulse, pulse);
  text(ctx, 'PRESS ENTER OR TAP TO RACE', 0, 0, 30, '#4ade80', 'center', 900);
  ctx.restore();
}

export function drawCountdown(ctx, race) {
  const t = race.countdown;
  const label = t > 0.55 ? String(Math.ceil(t - 0.55)) : 'GO!';
  const frac = t > 0.55 ? 1 - ((t - 0.55) % 1) : clamp(1 - t / 0.55, 0, 1);
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2 - 60);
  const scale = 1.5 - frac * 0.5;
  ctx.scale(scale, scale);
  ctx.globalAlpha = clamp(frac * 2.2, 0, 1);
  text(ctx, label, 0, 0, label === 'GO!' ? 110 : 130, label === 'GO!' ? '#4ade80' : '#ffd93d', 'center', 900);
  ctx.restore();
  ctx.globalAlpha = 1;
  text(ctx, 'Hold ↑ to launch — release on GO for a rocket start!', VIEW_W / 2, VIEW_H / 2 + 66, 20, '#f8fafc', 'center', 800);
}

export function drawResults(ctx, race) {
  ctx.fillStyle = 'rgba(5,20,34,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const player = race.karts[0];
  text(ctx, player.place === 1 ? '🏆 CHAMPION OF THE BAY!' : `🏁 YOU FINISHED ${ordinal(player.place).toUpperCase()}`, VIEW_W / 2, 86, 52, '#ffd93d', 'center', 900);
  text(ctx, `Time ${formatTime(player.finishTime)} · Best lap ${formatTime(player.bestLap)} · Coins 🪙 ${player.coins}`, VIEW_W / 2, 132, 21, '#bae6fd', 'center', 800);

  panel(ctx, VIEW_W / 2 - 300, 162, 600, 8 * 46 + 26, 22, 'rgba(7,26,40,0.9)');
  race.standings.forEach((kart, i) => {
    const y = 196 + i * 46;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,214,64,0.20)';
      ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 282, y - 20, 564, 40, 12); ctx.fill();
    }
    text(ctx, ['🥇', '🥈', '🥉'][i] || `${i + 1}.`, VIEW_W / 2 - 252, y, 24, '#f8fafc', 'center', 900);
    ctx.fillStyle = kart.body;
    ctx.beginPath(); ctx.arc(VIEW_W / 2 - 196, y, 13, 0, 7); ctx.fill();
    text(ctx, kart.isPlayer ? 'YOU (Pip)' : kart.driver, VIEW_W / 2 - 168, y, 22, kart.isPlayer ? '#ffd93d' : '#f8fafc', 'left', 900);
    text(ctx, kart.finishTime != null ? formatTime(kart.finishTime) : `Lap ${Math.min(kart.lap, TOTAL_LAPS)} · still racing`, VIEW_W / 2 + 252, y, 20, '#cbd5e1', 'right', 800);
  });
  const pulse = 1 + Math.sin(race.wallTime * 4) * 0.03;
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H - 46);
  ctx.scale(pulse, pulse);
  text(ctx, 'PRESS ENTER TO RACE AGAIN', 0, 0, 28, '#4ade80', 'center', 900);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5,20,34,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '⏸ PAUSED', VIEW_W / 2, VIEW_H / 2 - 30, 56, '#ffd93d', 'center', 900);
  text(ctx, 'P to resume · R to restart · M to mute', VIEW_W / 2, VIEW_H / 2 + 28, 20, '#f8fafc', 'center', 800);
}
