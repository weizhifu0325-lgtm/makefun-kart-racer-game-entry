// Keyboard and touch input, normalised into one small control state
// the kart physics reads every frame. Edge-triggered actions (item,
// pause, restart) are queued so a tap between frames is never lost.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.touch = { left: false, right: false, gas: false, brake: false, drift: false };
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => { this.keys.clear(); this.touch = { left: false, right: false, gas: false, brake: false, drift: false }; });

    const zone = (x, y, w, h) => {
      const r = canvas.getBoundingClientRect();
      const px = (x - r.left) / r.width, py = (y - r.top) / r.height;
      if (py < 0.55) return null;
      if (px < 0.16) return 'left';
      if (px < 0.32) return 'right';
      if (px > 0.86) return 'gas';
      if (px > 0.72) return 'brake';
      if (px > 0.58) return 'drift';
      return null;
    };
    const applyTouches = (e) => {
      this.touch = { left: false, right: false, gas: false, brake: false, drift: false };
      for (const t of e.touches) {
        const z = zone(t.clientX, t.clientY);
        if (z) this.touch[z] = true;
      }
      e.preventDefault();
    };
    canvas.addEventListener('touchstart', applyTouches, { passive: false });
    canvas.addEventListener('touchmove', applyTouches, { passive: false });
    canvas.addEventListener('touchend', applyTouches, { passive: false });
  }

  get steer() {
    let s = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a') || this.touch.left) s -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d') || this.touch.right) s += 1;
    return s;
  }
  get gas() { return this.keys.has('arrowup') || this.keys.has('w') || this.touch.gas; }
  get brake() { return this.keys.has('arrowdown') || this.keys.has('s') || this.touch.brake; }
  get drift() { return this.keys.has('shift') || this.touch.drift; }

  consume(...names) {
    for (const n of names) {
      if (this.pressed.has(n)) { this.pressed.delete(n); return true; }
    }
    return false;
  }
  endFrame() { this.pressed.clear(); }
}
