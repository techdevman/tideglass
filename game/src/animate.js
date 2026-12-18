// Tweens for the table: cards slide, flip, snap and shake by changing numbers on their visual
// over time. A visual is a plain object { x, y, rot, scale, face, lift, alpha, glow }; `face`
// runs from -1 (back) to 1 (front), and the card is drawn |face| wide, so a flip is one tween.

export const EASE = {
  linear: (t) => t,
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  outBack: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
  outBounce: (t) => {
    if (t < 1 / 2.75) return 7.5625 * t * t;
    if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
  },
};

/** A card's drawable state, starting at `slot` (or off the deck). */
export function createVisual(slot, faceUp = false) {
  return { x: slot.x, y: slot.y, rot: slot.rot ?? 0, scale: slot.scale ?? 1, face: faceUp ? 1 : -1, lift: 0, alpha: 1, glow: 0 };
}

/** The tween pool: one per table, ticked once a frame with the seconds since the last tick. */
export function createTweens() {
  const active = [];
  const timers = [];
  return {
    /** Tween `props` of `target` from their current values over `duration` seconds. */
    add(target, props, { duration = 0.4, delay = 0, ease = EASE.outCubic, onDone = null } = {}) {
      const tween = { target, props, from: null, duration, delay, ease, onDone, elapsed: 0 };
      active.push(tween);
      return tween;
    },
    /** Call `fn` after `delay` seconds of table time. */
    after(delay, fn) {
      timers.push({ left: delay, fn });
    },
    update(dt) {
      for (let i = active.length - 1; i >= 0; i -= 1) {
        const tween = active[i];
        tween.elapsed += dt;
        if (tween.elapsed < tween.delay) continue;
        if (tween.from === null) {
          tween.from = {};
          for (const key of Object.keys(tween.props)) tween.from[key] = tween.target[key];
        }
        const t = Math.min(1, (tween.elapsed - tween.delay) / tween.duration);
        const k = tween.ease(t);
        for (const key of Object.keys(tween.props)) {
          tween.target[key] = tween.from[key] + (tween.props[key] - tween.from[key]) * k;
        }
        if (t >= 1) {
          active.splice(i, 1);
          if (tween.onDone) tween.onDone();
        }
      }
      for (let i = timers.length - 1; i >= 0; i -= 1) {
        timers[i].left -= dt;
        if (timers[i].left <= 0) {
          const { fn } = timers[i];
          timers.splice(i, 1);
          fn();
        }
      }
    },
    /** Jump every tween and timer to its end: the screenshot scenes want rest, not motion. */
    finish() {
      while (active.length > 0 || timers.length > 0) this.update(10);
    },
    busy() {
      return active.length > 0 || timers.length > 0;
    },
    clear() {
      active.length = 0;
      timers.length = 0;
    },
  };
}

/** Slide a card to `slot`, settling with a slight overshoot so it reads as placed, not teleported. */
export function slideTo(tweens, visual, slot, options = {}) {
  return tweens.add(visual, { x: slot.x, y: slot.y, rot: slot.rot ?? 0, scale: slot.scale ?? 1 }, { duration: 0.45, ease: EASE.outCubic, ...options });
}

/** Snap a played card into its slot: quicker, with a bounce at the end. */
export function snapTo(tweens, visual, slot, options = {}) {
  return tweens.add(visual, { x: slot.x, y: slot.y, rot: slot.rot ?? 0, scale: slot.scale ?? 1, lift: 0 }, { duration: 0.36, ease: EASE.outBack, ...options });
}

/** Turn a card over: back to front when `faceUp`, front to back otherwise. */
export function flipTo(tweens, visual, faceUp, options = {}) {
  return tweens.add(visual, { face: faceUp ? 1 : -1 }, { duration: 0.42, ease: EASE.inOutQuad, ...options });
}

/** Lift a card out of the fan (hover, or Vesper's tell) or set it back down. */
export function liftTo(tweens, visual, lift, options = {}) {
  return tweens.add(visual, { lift }, { duration: 0.18, ease: EASE.outCubic, ...options });
}

/** A short sideways shudder for a card that lost its trick. */
export function shake(tweens, visual, amount = 7) {
  const home = visual.x;
  tweens.add(visual, { x: home - amount }, { duration: 0.05, ease: EASE.linear });
  tweens.add(visual, { x: home + amount }, { duration: 0.05, delay: 0.05, ease: EASE.linear });
  tweens.add(visual, { x: home - amount / 2 }, { duration: 0.05, delay: 0.1, ease: EASE.linear });
  tweens.add(visual, { x: home }, { duration: 0.05, delay: 0.15, ease: EASE.linear });
}

/** Pulse a card's glow up then back down, for the winner of a trick. */
export function glowPulse(tweens, visual, options = {}) {
  tweens.add(visual, { glow: 1 }, { duration: 0.2, ease: EASE.outCubic, ...options });
  tweens.add(visual, { glow: 0 }, { duration: 0.6, delay: 0.5 + (options.delay ?? 0), ease: EASE.inOutQuad });
}
