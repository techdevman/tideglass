// The screenshot scenes behind ?shot=title|table|win|loss&seed=N. Each plays the real duel
// forward with both seats on autopilot (the player's seat steered by Vesper's own judgement),
// jumps every animation to rest, and hands back one paint call. The same seed gives the same
// frame, so every screenshot is a render of the game's own code that can be made again.
import { createTweens } from './animate.js';
import { silentAudio } from './audio.js';
import { suitCounts } from './deck.js';
import { SIDE_PLAYER } from './match.js';
import { chooseAnswer, chooseLead } from './opponent.js';
import { createParticles } from './particles.js';
import { createRandom } from './random.js';
import { drawTable } from './render-table.js';
import { drawHelp, drawLoss, drawTitle, drawWin } from './scenes.js';
import { createDuel } from './turn-flow.js';

export const SHOT_NAMES = ['title', 'table', 'win', 'loss'];
/** Table time the pulses are frozen at, so a staged frame never depends on the clock. */
const FROZEN_TIME = 0.9;
const MID_DUEL_TRICK = 9;

/** The scene named `name`, staged from `seed`: { paint(ctx) }. An unknown name gives the title. */
export function stageShot(name, seed) {
  switch (name) {
    case 'table':
      return stageMidDuel(seed);
    case 'win':
    case 'loss':
      return stageEnding(name, seed);
    case 'help':
      return {
        paint: (ctx) => {
          drawTitle(ctx, FROZEN_TIME);
          drawHelp(ctx);
        },
      };
    default:
      return { paint: (ctx) => drawTitle(ctx, FROZEN_TIME) };
  }
}

/** A duel at rest after its deal, with its own tweens, particles and an autopilot's random. */
function buildRig(seed, opponentSkill) {
  const tweens = createTweens();
  const particles = createParticles(createRandom(seed + 99));
  let ended = null;
  const duel = createDuel({
    random: createRandom(seed),
    tweens,
    particles,
    audio: silentAudio(),
    announce: () => {},
    onEnd: (outcome) => {
      ended = outcome;
    },
    opponentSkill,
  });
  const rig = { duel, tweens, particles, pilot: createRandom(seed ^ 0x5bd1e995), outcome: () => ended };
  duel.start();
  settle(rig);
  return rig;
}

/** Run the table to rest: every tween, timer, flash and floating number through to its end. */
function settle(rig) {
  let guard = 0;
  do {
    rig.duel.update(10);
    guard += 1;
  } while (rig.tweens.busy() && guard < 200);
}

/** Play the player's seat once, at `skill` (1 best, 0 worst), and run the table to rest. */
function autopilotStep(rig, skill) {
  const { state } = rig.duel;
  const hand = state.hands.player;
  const card = state.table.lead === null
    ? chooseLead(hand, suitCounts(state.hands.opponent), state.life.player, state.life.opponent, rig.pilot, skill)
    : chooseAnswer(hand, state.table.lead, state.life.player, state.life.opponent, rig.pilot, skill);
  rig.duel.playIndex(hand.indexOf(card));
  settle(rig);
}

/** Mid-duel: Vesper has led, the player must answer, and the best answer is lifted with its preview. */
function stageMidDuel(seed) {
  const rig = buildRig(seed, 1);
  for (let guard = 0; guard < 60 && rig.outcome() === null; guard += 1) {
    const { state } = rig.duel;
    if (rig.duel.isWaiting() && state.table.lead !== null && state.trick >= MID_DUEL_TRICK) break;
    if (rig.duel.isWaiting()) autopilotStep(rig, 1);
    else settle(rig);
  }
  const { state } = rig.duel;
  if (rig.duel.isWaiting() && state.hands.player.length > 0) {
    const best = state.table.lead === null
      ? chooseLead(state.hands.player, suitCounts(state.hands.opponent), state.life.player, state.life.opponent, rig.pilot, 1)
      : chooseAnswer(state.hands.player, state.table.lead, state.life.player, state.life.opponent, rig.pilot, 1);
    rig.duel.setHoverIndex(state.hands.player.indexOf(best));
    settle(rig);
  }
  return { paint: (ctx) => drawTable(ctx, rig.duel.view, FROZEN_TIME) };
}

/**
 * A finished duel with the wanted winner, its ending screen and particles mid-air. The losing
 * seat plays below its best, not at its worst, so the final totals look like a fought duel.
 */
function stageEnding(name, seed) {
  const wantWin = name === 'win';
  let rig = null;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    rig = buildRig(seed + attempt * 101, wantWin ? 0.4 : 1);
    for (let guard = 0; guard < 80 && rig.outcome() === null; guard += 1) {
      if (rig.duel.isWaiting()) autopilotStep(rig, wantWin ? 0.8 : 0.4);
      else settle(rig);
    }
    const outcome = rig.outcome();
    if (outcome !== null && (outcome.winner === SIDE_PLAYER) === wantWin) break;
  }
  if (wantWin) {
    rig.particles.burstConfetti(640, 250);
    rig.particles.advance(0.9);
  } else {
    rig.particles.rainGlass();
    rig.particles.advance(4);
  }
  return {
    paint: (ctx) => {
      drawTable(ctx, rig.duel.view, FROZEN_TIME);
      if (wantWin) drawWin(ctx, rig.duel.state, FROZEN_TIME);
      else drawLoss(ctx, rig.duel.state, FROZEN_TIME);
      rig.particles.draw(ctx);
    },
  };
}
