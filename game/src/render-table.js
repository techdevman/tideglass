// Painting the table: the felt and its rings, Vesper's row and the player's fan, the two play
// slots, deck and discard, both life panels, the suit legend, the log, the banner that says
// whose move it is, Vesper's tell and the preview of the hovered card. Reads a view built by
// turn-flow.js and never changes it.
import { SUITS, cardName, suitOf } from './deck.js';
import { BANNER, CARD_H, CARD_W, DECK_SLOT, DISCARD_SLOT, PANELS, PLAY_SLOTS, PREVIEW_LINE, RESULT_LINE, TABLE_H, TABLE_W, TELL_LINE, TRICK_COUNTER, deckSlot, discardSlot } from './layout.js';
import { START_LIFE, SUIT_RULE_LINES } from './rules.js';
import { OPPONENT_NAME, moodOf } from './opponent.js';
import { drawCard, drawEmptySlot, drawPile, drawSuitChip, roundedRect } from './render-cards.js';
import { drawPortrait } from './render-portrait.js';

/** Vesper's medallion sits between her panel and her hand. */
export const PORTRAIT = { x: 356, y: 82, radius: 36 };

export const FELT = '#0f3b45';
export const FELT_DEEP = '#082730';
export const FELT_RING = 'rgba(120, 220, 230, 0.10)';
export const INK_PALE = '#d9eef3';
export const INK_DIM = 'rgba(217, 238, 243, 0.62)';
export const GOLD = '#ffd166';
export const BLOOD = '#ff6b6b';
export const MOSS = '#7ee2a0';
export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

/** The whole duel, in paint order. `t` is table time in seconds for the gentle pulses. */
export function drawTable(ctx, view, t) {
  ctx.save();
  if (view.shake > 0) ctx.translate(Math.sin(t * 90) * view.shake * 7, Math.cos(t * 70) * view.shake * 5);
  drawFelt(ctx, t);
  drawTrickCounter(ctx, view.state);
  drawPiles(ctx, view);
  drawPlaySlots(ctx, view);
  drawLifePanel(ctx, PANELS.opponent, {
    name: OPPONENT_NAME.toUpperCase(),
    note: moodOf(view.life.opponent),
    life: view.life.opponent,
    tricks: view.state.tricks.opponent,
    cards: view.state.hands.opponent.length,
    active: view.turnSide === 'opponent',
    flash: view.flash.opponent,
  });
  drawLifePanel(ctx, PANELS.player, {
    name: 'YOU',
    note: { word: view.state.leader === 'player' ? 'holding the lead' : 'answering', color: INK_DIM },
    life: view.life.player,
    tricks: view.state.tricks.player,
    cards: view.state.hands.player.length,
    active: view.turnSide === 'player',
    flash: view.flash.player,
  });
  drawLegend(ctx, PANELS.legend);
  drawLog(ctx, PANELS.log, view.log);
  drawPortrait(ctx, PORTRAIT.x, PORTRAIT.y, PORTRAIT.radius, view.life.opponent, t, { eyesClosed: view.life.opponent <= 0 });
  drawCards(ctx, view);
  if (view.tell) drawTell(ctx, view.tell);
  if (view.banner) drawBanner(ctx, view.banner, t);
  if (view.resultText) drawResultLine(ctx, view.resultText);
  if (view.preview) drawPreview(ctx, view.preview);
  ctx.restore();
}

