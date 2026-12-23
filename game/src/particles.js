// Confetti, sparks, drift smoke and boost flames: one tiny particle
// pool that every system can throw colour into.

export class Particles {
  constructor() { this.list = []; }

  burst(x, y, color, count = 12, speed = 160, life = 0.7, size = 4) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.9);
      this.list.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: life * (0.6 + Math.random() * 0.7), age: 0,
        color, size: size * (0.6 + Math.random() * 0.9), drag: 2.2, gravity: 0,
      });
    }
  }

  confetti(x, y, count = 90) {
    const colors = ['#ffcf3f', '#ff6b9d', '#4ecdc4', '#a78bfa', '#f87171', '#38bdf8'];
    for (let i = 0; i < count; i++) {
      this.list.push({
        x: x + (Math.random() - 0.5) * 700, y: y - 260 - Math.random() * 160,
        vx: (Math.random() - 0.5) * 90, vy: 40 + Math.random() * 110,
        life: 2.6 + Math.random(), age: 0,
        color: colors[i % colors.length], size: 5 + Math.random() * 5,
        drag: 0.25, gravity: 55, spin: Math.random() * 9,
      });
    }
  }

  smoke(x, y, color = 'rgba(235,240,245,0.5)') {
    this.list.push({
      x, y, vx: (Math.random() - 0.5) * 36, vy: (Math.random() - 0.5) * 36,
      life: 0.55, age: 0, color, size: 9 + Math.random() * 9, drag: 1.4, gravity: 0, grow: 26,
    });
  }

  flame(x, y, angle) {
    this.list.push({
      x, y,
      vx: -Math.cos(angle) * (160 + Math.random() * 130) + (Math.random() - 0.5) * 50,
      vy: -Math.sin(angle) * (160 + Math.random() * 130) + (Math.random() - 0.5) * 50,
      life: 0.32, age: 0, color: Math.random() > 0.45 ? '#ffb703' : '#fb8500',
      size: 6 + Math.random() * 7, drag: 2.6, gravity: 0,
    });
  }

  // Slipstream wind: pale streaks streaming past the kart so the
  // draft reads at a glance, faster as the charge builds.
  wind(x, y, angle, strength = 1) {
    const side = (Math.random() - 0.5) * 64;
    const px = x + Math.cos(angle + Math.PI / 2) * side;
    const py = y + Math.sin(angle + Math.PI / 2) * side;
    const v = 340 + strength * 260;
    this.list.push({
      x: px, y: py,
      vx: -Math.cos(angle) * v, vy: -Math.sin(angle) * v,
      life: 0.34, age: 0, color: 'rgba(186,230,253,0.75)',
      size: 2.4 + strength * 1.6, drag: 0.4, gravity: 0,
    });
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.vx -= p.vx * p.drag * dt;
      p.vy -= p.vy * p.drag * dt;
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.grow) p.size += p.grow * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
    if (this.list.length > 900) this.list.splice(0, this.list.length - 900);
  }

  draw(ctx) {
    for (const p of this.list) {
      const fade = 1 - p.age / p.life;
      ctx.globalAlpha = Math.max(0, Math.min(1, fade)) * 0.92;
      ctx.fillStyle = p.color;
      if (p.spin != null) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin * p.age);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + fade * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
