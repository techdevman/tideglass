// How hard Vesper plays, picked on the title screen with a click or the keys 1 to 3. Each
// level sets the skill she picks her cards with (1 is her best, see opponent.js) and the life
// the player starts on; she always starts on START_LIFE. The chip row's geometry lives here
// too so that the title scene draws it and main.js hit-tests it from the same numbers.
import { TABLE_W } from './layout.js';
import { START_LIFE } from './rules.js';

export const DIFFICULTIES = [
  {
    id: 'calm',
    name: 'Calm',
    key: '1',
    skill: 0.45,
    playerLife: START_LIFE,
    blurb: 'She plays loosely and lets tricks go. Twenty life each.',
  },
  {
    id: 'keen',
    name: 'Keen',
    key: '2',
    skill: 1,
    playerLife: START_LIFE,
    blurb: 'She plays her best. Twenty life each.',
  },
  {
    id: 'ruthless',
    name: 'Ruthless',
    key: '3',
    skill: 1,
    playerLife: 14,
    blurb: 'Her best, and you start the duel wounded: 14 life to her 20.',
  },
];

export const DEFAULT_DIFFICULTY = 1;

/** The row of three chips under the rules on the title screen. */
export const CHIP_ROW = { y: 442, w: 136, h: 34, spacing: 152, centerX: TABLE_W / 2 + 58 };

export function chipCenterX(index) {
  return CHIP_ROW.centerX + (index - 1) * CHIP_ROW.spacing;
}

/** The chip under table point (x, y), or -1. */
export function difficultyAt(x, y) {
  if (Math.abs(y - CHIP_ROW.y) > CHIP_ROW.h / 2) return -1;
  for (let i = 0; i < DIFFICULTIES.length; i += 1) {
    if (Math.abs(x - chipCenterX(i)) <= CHIP_ROW.w / 2) return i;
  }
  return -1;
}
