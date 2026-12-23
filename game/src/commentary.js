// Live harbour commentary: a breathless local radio voice that
// narrates overtakes, item chaos and lap drama as they happen.
// Lines rotate through pools so the same event rarely sounds the
// same twice, and the ticker never talks over itself.

const LINES = {
  overtake: [
    (n) => `${n} sweeps past! The pier erupts!`,
    (n) => `Bold move from ${n} — textbook harbour racing!`,
    (n) => `${n} finds a gap that was not there a second ago!`,
    (n) => `The crowd loves it: ${n} is charging through!`,
  ],
  spin: [
    (n) => `${n} is spinning! Ink on the racing line claims another!`,
    (n) => `Oh no — ${n} pirouettes across the pier!`,
    (n) => `${n} will want that lap back. Round and round they go!`,
  ],
  rocket: [
    (n) => `${n} lights a lantern rocket! Duck, everyone!`,
    (n) => `Fireworks from ${n} — and not the friendly kind!`,
    (n) => `${n} sends a glowing opinion down the straight!`,
  ],
  slipstream: [
    (n) => `${n} rides the slipstream and slingshots forward!`,
    (n) => `Perfect draft from ${n} — the air itself is helping!`,
  ],
  driftBoost: [
    (n) => `${n} drifts the hairpin and fires out of it!`,
    (n) => `Smoke, sparks, speed — ${n} nails the drift boost!`,
  ],
  finalLap: [
    () => `Final lap! Every lantern in the bay is watching!`,
    () => `One lap to glory. Nobody breathe.`,
  ],
  finish: [
    (n) => `${n} takes the chequered lantern! What a race!`,
    (n) => `It is ${n} at the line — the harbour goes wild!`,
  ],
  coinStreak: [
    (n) => `${n} is hoovering up harbour coins like rent is due!`,
    (n) => `Coin after coin for ${n} — greedy, glorious driving!`,
  ],
  shieldPop: [
    (n) => `The bubble saves ${n}! Soap: 1, chaos: 0.`,
    (n) => `${n}'s shield pops, but the kart races on!`,
  ],
  quiet: [
    () => `Lanterns sway, engines sing, nobody blinks.`,
    () => `Somewhere a seagull is judging everyone's racing line.`,
    () => `The lighthouse keeper has seen a thousand races. This one is special.`,
    () => `Salt air, hot chili, faster karts. Lantern Bay delivers again.`,
  ],
};

export class RaceCommentary {
  constructor() {
    this.current = '';
    this.until = 0;
    this.lastQuietAt = 0;
    this.pickCount = {};
    this.coinCounts = new Map();
  }

  pick(kind, name) {
    const pool = LINES[kind] || LINES.quiet;
    const seen = this.pickCount[kind] || 0;
    this.pickCount[kind] = seen + 1;
    // Stride through the pool with a step coprime to its length so
    // repeats spread out instead of cycling predictably.
    const line = pool[(seen * 2 + 1) % pool.length];
    return line(name || 'Someone');
  }

  say(kind, name, now, holdSeconds = 3.4) {
    // Important lines may interrupt; quiet filler never does.
    if (kind === 'quiet' && now < this.until) return false;
    this.current = this.pick(kind, name);
    this.until = now + holdSeconds;
    return true;
  }

  handleEvent(event, now) {
    const kart = event.kart;
    if (!kart) return;
    const name = kart.isPlayer ? 'Pip' : kart.driver;
    switch (event.type) {
      case 'spin': this.say('spin', name, now); break;
      case 'rocket': this.say('rocket', name, now); break;
      case 'slipstream': this.say('slipstream', name, now); break;
      case 'driftBoost': if (kart.isPlayer) this.say('driftBoost', name, now); break;
      case 'shieldPop': this.say('shieldPop', name, now); break;
      case 'lap': if (event.finalLap) this.say('finalLap', name, now, 4.2); break;
      case 'finish': this.say('finish', name, now, 5); break;
      case 'coin': {
        const total = (this.coinCounts.get(kart.id) || 0) + 1;
        this.coinCounts.set(kart.id, total);
        if (total > 0 && total % 8 === 0) this.say('coinStreak', name, now);
        break;
      }
      default: break;
    }
  }

  handleOvertake(kart, now) {
    const name = kart.isPlayer ? 'Pip' : kart.driver;
    this.say('overtake', name, now);
  }

  update(now, racing) {
    if (!racing) return;
    if (now >= this.until && now - this.lastQuietAt > 14) {
      this.lastQuietAt = now;
      this.say('quiet', null, now, 4.5);
    }
  }

  visible(now) {
    return now < this.until ? this.current : '';
  }
}
