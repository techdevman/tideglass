// One duel of Tideglass: two hands, two life totals, a deck, a table with room for a lead and
// an answer, and the trick count. Pure state and the moves on it; nothing here animates or
// decides. turn-flow.js sequences a live duel over this, shots.js fast-forwards it.
import { dealHands, drawCards, shuffledDeck, sortHand } from './deck.js';
import { START_LIFE, describeTrick, lifeAfterTrick, resolveTrick } from './rules.js';

export const SIDE_PLAYER = 'player';
export const SIDE_OPPONENT = 'opponent';

/**
 * A freshly dealt duel. `firstLeader` leads the first trick; `playerLife` is the player's
 * starting life (the Ruthless setting lowers it), while the opponent always starts on START_LIFE.
 */
export function createMatch(random, firstLeader = SIDE_PLAYER, playerLife = START_LIFE) {
  const deck = shuffledDeck(random);
  const hands = dealHands(deck);
  return {
    deck,
    hands: { player: sortHand(hands.player), opponent: sortHand(hands.opponent) },
    life: { player: playerLife, opponent: START_LIFE },
    difficulty: 'Keen',
    tricks: { player: 0, opponent: 0 },
    leader: firstLeader,
    trick: 1,
    table: { lead: null, answer: null, leadBy: null },
    discard: [],
    history: [],
    lastTrick: null,
  };
}

export function otherSide(side) {
  return side === SIDE_PLAYER ? SIDE_OPPONENT : SIDE_PLAYER;
}

/** Whose card the table waits for: the leader, then the follower, then nobody until it resolves. */
export function sideToPlay(state) {
  if (state.table.lead === null) return state.leader;
  if (state.table.answer === null) return otherSide(state.leader);
  return null;
}

/** Move the card with `cardId` from `side`'s hand onto the table as the lead or the answer. */
export function playCard(state, side, cardId) {
  if (sideToPlay(state) !== side) throw new Error(`${side} cannot play now`);
  const hand = state.hands[side];
  const index = hand.findIndex((card) => card.id === cardId);
  if (index === -1) throw new Error(`${side} does not hold ${cardId}`);
  const [card] = hand.splice(index, 1);
  if (state.table.lead === null) {
    state.table.lead = card;
    state.table.leadBy = side;
  } else {
    state.table.answer = card;
  }
  return card;
}

/**
 * Resolve the two cards on the table: apply damage, healing and thorns, count the trick, hand
 * the lead to the winner and clear the table. Returns what happened, for the log and the screen.
 */
export function resolveTable(state) {
  const { lead, answer, leadBy } = state.table;
  if (lead === null || answer === null) throw new Error('the table is not full');
  const result = resolveTrick(lead, answer);
  const winner = result.winner === 'leader' ? leadBy : otherSide(leadBy);
  const loser = otherSide(winner);
  const life = lifeAfterTrick(state.life[winner], state.life[loser], result);
  const before = { ...state.life };
  state.life[winner] = life.winner;
  state.life[loser] = life.loser;
  // When the blow that empties the loser's life is answered by thorns that would empty the
  // winner's too, the winner holds on by a thread: the trick is theirs, and so is the duel.
  if (state.life[winner] <= 0 && state.life[loser] <= 0) state.life[winner] = 1;
  state.tricks[winner] += 1;
  const record = {
    trick: state.trick,
    lead,
    answer,
    leadBy,
    winner,
    loser,
    result,
    before,
    after: { ...state.life },
    text: describeTrick(lead, answer, result),
  };
  state.history.push(record);
  state.lastTrick = record;
  state.discard.push(lead, answer);
  state.table = { lead: null, answer: null, leadBy: null };
  state.leader = winner;
  state.trick += 1;
  return record;
}

/** After a trick both sides draw one card, winner first. Returns the cards drawn by side, or null. */
export function drawAfterTrick(state) {
  const drawn = { player: null, opponent: null };
  const order = [state.leader, otherSide(state.leader)];
  for (const side of order) {
    const [card] = drawCards(state.deck, 1);
    if (card) {
      state.hands[side].push(card);
      state.hands[side] = sortHand(state.hands[side]);
      drawn[side] = card;
    }
  }
  return drawn;
}

/**
 * Who has won, if anyone: a life total at zero ends it at once; with every card played the
 * higher life wins, then the more tricks, then the side that took the last trick.
 */
export function matchOutcome(state) {
  if (state.life.player <= 0 && state.life.opponent <= 0) {
    return { winner: state.lastTrick ? state.lastTrick.winner : SIDE_OPPONENT, reason: 'the last blow' };
  }
  if (state.life.player <= 0) return { winner: SIDE_OPPONENT, reason: 'life' };
  if (state.life.opponent <= 0) return { winner: SIDE_PLAYER, reason: 'life' };
  const cardsLeft = state.deck.length + state.hands.player.length + state.hands.opponent.length;
  if (cardsLeft > 0 || state.table.lead !== null) return null;
  if (state.life.player !== state.life.opponent) {
    return { winner: state.life.player > state.life.opponent ? SIDE_PLAYER : SIDE_OPPONENT, reason: 'more life left' };
  }
  if (state.tricks.player !== state.tricks.opponent) {
    return { winner: state.tricks.player > state.tricks.opponent ? SIDE_PLAYER : SIDE_OPPONENT, reason: 'more tricks' };
  }
  return { winner: state.lastTrick ? state.lastTrick.winner : SIDE_PLAYER, reason: 'the last trick' };
}

/** Tricks still to be played, counting the one on the table. */
export function tricksRemaining(state) {
  const onTable = state.table.lead === null ? 0 : 1;
  return Math.ceil((state.deck.length + state.hands.player.length + state.hands.opponent.length) / 2) + onTable;
}
