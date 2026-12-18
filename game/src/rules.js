// The rules of a Tideglass trick. Two cards meet: the lead and the answer. Power decides the
// trick, the difference in power is the damage, and the suits bend the outcome:
//   - Answering in the led suit is "in kind" and adds +2 power to the answer.
//   - Gale is every suit: it is always in kind, and any answer to a Gale lead is in kind.
//   - The leader wins ties.
//   - Ember (Scorch): when Ember wins, it deals +2 damage.
//   - Tide (Mend): when Tide wins, its player heals 2.
//   - Root (Thorns): when Root loses, the winner takes 2 damage.
import { SUIT_EMBER, SUIT_GALE, SUIT_ROOT, SUIT_TIDE, cardName } from './deck.js';

export const START_LIFE = 20;
export const IN_KIND_BONUS = 2;
export const SCORCH_BONUS = 2;
export const MEND_HEAL = 2;
export const THORNS_STING = 2;
export const LEAST_DAMAGE = 1;

/** Whether `answer` follows `lead` in kind: same suit, or either card is Gale. */
export function isInKind(lead, answer) {
  return answer.suit === lead.suit || answer.suit === SUIT_GALE || lead.suit === SUIT_GALE;
}

/** The power a card plays at: its value, plus the in-kind bonus when it answers a lead in kind. */
export function powerOf(card, lead = null) {
  if (lead === null) return card.value;
  return card.value + (isInKind(lead, card) ? IN_KIND_BONUS : 0);
}

/**
 * Resolve one trick. Returns who won ('leader' or 'follower'), both powers, the damage the
 * loser takes, the healing the winner gains, the sting the winner takes back, and the words.
 */
export function resolveTrick(lead, answer) {
  const leadPower = powerOf(lead);
  const answerPower = powerOf(answer, lead);
  const inKind = isInKind(lead, answer);
  const leaderWins = leadPower >= answerPower;
  const winning = leaderWins ? lead : answer;
  const losing = leaderWins ? answer : lead;
  let damage = Math.max(LEAST_DAMAGE, Math.abs(leadPower - answerPower));
  const effects = [];
  if (inKind) effects.push('in kind +2');
  if (winning.suit === SUIT_EMBER) {
    damage += SCORCH_BONUS;
    effects.push('Scorch +2');
  }
  let heal = 0;
  if (winning.suit === SUIT_TIDE) {
    heal = MEND_HEAL;
    effects.push('Mend 2');
  }
  let sting = 0;
  if (losing.suit === SUIT_ROOT) {
    sting = THORNS_STING;
    effects.push('Thorns 2');
  }
  return {
    winner: leaderWins ? 'leader' : 'follower',
    inKind,
    leadPower,
    answerPower,
    damage,
    heal,
    sting,
    effects,
    summary: `${cardName(winning)} takes ${cardName(losing)} for ${damage}`,
  };
}

/** Life after the trick, for the winner and the loser, clamped to [0, START_LIFE]. */
export function lifeAfterTrick(winnerLife, loserLife, result) {
  return {
    winner: clampLife(winnerLife + result.heal - result.sting),
    loser: clampLife(loserLife - result.damage),
  };
}

export function clampLife(life) {
  return Math.max(0, Math.min(START_LIFE, life));
}

/** The words shown under a trick: "Ember 7 beats Root 4 · Scorch +2 · Thorns 2". */
export function describeTrick(lead, answer, result) {
  const winner = result.winner === 'leader' ? lead : answer;
  const loser = result.winner === 'leader' ? answer : lead;
  const parts = [`${cardName(winner)} beats ${cardName(loser)}`];
  if (result.inKind) parts.push('in kind');
  if (winner.suit === SUIT_EMBER) parts.push('Scorch');
  if (winner.suit === SUIT_TIDE) parts.push('Mend');
  if (loser.suit === SUIT_ROOT) parts.push('Thorns');
  return parts.join(' · ');
}

/** One line per suit for the legend on the table: shape and colour carry it, words confirm it. */
export const SUIT_RULE_LINES = [
  { suit: SUIT_TIDE, text: 'Mend: wins, heal 2' },
  { suit: SUIT_EMBER, text: 'Scorch: wins, +2 damage' },
  { suit: SUIT_ROOT, text: 'Thorns: loses, stings 2' },
  { suit: SUIT_GALE, text: 'Every suit: always in kind' },
];
