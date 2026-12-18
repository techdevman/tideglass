// The live duel, in order: the deal slides out card by card, the leader plays, Vesper lifts the
// card she means to play before she plays it, cards snap to the table and flip, the trick
// resolves with a glow, a shudder and floating numbers, the taken cards sweep away, both sides
// draw, and the lead passes. Builds the view that render-table.js paints.
import { createVisual, flipTo, glowPulse, liftTo, shake, slideTo, snapTo } from './animate.js';
import { SUITS, cardName, suitCounts } from './deck.js';
import { PANELS, PLAYER_HAND, deckSlot, discardSlot, hoveredPlayerCard, opponentHandSlot, playSlot, playerHandSlot } from './layout.js';
import { SIDE_OPPONENT, SIDE_PLAYER, createMatch, drawAfterTrick, matchOutcome, playCard, resolveTable } from './match.js';
import { OPPONENT_NAME, answerTell, chooseAnswer, chooseLead, leadTell } from './opponent.js';
import { previewFor } from './render-table.js';
import { isInKind, powerOf, resolveTrick } from './rules.js';

export const LAYER_OPPONENT = 0;
export const LAYER_PLAYER = 1;
export const LAYER_TABLE = 2;
export const LAYER_FLYING = 3;

const DEAL_STAGGER = 0.16;
const TELL_LIFT = 18;

/**
 * Start a duel over `random`. `tweens`, `particles` and `audio` give it motion and sound,
 * `announce` the screen-reader line, `onEnd` the call when someone wins. `opponentSkill` is 1
 * for Vesper at her best (the screenshot scenes lower it to stage a win), `playerLife` the
 * player's starting life and `difficultyName` the title-screen setting, kept for the endings.
 */
