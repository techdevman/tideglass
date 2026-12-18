// Boot and the frame loop. Four screens: title, the duel, the win and the loss. ?seed=N fixes
// the deal; ?shot=title|table|win|loss (with &seed=N) stages that screen at rest instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { createTweens } from './animate.js';
import { createAudio } from './audio.js';
import { DEFAULT_DIFFICULTY, DIFFICULTIES, difficultyAt } from './difficulty.js';
import { ACTION_CONFIRM, ACTION_HELP, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { TABLE_H, TABLE_W } from './layout.js';
import { SIDE_PLAYER } from './match.js';
import { createParticles } from './particles.js';
import { createRandom } from './random.js';
import { drawTable } from './render-table.js';
import { drawHelp, drawLoss, drawTitle, drawWin } from './scenes.js';
import { stageShot } from './shots.js';
import { createDuel } from './turn-flow.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_DUEL = 'duel';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSS = 'loss';

/** The longest frame the loop accepts; a hidden tab's long gap is dropped, not replayed. */
const MAX_FRAME = 0.1;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const canvas = document.getElementById('table');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

function announce(text) {
  status.textContent = text;
}

/** Keep the backing store sharp on high-density screens; the shot path stays at 1280x720 exactly. */
function fitCanvas(ratio) {
  canvas.width = Math.round(TABLE_W * ratio);
  canvas.height = Math.round(TABLE_H * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function runShot(name) {
  fitCanvas(1);
  const seed = Number.isInteger(seedParam) ? seedParam : 1;
  const scene = stageShot(name, seed);
  let painted = 0;
  function paint() {
    scene.paint(ctx);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  fitCanvas(Math.min(2, window.devicePixelRatio || 1));
  window.addEventListener('resize', () => fitCanvas(Math.min(2, window.devicePixelRatio || 1)));
  const input = createInput(canvas);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let duel = null;
  let particles = createParticles(Math.random);
  let nextSeed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 1e9);
  let time = 0;
  let last = performance.now();
  let helpOpen = false;
  let difficulty = DEFAULT_DIFFICULTY;
  let chipHover = -1;

  function chooseDifficulty(index) {
    if (index === difficulty) return;
    difficulty = index;
    audio.tick();
    announce(`Vesper plays ${DIFFICULTIES[index].name}. ${DIFFICULTIES[index].blurb}`);
  }

  function startDuel() {
    const seed = nextSeed;
    nextSeed = (nextSeed * 1103515245 + 12345) >>> 0;
    const tweens = createTweens();
    const level = DIFFICULTIES[difficulty];
    particles = createParticles(createRandom(seed + 99));
    duel = createDuel({
      random: createRandom(seed),
      tweens,
      particles,
      audio,
      announce,
      opponentSkill: level.skill,
      playerLife: level.playerLife,
      difficultyName: level.name,
      onEnd: (outcome, state) => {
        if (outcome.winner === SIDE_PLAYER) {
          screen = SCREEN_WIN;
          particles.burstConfetti(TABLE_W / 2, 250);
          audio.win();
          announce(`Victory. ${state.life.player} life left against ${state.life.opponent}. Enter to play again.`);
        } else {
          screen = SCREEN_LOSS;
          particles.rainGlass();
          audio.lose();
          announce(`Defeated. Vesper keeps ${state.life.opponent} life. Enter to try again.`);
        }
      },
    });
    screen = SCREEN_DUEL;
    duel.start();
  }

  function handleInput() {
    const clicked = input.takeClick();
    const actions = input.takeActions();
    const cardKeys = input.takeCardKeys();
    if (clicked || actions.length > 0 || cardKeys.length > 0) audio.unlock();
    for (const action of actions) {
      if (action === ACTION_MUTE) announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
      if (action === ACTION_RESTART && screen !== SCREEN_TITLE) startDuel();
      if (action === ACTION_HELP) {
        helpOpen = !helpOpen;
        announce(helpOpen ? 'Rules open. Press H to close.' : 'Rules closed.');
      }
    }
    if (helpOpen) {
      // The rules page takes every click and key but H until it is closed.
      if (clicked || actions.includes(ACTION_CONFIRM)) helpOpen = false;
      input.setPointing(false);
      return;
    }
    const confirmed = actions.includes(ACTION_CONFIRM);
    if (screen === SCREEN_TITLE) {
      // The keys 1 to 3 and the chips pick how hard Vesper plays; anything else deals.
      for (const index of cardKeys) if (index < DIFFICULTIES.length) chooseDifficulty(index);
      chipHover = difficultyAt(input.pointer.x, input.pointer.y);
      if (clicked && chipHover !== -1) chooseDifficulty(chipHover);
      else if (confirmed || clicked) startDuel();
      input.setPointing(true);
      return;
    }
    if (screen === SCREEN_WIN || screen === SCREEN_LOSS) {
      if (confirmed || clicked) startDuel();
      input.setPointing(true);
      return;
    }
    const pointing = duel.pointAt(input.pointer.x, input.pointer.y);
    input.setPointing(pointing);
    if (clicked) duel.click();
    for (const index of cardKeys) duel.playIndex(index);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += dt;
    handleInput();
    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, time, { difficulty, hover: chipHover });
      if (helpOpen) drawHelp(ctx);
      return;
    }
    if (!helpOpen) duel.update(dt);
    drawTable(ctx, duel.view, time);
    if (screen === SCREEN_WIN) drawWin(ctx, duel.state, time);
    if (screen === SCREEN_LOSS) drawLoss(ctx, duel.state, time);
    particles.draw(ctx);
    if (helpOpen) drawHelp(ctx);
  }

  announce('Tideglass. Click or press Enter to deal.');
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runGame();
