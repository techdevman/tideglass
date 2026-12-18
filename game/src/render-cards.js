// Drawing one card: its face (value in both corners, the suit's shape large in the middle, the
// suit's colour on the edge) and its back (dark glass with a gem of the suit's colour and shape,
// the tell every face-down card gives away). All vector, drawn fresh each frame.
import { SUITS, suitOf } from './deck.js';
import { CARD_H, CARD_RADIUS, CARD_W } from './layout.js';

export const FACE_PAPER = '#f7f1e3';
export const FACE_INK = '#1f2430';
export const BACK_GLASS = '#15223a';
export const BACK_EDGE = '#3a5078';
export const GLOW_GOLD = '#ffd166';

/** Draw `card` at its visual: position, tilt, scale, lift, flip and glow all come from `visual`. */
export function drawCard(ctx, card, visual, options = {}) {
  const width = Math.max(0.02, Math.abs(visual.face));
  ctx.save();
  ctx.globalAlpha = visual.alpha;
  ctx.translate(visual.x, visual.y - visual.lift);
  ctx.rotate(visual.rot);
  ctx.scale(visual.scale * width, visual.scale);
  if (visual.glow > 0.01 || options.highlight) {
    ctx.shadowColor = options.highlightColor ?? GLOW_GOLD;
    ctx.shadowBlur = 18 + 22 * visual.glow;
  } else {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4 + visual.lift * 0.3;
  }
  if (visual.face >= 0) drawCardFace(ctx, card, options);
  else drawCardBack(ctx, card, options);
  ctx.restore();
}

/** The face, centred on the origin. */
export function drawCardFace(ctx, card, options = {}) {
  const suit = suitOf(card);
  const w = CARD_W;
  const h = CARD_H;
  roundedRect(ctx, -w / 2, -h / 2, w, h, CARD_RADIUS);
  ctx.fillStyle = options.dim ? '#d9d3c6' : FACE_PAPER;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  // Inner panel in the suit's pale tint, and the suit band along the top edge.
  roundedRect(ctx, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 6);
  ctx.fillStyle = suit.pale;
  ctx.fill();
  ctx.save();
  roundedRect(ctx, -w / 2, -h / 2, w, h, CARD_RADIUS);
  ctx.clip();
  ctx.fillStyle = suit.color;
  ctx.fillRect(-w / 2, -h / 2, w, 6);
  ctx.restore();
  // Value and small suit mark in two corners, the lower one turned around.
  drawCorner(ctx, card, suit, -w / 2 + 9, -h / 2 + 12, false);
  ctx.save();
  ctx.rotate(Math.PI);
  drawCorner(ctx, card, suit, -w / 2 + 9, -h / 2 + 12, false);
  ctx.restore();
  // A faint engraved ring, then the suit's shape, large, with the suit's name beneath it.
  ctx.beginPath();
  ctx.arc(0, -4, 37, 0, Math.PI * 2);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(31, 36, 48, 0.12)';
  ctx.stroke();
  drawSuitShape(ctx, suit, 0, -4, 30);
  ctx.fillStyle = suit.deep;
  ctx.font = 'bold 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(suit.name.toUpperCase(), 0, 38);
  // The value again as a tally of pips, so a hand reads at a glance from across the table.
  ctx.fillStyle = suit.color;
  for (let i = 0; i < card.value; i += 1) {
    ctx.beginPath();
    ctx.arc((i - (card.value - 1) / 2) * 7, 55, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Edge: gold when lit or when the card would answer the lead in kind, else a faint line.
  roundedRect(ctx, -w / 2, -h / 2, w, h, CARD_RADIUS);
  ctx.lineWidth = options.highlight ? 3 : options.inKind ? 2.5 : 1.5;
  ctx.strokeStyle = options.highlight || options.inKind ? GLOW_GOLD : 'rgba(31, 36, 48, 0.35)';
  ctx.stroke();
  if (options.inKind && !options.highlight) {
    // A small "+2" seal at the top-right corner.
    ctx.beginPath();
    ctx.arc(w / 2 - 14, -h / 2 + 14, 11, 0, Math.PI * 2);
    ctx.fillStyle = GLOW_GOLD;
    ctx.fill();
    ctx.fillStyle = FACE_INK;
    ctx.font = 'bold 12px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+2', w / 2 - 14, -h / 2 + 15);
  }
}

/** The back, centred on the origin: dark glass, lattice, and the gem that tells the suit. */
export function drawCardBack(ctx, card, options = {}) {
  const suit = suitOf(card);
  const w = CARD_W;
  const h = CARD_H;
  roundedRect(ctx, -w / 2, -h / 2, w, h, CARD_RADIUS);
  ctx.fillStyle = BACK_GLASS;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.save();
  roundedRect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 6);
  ctx.clip();
  ctx.strokeStyle = 'rgba(120, 150, 200, 0.22)';
  ctx.lineWidth = 1;
  for (let d = -h; d < h; d += 14) {
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2 + d);
    ctx.lineTo(w / 2, -h / 2 + d + w);
    ctx.moveTo(w / 2, -h / 2 + d);
    ctx.lineTo(-w / 2, -h / 2 + d + w);
    ctx.stroke();
  }
  ctx.restore();
  // The gem: a disc of the suit's colour with its shape cut in pale. This is what a player reads.
  if (options.tell !== false) {
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fillStyle = suit.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.stroke();
    drawSuitShape(ctx, suit, 0, 0, 15, suit.pale, suit.pale);
  }
  roundedRect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 6);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = BACK_EDGE;
  ctx.stroke();
  roundedRect(ctx, -w / 2, -h / 2, w, h, CARD_RADIUS);
  ctx.lineWidth = 2;
  ctx.strokeStyle = options.highlight ? GLOW_GOLD : BACK_EDGE;
  ctx.stroke();
}

