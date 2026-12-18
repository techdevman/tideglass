// The three screens around the duel: the title with its crest of four suits and a fan of
// sample cards, the win screen with its gold flourish, and the loss screen with its cold wash.
// Each draws over the felt (or the finished table) and says how to go on.
import { SUITS } from './deck.js';
import { CHIP_ROW, DEFAULT_DIFFICULTY, DIFFICULTIES, chipCenterX } from './difficulty.js';
import { TABLE_H, TABLE_W } from './layout.js';
import { OPPONENT_NAME } from './opponent.js';
import { drawCard, drawSuitShape, roundedRect } from './render-cards.js';
import { drawPortrait } from './render-portrait.js';
import { FONT, GOLD, INK_DIM, INK_PALE, drawFelt } from './render-table.js';
import { START_LIFE } from './rules.js';

export const GAME_TITLE = 'TIDEGLASS';
export const TAGLINE = 'A duel of four suits against Vesper, who reads your card backs as you read hers.';
export const RULE_LINES = [
  'Lead a card; the other answers. Higher power takes the trick and deals the difference.',
  'Answer in the led suit for +2 power. Ember scorches, Tide mends, Root stings back, Gale is every suit.',
  'Twenty life each. Take hers to nothing before she takes yours.',
];
export const SAMPLE_HAND = [
  { id: 'show-tide', suit: 0, value: 9 },
  { id: 'show-ember', suit: 1, value: 7 },
  { id: 'show-root', suit: 2, value: 3 },
  { id: 'show-gale', suit: 3, value: 5 },
];

/**
 * The title screen. `t` drives the slow bob of the cards and the pulse of the prompt;
 * `difficulty` is the chip lit as chosen and `hover` the one under the pointer, if any.
 */
export function drawTitle(ctx, t, { difficulty = DEFAULT_DIFFICULTY, hover = -1 } = {}) {
  drawFelt(ctx, t);
  // Crest: Vesper in the middle, the four suit shapes on their discs to either side of her.
  drawPortrait(ctx, TABLE_W / 2, 126, 58, START_LIFE, t);
  SUITS.forEach((suit, i) => {
    const x = TABLE_W / 2 + (i < 2 ? -1 : 1) * (i === 0 || i === 3 ? 250 : 140);
    const y = 128 + Math.sin(t * 1.4 + i) * 4;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 40, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(5, 22, 30, 0.7)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = suit.color;
    ctx.stroke();
    drawSuitShape(ctx, suit, x, y, 24);
    ctx.restore();
  });
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(120, 220, 230, 0.55)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = INK_PALE;
  ctx.font = `bold 92px Georgia, "Times New Roman", serif`;
  drawSpaced(ctx, GAME_TITLE, TABLE_W / 2, 238, 14);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#bfe0ff';
  ctx.font = `italic 21px ${FONT}`;
  ctx.fillText(TAGLINE, TABLE_W / 2, 302);
  ctx.fillStyle = INK_DIM;
  ctx.font = `16px ${FONT}`;
  RULE_LINES.forEach((line, i) => ctx.fillText(line, TABLE_W / 2, 348 + i * 26));
  ctx.restore();
  drawDifficultyRow(ctx, difficulty, hover);
  // A fan of one card of each suit, bobbing gently.
  SAMPLE_HAND.forEach((card, i) => {
    const offset = i - 1.5;
    const visual = {
      x: TABLE_W / 2 + offset * 124,
      y: 568 + Math.abs(offset) * 10 + Math.sin(t * 1.2 + i * 0.8) * 4,
      rot: offset * 0.09,
      scale: 1,
      face: 1,
      lift: 0,
      alpha: 1,
      glow: 0,
    };
    drawCard(ctx, card, visual);
  });
  drawPrompt(ctx, 'Click or press Enter to deal', 684, t);
  ctx.save();
  ctx.fillStyle = INK_DIM;
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText('1–9 play a card  ·  H rules  ·  M mute  ·  R restart', TABLE_W - 20, TABLE_H - 12);
  ctx.textAlign = 'left';
  ctx.fillText('an original card game, all art and sound drawn in code', 20, TABLE_H - 12);
  ctx.restore();
}

