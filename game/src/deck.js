// The Tideglass deck: four original suits, each told apart by colour AND shape, values 1 to 9.
// Thirty-six cards. Each suit carries one rule (see rules.js); the deck only knows what they
// look like and what they are called.
import { shuffleInPlace } from './random.js';

export const SUIT_TIDE = 0;
export const SUIT_EMBER = 1;
export const SUIT_ROOT = 2;
export const SUIT_GALE = 3;

/** Suit art and words. `shape` names the glyph render-cards.js draws; nothing relies on text alone. */
export const SUITS = [
  {
    id: SUIT_TIDE,
    name: 'Tide',
    shape: 'wave',
    color: '#3f9bff',
    deep: '#1a56c4',
    pale: '#d8ebff',
    effect: 'Mend',
    rule: 'wins: heal 2',
  },
  {
    id: SUIT_EMBER,
    name: 'Ember',
    shape: 'flame',
    color: '#ff7a24',
    deep: '#c2410c',
    pale: '#ffe3cf',
    effect: 'Scorch',
    rule: 'wins: +2 damage',
  },
  {
    id: SUIT_ROOT,
    name: 'Root',
    shape: 'stone',
    color: '#3fc46a',
    deep: '#15803d',
    pale: '#d9f7e2',
    effect: 'Thorns',
    rule: 'loses: stings 2 back',
  },
  {
    id: SUIT_GALE,
    name: 'Gale',
    shape: 'star',
    color: '#bb6cff',
    deep: '#7e22ce',
    pale: '#efdcff',
    effect: 'Every suit',
    rule: 'always in kind',
  },
];

export const LOWEST_VALUE = 1;
export const HIGHEST_VALUE = 9;
export const HAND_SIZE = 5;

/** Every card of the deck, in suit then value order. Each card is its own object with a stable id. */
export function buildDeck() {
  const cards = [];
  for (const suit of SUITS) {
    for (let value = LOWEST_VALUE; value <= HIGHEST_VALUE; value += 1) {
      cards.push({ id: `${suit.name.toLowerCase()}-${value}`, suit: suit.id, value });
    }
  }
  return cards;
}

/** A fresh deck, shuffled by the seeded `random`. */
export function shuffledDeck(random) {
  return shuffleInPlace(buildDeck(), random);
}

/** Take `count` cards off the top of `deck` (its end). Returns the cards taken, in draw order. */
export function drawCards(deck, count) {
  const taken = [];
  while (taken.length < count && deck.length > 0) taken.push(deck.pop());
  return taken;
}

/** Deal opening hands, one card to each side in turn, as a dealer would. */
export function dealHands(deck, handSize = HAND_SIZE) {
  const player = [];
  const opponent = [];
  for (let round = 0; round < handSize; round += 1) {
    player.push(...drawCards(deck, 1));
    opponent.push(...drawCards(deck, 1));
  }
  return { player, opponent };
}

export function suitOf(card) {
  return SUITS[card.suit];
}

/** 'Ember 7', the words used in tells, logs and the status line. */
export function cardName(card) {
  return `${suitOf(card).name} ${card.value}`;
}

/** How many cards of each suit a hand holds, by suit id: what a face-down hand still gives away. */
export function suitCounts(hand) {
  const counts = [0, 0, 0, 0];
  for (const card of hand) counts[card.suit] += 1;
  return counts;
}

/** Hands are shown sorted by suit then value so a glance finds the answer in kind. */
export function sortHand(hand) {
  return hand.slice().sort((a, b) => a.suit - b.suit || a.value - b.value);
}
