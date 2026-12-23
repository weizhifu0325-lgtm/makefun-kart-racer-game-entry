// Harbour weather at dusk: fireflies over the water, slow mist
// banks rolling across the pier, and festival petals that drift
// through the lantern light. Pure atmosphere — nothing here can
// spin you out, it just makes the bay feel alive while you race.

const FIREFLY_COUNT = 70;
const PETAL_COUNT = 46;
const MIST_COUNT = 9;

function seededRand(seedStart) {
  let seed = seedStart >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export class HarbourWeather {
  constructor(world) {
    const rand = seededRand(20261223);
    this.world = {
      minX: world.minX, minY: world.minY,
      maxX: world.maxX ?? world.minX + world.w,
      maxY: world.maxY ?? world.minY + world.h,
    };
    world = this.world;
    this.fireflies = [];
    for (let i = 0; i < FIREFLY_COUNT; i++) {
      this.fireflies.push({
        x: world.minX + rand() * (world.maxX - world.minX),
        y: world.minY + rand() * (world.maxY - world.minY),
        phase: rand() * Math.PI * 2,
        wander: 14 + rand() * 30,
        blink: 0.6 + rand() * 1.8,
      });
    }
    this.petals = [];
    for (let i = 0; i < PETAL_COUNT; i++) {
      this.petals.push({
        x: world.minX + rand() * (world.maxX - world.minX),
        y: world.minY + rand() * (world.maxY - world.minY),
        angle: rand() * Math.PI * 2,
        spin: (rand() - 0.5) * 2.4,
        fall: 16 + rand() * 26,
        sway: rand() * Math.PI * 2,
        hue: [340, 350, 20, 45][Math.floor(rand() * 4)],
      });
    }
    this.mist = [];
    for (let i = 0; i < MIST_COUNT; i++) {
      this.mist.push({
        x: world.minX + rand() * (world.maxX - world.minX),
        y: world.minY + rand() * (world.maxY - world.minY),
        radius: 260 + rand() * 380,
        drift: 6 + rand() * 12,
        alpha: 0.05 + rand() * 0.05,
      });
    }
  }

  update(dt, time) {
    const { minX, maxX, minY, maxY } = this.world;
    for (const petal of this.petals) {
      petal.y += petal.fall * dt;
      petal.x += Math.sin(time * 0.9 + petal.sway) * 22 * dt + 9 * dt;
      petal.angle += petal.spin * dt;
      if (petal.y > maxY + 30) { petal.y = minY - 30; }
      if (petal.x > maxX + 30) { petal.x = minX - 30; }
    }
    for (const bank of this.mist) {
      bank.x += bank.drift * dt;
      if (bank.x - bank.radius > maxX) bank.x = minX - bank.radius;
    }
  }

  // Mist goes under the karts but over the road, so headlights of
  // lantern light seem to push through it.
  drawMist(ctx, time) {
    for (const bank of this.mist) {
      const breathe = 1 + Math.sin(time * 0.12 + bank.radius) * 0.06;
      const grad = ctx.createRadialGradient(
        bank.x, bank.y, bank.radius * 0.1,
        bank.x, bank.y, bank.radius * breathe,
      );
      grad.addColorStop(0, `rgba(203,225,245,${bank.alpha})`);
      grad.addColorStop(1, 'rgba(203,225,245,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bank.x, bank.y, bank.radius * breathe, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fireflies and petals float above everything, tiny and bright.
  drawAir(ctx, time) {
    for (const fly of this.fireflies) {
      const x = fly.x + Math.sin(time * 0.35 + fly.phase) * fly.wander;
      const y = fly.y + Math.cos(time * 0.27 + fly.phase * 1.7) * fly.wander * 0.7;
      const glow = Math.max(0, Math.sin(time * fly.blink + fly.phase));
      if (glow < 0.08) continue;
      ctx.globalAlpha = glow * 0.85;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = glow * 0.22;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const petal of this.petals) {
      ctx.save();
      ctx.translate(petal.x, petal.y);
      ctx.rotate(petal.angle);
      ctx.fillStyle = `hsla(${petal.hue}, 85%, 78%, 0.8)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