/** The win screen, drawn over the finished table. */
export function drawWin(ctx, state, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 30, 25, 0.58)';
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  drawRays(ctx, t, 'rgba(255, 209, 102, 0.14)');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 36;
  ctx.fillStyle = GOLD;
  ctx.font = `bold 108px Georgia, "Times New Roman", serif`;
  const swell = 1 + 0.02 * Math.sin(t * 2.2);
  ctx.save();
  ctx.translate(TABLE_W / 2, 250);
  ctx.scale(swell, swell);
  drawSpaced(ctx, 'VICTORY', 0, 0, 12);
  ctx.restore();
  ctx.shadowBlur = 0;
  ctx.fillStyle = INK_PALE;
  ctx.font = `italic 26px ${FONT}`;
  ctx.fillText(`${OPPONENT_NAME} yields. The tide is yours.`, TABLE_W / 2, 330);
  drawFinalTotals(ctx, state, 400);
  drawDifficultyNote(ctx, state, 444);
  drawPortrait(ctx, TABLE_W / 2 + 330, 400, 34, 0, t, { eyesClosed: true, eyeColor: '#6b7a99' });
  drawPrompt(ctx, 'Click or press Enter to play again', 486, t);
  ctx.restore();
}

/** The loss screen: cold, quiet, a different mood from the win. */
export function drawLoss(ctx, state, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 10, 28, 0.74)';
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(80, 140, 220, 0.6)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#9fb8d8';
  ctx.font = `bold 104px Georgia, "Times New Roman", serif`;
  drawSpaced(ctx, 'DEFEATED', TABLE_W / 2, 250, 10);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#c9d6ea';
  ctx.font = `italic 26px ${FONT}`;
  ctx.fillText(`The tide takes you. ${OPPONENT_NAME} keeps the table.`, TABLE_W / 2, 330);
  drawFinalTotals(ctx, state, 400);
  drawDifficultyNote(ctx, state, 444);
  drawPortrait(ctx, TABLE_W / 2 + 330, 400, 34, state.life.opponent, t, { eyeColor: '#ff6b6b' });
  drawPrompt(ctx, 'Click or press Enter to try again', 486, t);
  ctx.restore();
}

/** The rules and controls, over whatever is on the table, while H is held open. */
export function drawHelp(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 16, 22, 0.86)';
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  const box = { x: 240, y: 90, w: 800, h: 540 };
  roundedRect(ctx, box.x, box.y, box.w, box.h, 16);
  ctx.fillStyle = 'rgba(5, 22, 30, 0.95)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(120, 220, 230, 0.45)';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK_PALE;
  ctx.font = `bold 34px Georgia, "Times New Roman", serif`;
  ctx.fillText('How Tideglass is played', TABLE_W / 2, box.y + 44);
  ctx.textAlign = 'left';
  ctx.font = `17px ${FONT}`;
  const lines = [
    'A trick: the leader plays a card, the other answers. Higher power takes it; the loser',
    'takes the difference in life (at least 1). The leader wins ties and leads again after a win.',
    '',
    'Answering in the led suit is "in kind": +2 power. Gale is every suit, so it is always in',
    'kind, and any answer to a Gale lead is in kind too.',
    '',
    'Twenty life each, five cards in hand, both draw after every trick. Take her life to',
    'nothing before she takes yours; if the deck runs dry, the higher life wins, then more tricks.',
    '',
    'Vesper plays what she can read: the suits on your card backs are open to her, as hers are',
    'to you. She lifts the card she means to play before she plays it, and says what she wants.',
    '',
    'Controls: click a card or press 1–9 to play it · Enter deals and plays again',
    'Title: 1–3 set how hard she plays · H shows and hides this page · M mutes · R restarts',
  ];
  lines.forEach((line, i) => {
    ctx.fillStyle = i >= lines.length - 2 ? GOLD : INK_PALE;
    ctx.fillText(line, box.x + 40, box.y + 92 + i * 27);
  });
  // One chip per suit with its rule, in a row along the bottom.
  SUITS.forEach((suit, i) => {
    const x = box.x + 70 + i * 190;
    const y = box.y + box.h - 48;
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fillStyle = suit.color;
    ctx.fill();
    drawSuitShape(ctx, suit, x, y, 8, suit.pale, suit.pale);
    ctx.fillStyle = suit.color;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(suit.name, x + 22, y - 9);
    ctx.fillStyle = INK_DIM;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(suit.rule, x + 22, y + 9);
  });
  ctx.restore();
}

