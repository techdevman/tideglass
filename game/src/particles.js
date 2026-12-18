// Loose pieces that move on their own: confetti shards for a win, a rain of dark glass for a
// loss, and the damage and healing numbers that float up from a life panel.
import { SUITS } from './deck.js';
import { TABLE_H } from './layout.js';

const GRAVITY = 520;

/** A pool of particles, ticked and drawn once a frame. `random` keeps a staged scene identical. */
export function createParticles(random) {
  const shards = [];
  const floats = [];
  return {
    /** A burst of suit-coloured confetti from (x, y), as a win lands. */
    burstConfetti(x, y, count = 140) {
      for (let i = 0; i < count; i += 1) {
        const angle = -Math.PI / 2 + (random() - 0.5) * Math.PI * 1.1;
        const speed = 260 + random() * 420;
        shards.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          rot: random() * Math.PI,
          spin: (random() - 0.5) * 12,
          w: 6 + random() * 8,
          h: 4 + random() * 6,
          color: random() < 0.25 ? '#ffd166' : SUITS[Math.floor(random() * SUITS.length)].color,
          life: 2.6 + random() * 1.2,
          age: 0,
          drag: 0.985,
        });
      }
    },
    /** Slow dark shards drifting down the whole table, for a loss. */
    rainGlass(count = 70) {
      for (let i = 0; i < count; i += 1) {
        shards.push({
          x: random() * 1280,
          y: -random() * TABLE_H,
          vx: (random() - 0.5) * 30,
          vy: 60 + random() * 90,
          rot: random() * Math.PI,
          spin: (random() - 0.5) * 2,
          w: 3 + random() * 5,
          h: 10 + random() * 16,
          color: random() < 0.5 ? '#2a4a66' : '#4f7ea0',
          life: 12,
          age: 0,
          drag: 1,
          weightless: true,
        });
      }
    },
    /** A number that rises and fades: red for damage, green for healing, violet for a sting. */
    floatNumber(x, y, text, color) {
      floats.push({ x, y, text, color, age: 0, life: 1.3 });
    },
    update(dt) {
      for (let i = shards.length - 1; i >= 0; i -= 1) {
        const p = shards[i];
        p.age += dt;
        if (!p.weightless) p.vy += GRAVITY * dt;
        p.vx *= p.drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
        if (p.age >= p.life || p.y > TABLE_H + 40) shards.splice(i, 1);
      }
      for (let i = floats.length - 1; i >= 0; i -= 1) {
        const f = floats[i];
        f.age += dt;
        f.y -= 38 * dt;
        if (f.age >= f.life) floats.splice(i, 1);
      }
    },
    draw(ctx) {
      for (const p of shards) {
        const fade = p.weightless ? 0.7 : Math.min(1, (p.life - p.age) / 0.6);
        ctx.save();
        ctx.globalAlpha = Math.max(0, fade);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      for (const f of floats) {
        const t = f.age / f.life;
        ctx.save();
        ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
        ctx.font = 'bold 30px "Trebuchet MS", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }
    },
    /** Run the pool forward so a staged scene shows confetti mid-air, not the first frame. */
    advance(seconds) {
      const steps = Math.ceil(seconds / (1 / 60));
      for (let i = 0; i < steps; i += 1) this.update(1 / 60);
    },
    clear() {
      shards.length = 0;
      floats.length = 0;
    },
    count() {
      return shards.length + floats.length;
    },
  };
}
