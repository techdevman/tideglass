// Seeded randomness for Tideglass. One seed gives one shuffle and one set of opponent choices,
// so a duel staged with ?seed=N comes out the same every time: the screenshot scenes rely on it,
// and a player can replay a deal they liked. xoshiro128** seeded through splitmix32.

/** A function returning floats in [0, 1), deterministic for the seed. */
export function createRandom(seed) {
  let mix = seed >>> 0;
  const next32 = () => {
    mix = (mix + 0x9e3779b9) >>> 0;
    let z = mix;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    return (z ^ (z >>> 16)) >>> 0;
  };
  let s0 = next32();
  let s1 = next32();
  let s2 = next32();
  let s3 = next32();
  if ((s0 | s1 | s2 | s3) === 0) s3 = 1;
  return function random() {
    const result = Math.imul(rotl(Math.imul(s1, 5), 7), 9) >>> 0;
    const t = s1 << 9;
    s2 ^= s0;
    s3 ^= s1;
    s1 ^= s2;
    s0 ^= s3;
    s2 ^= t;
    s3 = rotl(s3, 11);
    return result / 4294967296;
  };
}

/** Fisher-Yates shuffle, in place, driven by `random`. Returns the same array. */
export function shuffleInPlace(items, random) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const held = items[i];
    items[i] = items[j];
    items[j] = held;
  }
  return items;
}

/** An integer in [low, high], inclusive both ends. */
export function rollBetween(low, high, random) {
  return low + Math.floor(random() * (high - low + 1));
}

/** One member of a non-empty array. */
export function pickOne(items, random) {
  return items[Math.floor(random() * items.length)];
}

function rotl(x, k) {
  return (x << k) | (x >>> (32 - k));
}