export function createDuel({ random, tweens, particles, audio, announce, onEnd, opponentSkill = 1, playerLife, difficultyName }) {
  const state = createMatch(random, SIDE_PLAYER, playerLife);
  if (difficultyName) state.difficulty = difficultyName;
  const view = {
    state,
    cards: [],
    life: { ...state.life },
    hover: -1,
    selectable: false,
    banner: { text: 'Dealing…', tone: 'neutral' },
    tell: '',
    resultText: '',
    preview: null,
    log: [],
    turnSide: null,
    flash: { player: 0, opponent: 0 },
    shake: 0,
    over: null,
  };
  let lastRecord = null;

  function entryOf(cardId) {
    return view.cards.find((entry) => entry.card.id === cardId) ?? null;
  }

  function addCard(card, slot, faceUp, layer) {
    const entry = { card, visual: createVisual(slot, faceUp), layer, highlight: false, dim: false };
    view.cards.push(entry);
    return entry;
  }

  function removeCard(cardId) {
    const index = view.cards.findIndex((entry) => entry.card.id === cardId);
    if (index !== -1) view.cards.splice(index, 1);
  }

  /** Slide every card in both hands to where its sorted position now is. */
  function layoutHands(delay = 0) {
    state.hands.player.forEach((card, i) => {
      const entry = entryOf(card.id);
      if (!entry) return;
      slideTo(tweens, entry.visual, playerHandSlot(i, state.hands.player.length), { delay, duration: 0.35 });
      if (entry.layer !== LAYER_FLYING) entry.layer = LAYER_PLAYER;
    });
    state.hands.opponent.forEach((card, i) => {
      const entry = entryOf(card.id);
      if (!entry) return;
      slideTo(tweens, entry.visual, opponentHandSlot(i, state.hands.opponent.length), { delay, duration: 0.35 });
      if (entry.layer !== LAYER_FLYING) entry.layer = LAYER_OPPONENT;
    });
  }

  function deal() {
    const players = state.hands.player;
    const others = state.hands.opponent;
    players.forEach((card) => addCard(card, deckSlot(), false, LAYER_FLYING));
    others.forEach((card) => addCard(card, deckSlot(), false, LAYER_FLYING));
    for (let i = 0; i < players.length; i += 1) {
      const mine = entryOf(players[i].id);
      const hers = entryOf(others[i]?.id);
      const at = 0.1 + i * DEAL_STAGGER;
      slideTo(tweens, mine.visual, playerHandSlot(i, players.length), { delay: at, duration: 0.5 });
      flipTo(tweens, mine.visual, true, { delay: at + 0.3, duration: 0.35 });
      tweens.after(at, () => audio.slide());
      if (hers) {
        slideTo(tweens, hers.visual, opponentHandSlot(i, others.length), { delay: at + 0.08, duration: 0.5 });
        tweens.after(at + 0.08, () => audio.slide());
      }
    }
    tweens.after(0.1 + players.length * DEAL_STAGGER + 0.5, () => {
      for (const entry of view.cards) entry.layer = state.hands.player.includes(entry.card) ? LAYER_PLAYER : LAYER_OPPONENT;
      beginTrick();
    });
    announce(`Tideglass. Dealing five cards each. You lead the first trick.`);
  }

  function beginTrick() {
    const outcome = matchOutcome(state);
    if (outcome) {
      finish(outcome);
      return;
    }
    if (state.leader === SIDE_PLAYER) waitForPlayer('lead');
    else opponentLeads();
  }

  function waitForPlayer(role) {
    view.selectable = true;
    view.turnSide = SIDE_PLAYER;
    if (role === 'lead') {
      view.banner = { text: 'YOUR LEAD — pick a card', tone: 'player' };
      view.tell = readHerBacks();
      announce(`Your lead. ${view.tell} ${handWords()}`);
    } else {
      view.banner = { text: `YOUR ANSWER — ${OPPONENT_NAME} led ${cardName(state.table.lead)}`, tone: 'player' };
      markInKind(state.table.lead);
      announce(`${view.tell} Your answer. ${handWords()}`);
    }
  }

  /** Edge every card in the player's hand that would answer `lead` in kind; `null` clears them. */
  function markInKind(lead) {
    for (const card of state.hands.player) {
      const entry = entryOf(card.id);
      if (entry) entry.inKind = lead !== null && isInKind(lead, card);
    }
  }

  function opponentLeads() {
    view.turnSide = SIDE_OPPONENT;
    view.selectable = false;
    view.tell = '';
    view.banner = { text: `${OPPONENT_NAME} is choosing her lead…`, tone: 'opponent' };
    const card = chooseLead(state.hands.opponent, suitCounts(state.hands.player), state.life.opponent, state.life.player, random, opponentSkill);
    const entry = entryOf(card.id);
    liftTo(tweens, entry.visual, TELL_LIFT, { delay: 0.35 });
    tweens.after(0.35, () => {
      entry.highlight = true;
      audio.tick();
    });
    tweens.after(1.05, () => {
      playCard(state, SIDE_OPPONENT, card.id);
      view.tell = leadTell(card, suitCounts(state.hands.player));
      flyToTable(entry, 'lead');
      layoutHands(0.1);
      tweens.after(0.6, () => waitForPlayer('answer'));
    });
  }

  function flyToTable(entry, role) {
    entry.layer = LAYER_FLYING;
    entry.highlight = false;
    entry.inKind = false;
    entry.badge = null;
    audio.slide();
    const lead = role === 'lead' ? null : state.table.lead;
    const inKind = lead !== null && isInKind(lead, entry.card);
    snapTo(tweens, entry.visual, playSlot(role), {
      duration: 0.42,
      onDone: () => {
        entry.layer = LAYER_TABLE;
        entry.badge = { text: `power ${powerOf(entry.card, lead)}${inKind ? ' · in kind' : ''}`, color: inKind ? '#ffd166' : '#d9eef3' };
        audio.snap();
      },
    });
    if (entry.visual.face < 0) {
      flipTo(tweens, entry.visual, true, { delay: 0.1, duration: 0.36 });
      tweens.after(0.28, () => audio.flip());
    }
  }

  /** The player plays the card at `index` of their hand, if it is their turn. */
  function playerPlays(index) {
    if (!view.selectable) return false;
    const card = state.hands.player[index];
    if (!card) return false;
    setHover(-1);
    markInKind(null);
    view.selectable = false;
    view.turnSide = null;
    view.preview = null;
    const role = state.table.lead === null ? 'lead' : 'answer';
    playCard(state, SIDE_PLAYER, card.id);
    flyToTable(entryOf(card.id), role);
    layoutHands(0.1);
    if (role === 'lead') {
      view.tell = '';
      view.resultText = '';
      view.banner = { text: `${OPPONENT_NAME} answers…`, tone: 'opponent' };
      announce(`You lead ${cardName(card)}.`);
      tweens.after(0.6, opponentAnswers);
    } else {
      view.banner = { text: 'The trick resolves…', tone: 'neutral' };
      announce(`You answer ${cardName(card)}.`);
      tweens.after(0.55, resolve);
    }
    return true;
  }

  function opponentAnswers() {
    view.turnSide = SIDE_OPPONENT;
    const lead = state.table.lead;
    const card = chooseAnswer(state.hands.opponent, lead, state.life.opponent, state.life.player, random, opponentSkill);
    const entry = entryOf(card.id);
    liftTo(tweens, entry.visual, TELL_LIFT, { delay: 0.2 });
    tweens.after(0.2, () => {
      entry.highlight = true;
      audio.tick();
    });
    tweens.after(0.9, () => {
      playCard(state, SIDE_OPPONENT, card.id);
      view.tell = answerTell(card, lead, resolveTrick(lead, card));
      flyToTable(entry, 'answer');
      layoutHands(0.1);
      tweens.after(0.7, resolve);
    });
  }

  function resolve() {
    view.turnSide = null;
    const record = resolveTable(state);
    lastRecord = record;
    const winnerCard = record.winner === record.leadBy ? record.lead : record.answer;
    const loserCard = winnerCard === record.lead ? record.answer : record.lead;
    const winnerEntry = entryOf(winnerCard.id);
    const loserEntry = entryOf(loserCard.id);
    if (winnerEntry) glowPulse(tweens, winnerEntry.visual);
    if (loserEntry) {
      shake(tweens, loserEntry.visual);
      loserEntry.dim = true;
    }
    view.resultText = record.text;
    view.log.push(`${record.trick}. ${record.text}`);
    const mine = record.winner === SIDE_PLAYER;
    view.banner = { text: mine ? 'You take the trick' : `${OPPONENT_NAME} takes the trick`, tone: mine ? 'player' : 'opponent' };
    view.life[record.loser] = record.after[record.loser];
    view.life[record.winner] = record.after[record.winner];
    const loserPanel = PANELS[record.loser];
    const winnerPanel = PANELS[record.winner];
    particles.floatNumber(loserPanel.x + loserPanel.w - 44, loserPanel.y + 48, `-${record.result.damage}`, '#ff6b6b');
    view.flash[record.loser] = 1;
    if (record.result.damage >= 4) view.shake = Math.min(1, record.result.damage / 8);
    audio.hit(record.result.damage / 4);
    if (record.result.heal > 0) {
      particles.floatNumber(winnerPanel.x + winnerPanel.w - 44, winnerPanel.y + 48, `+${record.result.heal}`, '#7ee2a0');
      tweens.after(0.25, () => audio.heal());
    }
    if (record.result.sting > 0) {
      particles.floatNumber(winnerPanel.x + winnerPanel.w - 44, winnerPanel.y + 48 + (record.result.heal > 0 ? 28 : 0), `-${record.result.sting} thorns`, '#bb6cff');
      view.flash[record.winner] = 0.6;
      tweens.after(0.3, () => audio.sting());
    }
    announce(`${record.text}. You ${view.life.player} life, ${OPPONENT_NAME} ${view.life.opponent}.`);
    tweens.after(1.5, sweepAndDraw);
  }

  function sweepAndDraw() {
    const record = lastRecord;
    [record.lead, record.answer].forEach((card, i) => {
      const entry = entryOf(card.id);
      if (!entry) return;
      entry.layer = LAYER_FLYING;
      slideTo(tweens, entry.visual, discardSlot(2), { delay: i * 0.06, duration: 0.4, onDone: () => removeCard(card.id) });
      tweens.add(entry.visual, { alpha: 0 }, { delay: 0.2 + i * 0.06, duration: 0.25 });
    });
    audio.slide();
    const drawn = drawAfterTrick(state);
    let delay = 0.35;
    for (const side of [state.leader, state.leader === SIDE_PLAYER ? SIDE_OPPONENT : SIDE_PLAYER]) {
      const card = drawn[side];
      if (!card) continue;
      const entry = addCard(card, deckSlot(), false, LAYER_FLYING);
      const index = state.hands[side].indexOf(card);
      const slot = side === SIDE_PLAYER ? playerHandSlot(index, state.hands[side].length) : opponentHandSlot(index, state.hands[side].length);
      slideTo(tweens, entry.visual, slot, { delay, duration: 0.45, onDone: () => { entry.layer = side === SIDE_PLAYER ? LAYER_PLAYER : LAYER_OPPONENT; } });
      if (side === SIDE_PLAYER) flipTo(tweens, entry.visual, true, { delay: delay + 0.25, duration: 0.3 });
      tweens.after(delay, () => audio.slide());
      delay += 0.18;
    }
    layoutHands(0.35);
    tweens.after(delay + 0.5, beginTrick);
  }

  function finish(outcome) {
    view.over = outcome;
    view.selectable = false;
    view.turnSide = null;
    view.banner = null;
    view.preview = null;
    view.tell = '';
    view.resultText = '';
    setHover(-1);
    onEnd(outcome, state);
  }

  /** Lift the hovered card, light it, and show what playing it would do. */
  function setHover(index) {
    if (index === view.hover) return;
    if (view.hover >= 0) {
      const previous = entryOf(state.hands.player[view.hover]?.id ?? '');
      if (previous) {
        liftTo(tweens, previous.visual, 0);
        previous.highlight = false;
        previous.badge = null;
      }
    }
    view.hover = index;
    if (index >= 0 && state.hands.player[index]) {
      const card = state.hands.player[index];
      const entry = entryOf(card.id);
      liftTo(tweens, entry.visual, PLAYER_HAND.lift);
      entry.highlight = true;
      audio.tick();
      const inKind = state.table.lead !== null && isInKind(state.table.lead, card);
      entry.badge = { text: `power ${powerOf(card, state.table.lead)}${inKind ? ' · in kind' : ''}` };
      view.preview = previewFor(card, state, resolveTrick);
    } else {
      view.preview = null;
    }
  }

  /** What her card backs give away before a lead: the suits she cannot answer in kind. */
  function readHerBacks() {
    const counts = suitCounts(state.hands.opponent);
    if (counts[3] > 0) return `Read her backs: she holds Gale, so she can answer any lead in kind.`;
    const missing = SUITS.filter((suit) => suit.id !== 3 && counts[suit.id] === 0).map((suit) => suit.name);
    if (missing.length === 0) return 'Read her backs: she can answer every suit in kind. Lead high, or bait with a cheap Root.';
    return `Read her backs: she holds no ${missing.join(' or ')}. Lead one and she cannot answer in kind.`;
  }

  function handWords() {
    return `In hand: ${state.hands.player.map((card, i) => `${i + 1} ${cardName(card)}`).join(', ')}.`;
  }

  return {
    view,
    state,
    start: deal,
    update(dt) {
      tweens.update(dt);
      particles.update(dt);
      view.flash.player = Math.max(0, view.flash.player - dt * 1.6);
      view.flash.opponent = Math.max(0, view.flash.opponent - dt * 1.6);
      view.shake = Math.max(0, view.shake - dt * 2.4);
    },
    /** Pointer moved to table point (px, py). */
    pointAt(px, py) {
      if (!view.selectable) {
        setHover(-1);
        return false;
      }
      setHover(hoveredPlayerCard(px, py, state.hands.player.length, view.hover));
      return view.hover >= 0;
    },
    /** Clicked: play the hovered card. */
    click() {
      return view.hover >= 0 ? playerPlays(view.hover) : false;
    },
    playIndex: playerPlays,
    setHoverIndex: setHover,
    isWaiting: () => view.selectable,
  };
}