/** Deep teal felt with soft concentric rings: the "tideglass" the game is named for. */
export function drawFelt(ctx, t = 0) {
  ctx.fillStyle = FELT;
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  ctx.save();
  ctx.strokeStyle = FELT_RING;
  for (let i = 0; i < 7; i += 1) {
    const radius = 140 + i * 95 + Math.sin(t * 0.6 + i) * 3;
    ctx.lineWidth = 10 + i * 2;
    ctx.beginPath();
    ctx.arc(TABLE_W / 2, TABLE_H / 2, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // Three slow swells across the middle of the table, the tide under the glass.
  ctx.save();
  ctx.strokeStyle = 'rgba(140, 230, 240, 0.09)';
  ctx.lineWidth = 3;
  for (let wave = 0; wave < 3; wave += 1) {
    ctx.beginPath();
    for (let x = 0; x <= TABLE_W; x += 16) {
      const y = TABLE_H / 2 + 70 + wave * 28 + Math.sin(x / 95 + t * 0.4 + wave * 1.7) * 9 + Math.sin(x / 41 - t * 0.3) * 3;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  // A warm pool of light over the middle of the table, where the trick is played.
  const pool = ctx.createRadialGradient(TABLE_W / 2, TABLE_H / 2, 20, TABLE_W / 2, TABLE_H / 2, 360);
  pool.addColorStop(0, 'rgba(255, 228, 170, 0.1)');
  pool.addColorStop(1, 'rgba(255, 228, 170, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  // Darker rails along the top and bottom give the hands a shelf to sit on.
  ctx.fillStyle = 'rgba(8, 39, 48, 0.75)';
  ctx.fillRect(0, 0, TABLE_W, 150);
  ctx.fillRect(0, TABLE_H - 170, TABLE_W, 170);
  ctx.fillStyle = 'rgba(120, 220, 230, 0.12)';
  ctx.fillRect(0, 150, TABLE_W, 2);
  ctx.fillRect(0, TABLE_H - 170, TABLE_W, 2);
  // A vignette, so the corners fall away and the eye stays on the table.
  const vignette = ctx.createRadialGradient(TABLE_W / 2, TABLE_H / 2, 300, TABLE_W / 2, TABLE_H / 2, 820);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
}

/** Every card in the view, lowest layer first, lifted cards last within a layer. */
export function drawCards(ctx, view) {
  const ordered = view.cards.slice().sort((a, b) => a.layer - b.layer || a.visual.lift - b.visual.lift);
  for (const entry of ordered) {
    const highlight = entry.highlight === true;
    drawCard(ctx, entry.card, entry.visual, { highlight, inKind: entry.inKind === true, dim: entry.dim === true });
    if (entry.badge && entry.visual.face > 0.5 && entry.visual.alpha > 0.5) drawBadge(ctx, entry.visual, entry.badge);
  }
}

/** A small pill pinned to a card's top-right corner: "power 8" or "+2 in kind". */
export function drawBadge(ctx, visual, badge) {
  ctx.save();
  ctx.translate(visual.x, visual.y - visual.lift);
  ctx.rotate(visual.rot);
  ctx.font = `bold 12px ${FONT}`;
  const width = ctx.measureText(badge.text).width + 16;
  const x = (CARD_W / 2) * visual.scale - width + 10;
  const y = (-CARD_H / 2) * visual.scale - 10;
  roundedRect(ctx, x, y, width, 20, 10);
  ctx.fillStyle = 'rgba(5, 22, 30, 0.92)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = badge.color ?? GOLD;
  ctx.stroke();
  ctx.fillStyle = badge.color ?? GOLD;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge.text, x + width / 2, y + 11);
  ctx.restore();
}

function drawPlaySlots(ctx, view) {
  const { lead, answer } = view.state.table;
  if (lead === null) drawEmptySlot(ctx, PLAY_SLOTS.lead, 'LEAD');
  if (answer === null) drawEmptySlot(ctx, PLAY_SLOTS.answer, 'ANSWER');
  ctx.save();
  ctx.fillStyle = INK_DIM;
  ctx.font = `bold 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('vs', (PLAY_SLOTS.lead.x + PLAY_SLOTS.answer.x) / 2, PLAY_SLOTS.lead.y);
  ctx.restore();
}

function drawPiles(ctx, view) {
  const sample = SUITS[0] && { id: 'pile', suit: 0, value: 0 };
  if (view.state.deck.length > 0) drawPile(ctx, view.state.deck.length, deckSlot, 'Deck', sample);
  else drawEmptySlot(ctx, DECK_SLOT, 'DECK OUT');
  if (view.state.discard.length > 0) {
    const shown = view.state.discard.slice(-3);
    shown.forEach((card, i) => {
      const slot = discardSlot(i);
      drawCard(ctx, card, { x: slot.x, y: slot.y, rot: (i - 1) * 0.06, scale: 1, face: 1, lift: 0, alpha: 0.9, glow: 0 }, { dim: true });
    });
    ctx.save();
    ctx.fillStyle = INK_DIM;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Taken ${view.state.discard.length}`, DISCARD_SLOT.x, DISCARD_SLOT.y + CARD_H / 2 + 18);
    ctx.restore();
  } else {
    drawEmptySlot(ctx, DISCARD_SLOT, 'TAKEN');
  }
}

/** Name, mood, life as a number and a bar of twenty, tricks taken and cards held. */
export function drawLifePanel(ctx, box, panel) {
  ctx.save();
  roundedRect(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fillStyle = 'rgba(5, 22, 30, 0.82)';
  ctx.fill();
  ctx.lineWidth = panel.active ? 3 : 1.5;
  ctx.strokeStyle = panel.active ? GOLD : 'rgba(120, 220, 230, 0.35)';
  ctx.stroke();
  if (panel.flash > 0) {
    roundedRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fillStyle = `rgba(255, 90, 90, ${0.45 * panel.flash})`;
    ctx.fill();
  }
  ctx.fillStyle = INK_PALE;
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(panel.name, box.x + 16, box.y + 12);
  const nameWidth = ctx.measureText(panel.name).width;
  ctx.fillStyle = panel.note.color;
  ctx.font = `italic 14px ${FONT}`;
  ctx.fillText(panel.note.word, box.x + 16 + nameWidth + 12, box.y + 18);
  if (panel.active) {
    ctx.fillStyle = GOLD;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('TO PLAY', box.x + box.w - 14, box.y + 15);
  }
  // Life: the number, then twenty segments.
  ctx.textAlign = 'left';
  ctx.fillStyle = panel.life <= 6 ? BLOOD : INK_PALE;
  ctx.font = `bold 40px ${FONT}`;
  ctx.fillText(String(panel.life), box.x + 16, box.y + 42);
  const lifeWidth = ctx.measureText(String(panel.life)).width;
  ctx.fillStyle = INK_DIM;
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('LIFE', box.x + 16 + lifeWidth + 6, box.y + 70);
  const barX = box.x + 92;
  const barY = box.y + 56;
  const segW = (box.w - 108) / START_LIFE;
  for (let i = 0; i < START_LIFE; i += 1) {
    ctx.fillStyle = i < panel.life ? (panel.life <= 6 ? BLOOD : i < 10 ? '#5ad0e0' : MOSS) : 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(barX + i * segW, barY, segW - 2, 14);
  }
  ctx.fillStyle = INK_DIM;
  ctx.font = `14px ${FONT}`;
  ctx.fillText(`Tricks ${panel.tricks}   ·   ${panel.cards} card${panel.cards === 1 ? '' : 's'} in hand`, barX, box.y + 82);
  ctx.restore();
}

/** The four suits, each with its chip, name and rule, and the two table rules under them. */
export function drawLegend(ctx, box) {
  ctx.save();
  roundedRect(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fillStyle = 'rgba(5, 22, 30, 0.82)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(120, 220, 230, 0.35)';
  ctx.stroke();
  ctx.fillStyle = INK_DIM;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE FOUR SUITS', box.x + 16, box.y + 16);
  SUIT_RULE_LINES.forEach((line, i) => {
    const suit = SUITS[line.suit];
    const y = box.y + 40 + i * 24;
    drawSuitChip(ctx, suit, box.x + 26, y, 10);
    ctx.fillStyle = suit.color;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(suit.name, box.x + 44, y);
    ctx.fillStyle = INK_PALE;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(line.text, box.x + 100, y);
  });
  ctx.fillStyle = INK_DIM;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Answer in the led suit: +2 power  ·  leader wins ties', box.x + 16, box.y + box.h - 14);
  ctx.restore();
}

/** The last few tricks, newest at the bottom. */
export function drawLog(ctx, box, lines) {
  ctx.save();
  roundedRect(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fillStyle = 'rgba(5, 22, 30, 0.82)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(120, 220, 230, 0.35)';
  ctx.stroke();
  ctx.fillStyle = INK_DIM;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRICKS SO FAR', box.x + 16, box.y + 16);
  const shown = lines.slice(-5);
  shown.forEach((line, i) => {
    ctx.fillStyle = i === shown.length - 1 ? INK_PALE : INK_DIM;
    ctx.font = `${i === shown.length - 1 ? 'bold ' : ''}12px ${FONT}`;
    ctx.fillText(line, box.x + 16, box.y + 38 + i * 20, box.w - 32);
  });
  if (shown.length === 0) {
    ctx.fillStyle = INK_DIM;
    ctx.font = `italic 13px ${FONT}`;
    ctx.fillText('No trick taken yet.', box.x + 16, box.y + 40);
  }
  ctx.restore();
}

/** Whose move it is, in a pill the colour of that side. */
export function drawBanner(ctx, banner, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 3);
  const colors = {
    player: { fill: 'rgba(255, 209, 102, 0.18)', edge: GOLD, ink: GOLD },
    opponent: { fill: 'rgba(63, 155, 255, 0.16)', edge: '#6fb4ff', ink: '#cfe6ff' },
    neutral: { fill: 'rgba(255, 255, 255, 0.1)', edge: 'rgba(255, 255, 255, 0.4)', ink: INK_PALE },
  }[banner.tone] ?? { fill: 'rgba(255, 255, 255, 0.1)', edge: INK_DIM, ink: INK_PALE };
  ctx.save();
  ctx.font = `bold 20px ${FONT}`;
  const width = Math.max(BANNER.w * 0.5, ctx.measureText(banner.text).width + 56);
  roundedRect(ctx, BANNER.x - width / 2, BANNER.y - BANNER.h / 2, width, BANNER.h, BANNER.h / 2);
  ctx.fillStyle = colors.fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = colors.edge;
  ctx.globalAlpha = banner.tone === 'player' ? 0.6 + 0.4 * pulse : 0.9;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(banner.text, BANNER.x, BANNER.y + 1);
  ctx.restore();
}

/** Vesper's words, under her hand. */
export function drawTell(ctx, text) {
  ctx.save();
  ctx.fillStyle = '#bfe0ff';
  ctx.font = `italic 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, TELL_LINE.x, TELL_LINE.y);
  ctx.restore();
}

/** What the last trick did, under the play slots. */
export function drawResultLine(ctx, text) {
  ctx.save();
  ctx.fillStyle = INK_PALE;
  ctx.font = `bold 19px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, RESULT_LINE.x, RESULT_LINE.y);
  ctx.restore();
}

/** What the hovered card would do if played now. */
export function drawPreview(ctx, preview) {
  ctx.save();
  ctx.font = `15px ${FONT}`;
  const width = ctx.measureText(preview.text).width + 36;
  roundedRect(ctx, PREVIEW_LINE.x - width / 2, PREVIEW_LINE.y - 15, width, 30, 15);
  ctx.fillStyle = 'rgba(5, 22, 30, 0.85)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = preview.good === true ? MOSS : preview.good === false ? BLOOD : INK_DIM;
  ctx.stroke();
  ctx.fillStyle = preview.good === true ? MOSS : preview.good === false ? '#ffb3b3' : INK_PALE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(preview.text, PREVIEW_LINE.x, PREVIEW_LINE.y + 1);
  ctx.restore();
}

/** "TRICK 6" over the deck. */
export function drawTrickCounter(ctx, state) {
  ctx.save();
  ctx.fillStyle = INK_DIM;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRICK', TRICK_COUNTER.x, TRICK_COUNTER.y - 14);
  ctx.fillStyle = INK_PALE;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(String(state.trick), TRICK_COUNTER.x, TRICK_COUNTER.y + 12);
  ctx.restore();
}

/** The words for a card about to be played, from the player's seat. */
export function previewFor(card, state, resolve) {
  const lead = state.table.lead;
  if (lead === null) {
    const counts = [0, 0, 0, 0];
    for (const held of state.hands.opponent) counts[held.suit] += 1;
    const inKind = card.suit === 3 ? state.hands.opponent.length : counts[card.suit] + counts[3];
    return {
      text: `Lead ${cardName(card)}: ${OPPONENT_NAME} holds ${inKind} card${inKind === 1 ? '' : 's'} that answer${inKind === 1 ? 's' : ''} in kind`,
      good: inKind === 0 ? true : null,
    };
  }
  const result = resolve(lead, card);
  const wins = result.winner === 'follower';
  const head = `${cardName(card)} at power ${result.answerPower}${result.inKind ? ' (in kind +2)' : ''} against ${result.leadPower}: `;
  // Say so when the blow would end the duel either way.
  const lethal = result.damage >= (wins ? state.life.opponent : state.life.player);
  const bits = [wins
    ? `wins, ${OPPONENT_NAME} takes ${result.damage}${lethal ? ' and falls' : ''}`
    : `loses, you take ${result.damage}${lethal ? ' and the tide takes you' : ''}`];
  if (result.heal) bits.push(wins ? 'you mend 2' : 'she mends 2');
  if (result.sting) bits.push(wins ? 'thorns sting you 2' : 'thorns sting her 2');
  return { text: head + bits.join(' · '), good: wins };
}

export { suitOf };
