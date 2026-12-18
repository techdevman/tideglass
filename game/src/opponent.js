// Vesper, the opponent. She plays a readable game: she sees only what you see of her (the suit
// of each card back), she lifts the card she means to play before she plays it, and every lead
// and answer comes with a tell in words. Her choices are scored, never random beyond a hair's
// breadth of tie-breaking, so what she does can be learned and countered.
import { SUIT_EMBER, SUIT_GALE, SUIT_ROOT, SUIT_TIDE, cardName } from './deck.js';
import { resolveTrick } from './rules.js';

export const OPPONENT_NAME = 'Vesper';

/** How much a card in hand is worth keeping: high cards answer later threats. */
const KEEP_WEIGHT = 0.3;
const LETHAL_BONUS = 40;
const DEATH_PENALTY = 40;

/** Every answer in `hand` to `lead`, scored from the follower's seat. Higher is better for her. */
export function rateAnswers(hand, lead, ownLife, rivalLife) {
  return hand.map((card) => {
    const result = resolveTrick(lead, card);
    const wins = result.winner === 'follower';
    let swing = wins ? result.damage + result.heal - result.sting : -result.damage - result.heal + result.sting;
    if (wins && result.damage >= rivalLife) swing += LETHAL_BONUS;
    if (!wins && result.damage >= ownLife) swing -= DEATH_PENALTY;
    const score = swing - KEEP_WEIGHT * card.value;
    return { card, score, result, wins };
  });
}

/** Every lead in `hand`, scored against what the rival's card backs give away. */
export function rateLeads(hand, rivalSuitCounts, ownLife, rivalLife) {
  const rivalHandSize = rivalSuitCounts.reduce((sum, n) => sum + n, 0);
  return hand.map((card) => {
    let score = card.value;
    const rivalInKind = card.suit === SUIT_GALE ? rivalHandSize : rivalSuitCounts[card.suit] + rivalSuitCounts[SUIT_GALE];
    if (rivalInKind === 0) score += 2.5;
    else score -= 0.6 * rivalInKind;
    if (card.suit === SUIT_ROOT && card.value <= 3) score += 2;
    if (card.suit === SUIT_EMBER && card.value >= 6) score += 1;
    if (card.suit === SUIT_TIDE && ownLife <= 12 && card.value >= 5) score += 1.5;
    if (card.suit === SUIT_GALE) score -= 1.5;
    if (card.value >= 8 && rivalLife > 8) score -= 1;
    return { card, score };
  });
}

/**
 * Her answer to `lead`. `skill` runs from 1 (her best) to 0 (her worst); the screenshot scenes
 * use the ends, a live duel always plays at 1. `random` only breaks ties.
 */
export function chooseAnswer(hand, lead, ownLife, rivalLife, random, skill = 1) {
  return pickBySkill(rateAnswers(hand, lead, ownLife, rivalLife), random, skill).card;
}

/** Her lead for a new trick, reading the rival's suit backs. */
export function chooseLead(hand, rivalSuitCounts, ownLife, rivalLife, random, skill = 1) {
  return pickBySkill(rateLeads(hand, rivalSuitCounts, ownLife, rivalLife), random, skill).card;
}

/** What she says as she leads: her plan, and what she read from your backs. */
export function leadTell(card, rivalSuitCounts) {
  const name = cardName(card);
  const rivalInKind = rivalSuitCounts[card.suit] + rivalSuitCounts[SUIT_GALE];
  let plan;
  switch (card.suit) {
    case SUIT_EMBER:
      plan = `${OPPONENT_NAME} leads ${name}, hoping to scorch.`;
      break;
    case SUIT_TIDE:
      plan = `${OPPONENT_NAME} leads ${name}, looking to mend.`;
      break;
    case SUIT_ROOT:
      plan = card.value <= 3 ? `${OPPONENT_NAME} leads a cheap ${name}: beat it and feel the thorns.` : `${OPPONENT_NAME} leads ${name}, thorned either way.`;
      break;
    default:
      plan = `${OPPONENT_NAME} leads ${name}: every suit answers it in kind.`;
  }
  if (card.suit !== SUIT_GALE && rivalInKind === 0) plan += ' She knows you hold none of it.';
  return plan;
}

/** What she says as she answers. */
export function answerTell(card, lead, result) {
  const name = cardName(card);
  if (result.winner === 'follower') {
    if (result.inKind) return `${OPPONENT_NAME} answers in kind with ${name}.`;
    return `${OPPONENT_NAME} tops it with ${name}.`;
  }
  if (card.suit === SUIT_ROOT) return `${OPPONENT_NAME} throws ${name} under it: thorns.`;
  if (card.value <= 3) return `${OPPONENT_NAME} throws away ${name}.`;
  return `${OPPONENT_NAME} gives up ${name}.`;
}

/** Her mood, from her life: shown beside her name so a glance tells how the duel stands. */
export function moodOf(life) {
  if (life >= 14) return { word: 'composed', color: '#9fd8ff' };
  if (life >= 7) return { word: 'wary', color: '#ffd37a' };
  return { word: 'desperate', color: '#ff8a7a' };
}

function pickBySkill(rated, random, skill) {
  const sorted = rated.slice().sort((a, b) => b.score - a.score || a.card.value - b.card.value);
  if (skill >= 1) return tieBreak(sorted, random, true);
  if (skill <= 0) return tieBreak(sorted, random, false);
  const index = Math.min(sorted.length - 1, Math.floor((1 - skill) * sorted.length));
  return sorted[index];
}

function tieBreak(sorted, random, best) {
  const edge = best ? sorted[0] : sorted[sorted.length - 1];
  const ties = sorted.filter((entry) => Math.abs(entry.score - edge.score) < 0.001);
  return ties[Math.floor(random() * ties.length)];
}