/** "VESPER PLAYS" and the three chips, the chosen one in gold, each with its key in a ring. */
function drawDifficultyRow(ctx, selected, hover) {
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = INK_DIM;
  ctx.fillText('VESPER PLAYS', chipCenterX(0) - CHIP_ROW.w / 2 - 20, CHIP_ROW.y);
  DIFFICULTIES.forEach((level, i) => {
    const x = chipCenterX(i);
    const on = i === selected;
    const lit = on || i === hover;
    roundedRect(ctx, x - CHIP_ROW.w / 2, CHIP_ROW.y - CHIP_ROW.h / 2, CHIP_ROW.w, CHIP_ROW.h, CHIP_ROW.h / 2);
    ctx.fillStyle = on ? 'rgba(255, 209, 102, 0.16)' : lit ? 'rgba(255, 255, 255, 0.08)' : 'rgba(5, 22, 30, 0.6)';
    ctx.fill();
    ctx.lineWidth = on ? 2 : 1.2;
    ctx.strokeStyle = on ? GOLD : lit ? INK_PALE : 'rgba(255, 255, 255, 0.28)';
    ctx.stroke();
    // The key that picks it, in a small ring at the left end of the chip.
    const keyX = x - CHIP_ROW.w / 2 + 18;
    ctx.beginPath();
    ctx.arc(keyX, CHIP_ROW.y, 9, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = on ? GOLD : INK_DIM;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillStyle = on ? GOLD : INK_DIM;
    ctx.fillText(level.key, keyX, CHIP_ROW.y + 0.5);
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = on ? GOLD : INK_PALE;
    ctx.fillText(level.name, x + 10, CHIP_ROW.y);
  });
  ctx.textAlign = 'center';
  ctx.font = `italic 14px ${FONT}`;
  ctx.fillStyle = INK_DIM;
  ctx.fillText(DIFFICULTIES[selected].blurb, TABLE_W / 2, CHIP_ROW.y + 31);
  ctx.restore();
}

function drawFinalTotals(ctx, state, y) {
  const line = `You ${state.life.player} life · ${state.tricks.player} tricks     ${OPPONENT_NAME} ${state.life.opponent} life · ${state.tricks.opponent} tricks`;
  ctx.save();
  ctx.font = `bold 24px ${FONT}`;
  const width = ctx.measureText(line).width + 60;
  roundedRect(ctx, TABLE_W / 2 - width / 2, y - 26, width, 52, 26);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.stroke();
  ctx.fillStyle = INK_PALE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line, TABLE_W / 2, y + 1);
  ctx.restore();
}

/** "Vesper played it keen": the setting the duel was played on, under the totals. */
function drawDifficultyNote(ctx, state, y) {
  ctx.save();
  ctx.font = `italic 15px ${FONT}`;
  ctx.fillStyle = INK_DIM;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${OPPONENT_NAME} played it ${String(state.difficulty ?? 'keen').toLowerCase()}`, TABLE_W / 2, y);
  ctx.restore();
}

function drawPrompt(ctx, text, y, t) {
  ctx.save();
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 3);
  ctx.fillStyle = GOLD;
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, TABLE_W / 2, y);
  ctx.restore();
}

function drawRays(ctx, t, color) {
  ctx.save();
  ctx.translate(TABLE_W / 2, 250);
  ctx.rotate(t * 0.15);
  ctx.fillStyle = color;
  for (let i = 0; i < 12; i += 1) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(900, -70);
    ctx.lineTo(900, 70);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSpaced(ctx, text, x, y, spacing) {
  const widths = [...text].map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((sum, w) => sum + w, 0) + spacing * (text.length - 1);
  let cursor = x - total / 2;
  ctx.textAlign = 'left';
  [...text].forEach((ch, i) => {
    ctx.fillText(ch, cursor, y);
    cursor += widths[i] + spacing;
  });
  ctx.textAlign = 'center';
}
