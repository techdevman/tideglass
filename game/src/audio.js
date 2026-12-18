// Procedural sounds through WebAudio: no files, nothing loaded. The context is made on the
// first click or key (browsers allow sound only after a gesture) and each sound is a short
// synthesised gesture: a hush of noise for a slide, a click for a flip, a thud for damage,
// a chime for healing, a rising arpeggio for a win and a falling one for a loss. M mutes.

export function createAudio() {
  let context = null;
  let muted = false;
  let noiseBuffer = null;

  function ready() {
    if (muted) return null;
    if (context === null) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
      noiseBuffer = makeNoise(context);
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, { type = 'sine', duration = 0.18, gain = 0.12, at = 0, slideTo = null } = {}) {
    const ctx = ready();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const start = ctx.currentTime + at;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function hush({ duration = 0.12, gain = 0.08, cutoff = 1800, at = 0 } = {}) {
    const ctx = ready();
    if (!ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 0.8;
    const amp = ctx.createGain();
    const start = ctx.currentTime + at;
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  return {
    /** Wake the context from a user gesture; safe to call often. */
    unlock() {
      ready();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    slide() {
      hush({ duration: 0.14, gain: 0.07, cutoff: 1400 });
    },
    /** The faintest touch, for a card lifted under the pointer or by Vesper's hand. */
    tick() {
      tone(1320, { type: 'sine', duration: 0.035, gain: 0.025 });
    },
    flip() {
      hush({ duration: 0.05, gain: 0.1, cutoff: 3200 });
      tone(900, { type: 'triangle', duration: 0.05, gain: 0.05 });
    },
    snap() {
      tone(220, { type: 'square', duration: 0.06, gain: 0.05 });
      hush({ duration: 0.04, gain: 0.08, cutoff: 2400 });
    },
    hit(strength = 1) {
      tone(140, { type: 'sine', duration: 0.22, gain: 0.16 * Math.min(1.4, strength), slideTo: 50 });
      hush({ duration: 0.1, gain: 0.1, cutoff: 600 });
    },
    heal() {
      tone(660, { type: 'sine', duration: 0.25, gain: 0.07 });
      tone(990, { type: 'sine', duration: 0.3, gain: 0.06, at: 0.08 });
    },
    sting() {
      tone(520, { type: 'sawtooth', duration: 0.12, gain: 0.05, slideTo: 240 });
    },
    win() {
      const notes = [392, 494, 587, 784, 988];
      notes.forEach((freq, i) => tone(freq, { type: 'triangle', duration: 0.5, gain: 0.09, at: i * 0.11 }));
      tone(1568, { type: 'sine', duration: 0.9, gain: 0.05, at: 0.6 });
    },
    lose() {
      const notes = [440, 392, 330, 262];
      notes.forEach((freq, i) => tone(freq, { type: 'sawtooth', duration: 0.45, gain: 0.05, at: i * 0.22 }));
      tone(110, { type: 'sine', duration: 1.2, gain: 0.08, at: 0.7, slideTo: 60 });
    },
  };
}

/** The same surface with every sound a no-op: the screenshot scenes and tests run on this. */
export function silentAudio() {
  const nothing = () => {};
  return {
    unlock: nothing,
    toggleMute: () => true,
    isMuted: () => true,
    slide: nothing,
    tick: nothing,
    flip: nothing,
    snap: nothing,
    hit: nothing,
    heal: nothing,
    sting: nothing,
    win: nothing,
    lose: nothing,
  };
}

function makeNoise(context) {
  const seconds = 0.5;
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}
