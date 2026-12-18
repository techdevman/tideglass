// Vesper's portrait, drawn in code: a hooded figure inside a glass ring. Her eyes take the
// colour of her mood (cool while composed, amber when wary, red when desperate), so her state
// can be read from across the table, and they narrow to slits when she has lost.
import { moodOf } from './opponent.js';

export function drawPortrait(ctx, x, y, radius, life, t = 0, options = {}) {
  const mood = moodOf(life);
  const eyeColor = options.eyeColor ?? mood.color;
  const blink = options.eyesClosed ? 0.25 : 0.85 + 0.15 * Math.sin(t * 1.3);
  ctx.save();
  ctx.translate(x, y);
  // The glass ring.
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0a1a26';
  ctx.fill();
  ctx.lineWidth = Math.max(2, radius * 0.08);
  ctx.strokeStyle = eyeColor;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.93, 0, Math.PI * 2);
  ctx.clip();
  // Shoulders, then the hood, then the dark of the face inside it.
  ctx.fillStyle = '#1b2a44';
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.98, radius * 0.9, radius * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#263a5e';
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.88);
  ctx.bezierCurveTo(radius * 0.58, -radius * 0.72, radius * 0.62, radius * 0.1, radius * 0.48, radius * 0.66);
  ctx.lineTo(-radius * 0.48, radius * 0.66);
  ctx.bezierCurveTo(-radius * 0.62, radius * 0.1, -radius * 0.58, -radius * 0.72, 0, -radius * 0.88);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#07111c';
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.06, radius * 0.32, radius * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  // A pendant of tideglass at the throat.
  ctx.fillStyle = 'rgba(140, 230, 240, 0.75)';
  ctx.beginPath();
  ctx.moveTo(0, radius * 0.5);
  ctx.lineTo(radius * 0.07, radius * 0.6);
  ctx.lineTo(0, radius * 0.72);
  ctx.lineTo(-radius * 0.07, radius * 0.6);
  ctx.closePath();
  ctx.fill();
  // The eyes.
  ctx.shadowColor = eyeColor;
  ctx.shadowBlur = radius * 0.45;
  ctx.fillStyle = eyeColor;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * radius * 0.13, -radius * 0.02, radius * 0.085, radius * 0.05 * blink, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
