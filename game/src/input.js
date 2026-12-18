// Mouse and keyboard, turned into table coordinates and named actions. The canvas is drawn
// at 1280x720 and letterboxed by CSS, so every pointer event is mapped back onto the table.
import { TABLE_H, TABLE_W } from './layout.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_MUTE = 'mute';
export const ACTION_RESTART = 'restart';
export const ACTION_HELP = 'help';

export function createInput(canvas) {
  const pointer = { x: -1, y: -1, down: false, clicked: false };
  const actions = [];
  const cardKeys = [];

  function toTable(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * TABLE_W;
    pointer.y = ((event.clientY - rect.top) / rect.height) * TABLE_H;
  }

  canvas.addEventListener('pointermove', toTable);
  canvas.addEventListener('pointerdown', (event) => {
    toTable(event);
    pointer.down = true;
  });
  canvas.addEventListener('pointerup', (event) => {
    toTable(event);
    if (pointer.down) pointer.clicked = true;
    pointer.down = false;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.x = -1;
    pointer.y = -1;
    pointer.down = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    switch (event.key) {
      case 'Enter':
      case ' ':
        actions.push(ACTION_CONFIRM);
        event.preventDefault();
        break;
      case 'm':
      case 'M':
        actions.push(ACTION_MUTE);
        break;
      case 'r':
      case 'R':
        actions.push(ACTION_RESTART);
        break;
      case 'h':
      case 'H':
      case '?':
        actions.push(ACTION_HELP);
        break;
      default:
        if (event.key >= '1' && event.key <= '9') cardKeys.push(Number(event.key) - 1);
    }
  });

  return {
    pointer,
    /** The named actions pressed since the last frame, oldest first. */
    takeActions() {
      return actions.splice(0, actions.length);
    },
    /** The hand positions (0-based) chosen by number key since the last frame. */
    takeCardKeys() {
      return cardKeys.splice(0, cardKeys.length);
    },
    /** True once per click, then cleared. */
    takeClick() {
      const was = pointer.clicked;
      pointer.clicked = false;
      return was;
    },
    setPointing(on) {
      canvas.classList.toggle('pointing', on);
    },
  };
}
