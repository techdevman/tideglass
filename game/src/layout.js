// Where everything sits on the 1280x720 table: the two hands, the two play slots, the deck,
// the life panels, the legend, the log and the banner. Every renderer and the pointer test
// read positions from here, so the table can be rearranged in one place.

export const TABLE_W = 1280;
export const TABLE_H = 720;

export const CARD_W = 104;
export const CARD_H = 146;
export const CARD_RADIUS = 10;

/** The player's fan along the bottom edge. */
export const PLAYER_HAND = { x: 640, y: 626, spacing: 116, fanDegrees: 3.2, arc: 6, lift: 28 };
/** Vesper's face-down row along the top, a little smaller. */
export const OPPONENT_HAND = { x: 640, y: 88, spacing: 92, scale: 0.78 };

/** The lead always lands on the left slot and the answer on the right. */
export const PLAY_SLOTS = {
  lead: { x: 566, y: 362 },
  answer: { x: 714, y: 362 },
};
export const DECK_SLOT = { x: 1128, y: 362 };
export const DISCARD_SLOT = { x: 152, y: 362 };

export const PANELS = {
  opponent: { x: 22, y: 20, w: 286, h: 124 },
  player: { x: 22, y: 576, w: 286, h: 124 },
  legend: { x: 972, y: 20, w: 286, h: 156 },
  log: { x: 972, y: 560, w: 286, h: 140 },
};

export const TELL_LINE = { x: 640, y: 170 };
export const BANNER = { x: 640, y: 226, w: 600, h: 44 };
export const RESULT_LINE = { x: 640, y: 470 };
export const PREVIEW_LINE = { x: 640, y: 506 };
export const TRICK_COUNTER = { x: 1128, y: 262 };

/** Position and tilt of card `index` of `count` in the player's fan. */
export function playerHandSlot(index, count) {
  const offset = index - (count - 1) / 2;
  const spacing = count > 6 ? PLAYER_HAND.spacing * 6 / count : PLAYER_HAND.spacing;
  return {
    x: PLAYER_HAND.x + offset * spacing,
    y: PLAYER_HAND.y + Math.abs(offset) * PLAYER_HAND.arc,
    rot: (offset * PLAYER_HAND.fanDegrees * Math.PI) / 180,
    scale: 1,
  };
}

/** Position of card `index` of `count` in Vesper's row. */
export function opponentHandSlot(index, count) {
  const offset = index - (count - 1) / 2;
  return {
    x: OPPONENT_HAND.x + offset * OPPONENT_HAND.spacing,
    y: OPPONENT_HAND.y,
    rot: 0,
    scale: OPPONENT_HAND.scale,
  };
}

export function playSlot(role) {
  return { ...PLAY_SLOTS[role], rot: 0, scale: 1 };
}

export function deckSlot(depth = 0) {
  return { x: DECK_SLOT.x + depth * 0.6, y: DECK_SLOT.y - depth * 0.6, rot: 0, scale: 1 };
}

export function discardSlot(depth = 0) {
  return { x: DISCARD_SLOT.x + depth * 0.4, y: DISCARD_SLOT.y - depth * 0.4, rot: 0, scale: 1 };
}

/** Whether table point (px, py) lies on a card centred at `slot`, ignoring its slight tilt. */
export function pointOnCard(px, py, slot, lift = 0) {
  const w = CARD_W * slot.scale;
  const h = CARD_H * slot.scale;
  return px >= slot.x - w / 2 && px <= slot.x + w / 2 && py >= slot.y - lift - h / 2 && py <= slot.y - lift + h / 2;
}

/** Which card of the player's fan the pointer is over, rightmost (topmost) first; -1 for none. */
export function hoveredPlayerCard(px, py, count, lifted = -1) {
  for (let index = count - 1; index >= 0; index -= 1) {
    if (pointOnCard(px, py, playerHandSlot(index, count), index === lifted ? PLAYER_HAND.lift : 0)) return index;
  }
  return -1;
}

export function pointInBox(px, py, box) {
  return px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h;
}