/**
 * The four suit shapes, each unlike the others at any size: Tide is a drop, Ember a flame,
 * Root a squared stone, Gale a four-pointed star. `size` is roughly the half-height.
 */
export function drawSuitShape(ctx, suit, x, y, size, fill = suit.color, inner = suit.pale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.beginPath();
  switch (suit.shape) {
    case 'wave': {
      // A drop: round below, drawn to a point above.
      const r = size * 0.72;
      ctx.moveTo(0, -size);
      ctx.bezierCurveTo(r * 0.9, -size * 0.25, r, r * 0.1, r, r * 0.3);
      ctx.arc(0, r * 0.3, r, 0, Math.PI, false);
      ctx.bezierCurveTo(-r, r * 0.1, -r * 0.9, -size * 0.25, 0, -size);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.arc(-r * 0.35, r * 0.25, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'flame': {
      ctx.moveTo(0, -size);
      ctx.bezierCurveTo(size * 0.95, -size * 0.2, size * 0.9, size * 0.55, 0, size);
      ctx.bezierCurveTo(-size * 0.9, size * 0.55, -size * 0.95, -size * 0.2, 0, -size);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.25);
      ctx.bezierCurveTo(size * 0.42, size * 0.1, size * 0.4, size * 0.55, 0, size * 0.72);
      ctx.bezierCurveTo(-size * 0.4, size * 0.55, -size * 0.42, size * 0.1, 0, -size * 0.25);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'stone': {
      // A squared stone: a rounded square with a smaller square set inside it.
      const s = size * 0.92;
      roundedRect(ctx, -s, -s, s * 2, s * 2, size * 0.28);
      ctx.fill();
      ctx.fillStyle = inner;
      roundedRect(ctx, -s * 0.45, -s * 0.45, s * 0.9, s * 0.9, size * 0.14);
      ctx.fill();
      break;
    }
    default: {
      // A four-pointed star.
      const pinch = size * 0.3;
      ctx.moveTo(0, -size);
      ctx.lineTo(pinch, -pinch);
      ctx.lineTo(size, 0);
      ctx.lineTo(pinch, pinch);
      ctx.lineTo(0, size);
      ctx.lineTo(-pinch, pinch);
      ctx.lineTo(-size, 0);
      ctx.lineTo(-pinch, -pinch);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** A dotted outline where a card may land, with a word in it. */
export function drawEmptySlot(ctx, slot, label) {
  ctx.save();
  ctx.translate(slot.x, slot.y);
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  roundedRect(ctx, -CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, CARD_RADIUS);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.font = 'bold 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 0);
  ctx.restore();
}

/** A face-down pile of `count` cards, with the count written beside it. */
export function drawPile(ctx, count, slotOf, label, sampleCard) {
  const shown = Math.min(count, 6);
  for (let depth = 0; depth < shown; depth += 1) {
    const slot = slotOf(depth);
    const visual = { x: slot.x, y: slot.y, rot: 0, scale: 1, face: -1, lift: 0, alpha: 1, glow: 0 };
    drawCard(ctx, sampleCard, visual, { tell: false });
  }
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.font = 'bold 15px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const base = slotOf(0);
  ctx.fillText(`${label} ${count}`, base.x, base.y + CARD_H / 2 + 18);
  ctx.restore();
}

/** Small suit chips for the legend and the panels: shape in a disc of the suit's colour. */
export function drawSuitChip(ctx, suit, x, y, radius = 11) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = suit.color;
  ctx.fill();
  drawSuitShape(ctx, suit, x, y, radius * 0.58, suit.pale, suit.pale);
  ctx.restore();
}

export function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCorner(ctx, card, suit, x, y) {
  ctx.fillStyle = suit.deep;
  ctx.font = 'bold 30px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(String(card.value), x - 1, y - 4);
  drawSuitShape(ctx, suit, x + 8, y + 40, 8);
}

export { SUITS };
