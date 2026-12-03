// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The game moves between five screens: title, play, paused, round end and game over.
//
// ?seed=N fixes the board. ?shot=start|play|end (with &seed=N) stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_ROUND_END,
  SCREEN_TITLE,
  clearPath,
  createGame,
  nextRound,
  selectTile,
  startGame,
  submitWord,
  shuffleBoard,
  tick,
  undoTile,
  useHint,
} from './state.js';
import {
  ACTION_BACK,
  ACTION_CONFIRM,
  ACTION_PAUSE,
  backAction,
  confirmAction,
  createInput,
} from './input.js';
import { createRenderer } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

// A debug handle for automated playtests (and nothing else): the game object and the
// renderer's layout, so a test can read the board and click real tiles.
window.__wordEcho = { game, layout: renderer.layout };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function start() {
    startGame(game);
    screen = SCREEN_PLAY;
    announce('Playing round 1. Spell a word of 3 or more letters.');
  }

  function endToOver() {
    screen = SCREEN_OVER;
    if (game.totalScore > best) {
      best = game.totalScore;
      saveBest(best);
    }
    announce(`Game over. Final score ${game.totalScore}. Best ${best}.`);
  }

  function draw() {
    renderer.draw(game, screen, best);
  }

  function onTile(r, c) {
    if (screen !== SCREEN_PLAY) {
      if (screen === SCREEN_TITLE) start();
      return;
    }
    if (selectTile(game, r, c)) sound.select();
    draw();
  }

  function onButton(id) {
    if (id === 'submit') {
      if (screen === SCREEN_PLAY) {
        const result = submitWord(game);
        if (result === 'accepted') {
          if (game.chain > 1) sound.chain();
          else sound.good();
          if (game.screen === SCREEN_ROUND_END) screen = SCREEN_ROUND_END;
          if (game.screen === SCREEN_OVER) endToOver();
        } else if (result === 'rejected') {
          sound.bad();
        }
      }
    } else if (id === 'clear') {
      if (screen === SCREEN_PLAY) clearPath(game);
    } else if (id === 'shuffle') {
      if (screen === SCREEN_PLAY) {
        shuffleBoard(game);
        sound.select();
      }
    } else if (id === 'hint') {
      if (screen === SCREEN_PLAY) {
        if (useHint(game)) sound.select();
      }
    } else if (id === 'next') {
      if (screen === SCREEN_ROUND_END) {
        nextRound(game);
        screen = game.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY;
        if (screen === SCREEN_OVER) endToOver();
        else announce(`Round ${game.roundIndex + 1}. Target ${game.target}.`);
      }
    } else if (id === 'again') {
      if (screen === SCREEN_OVER) start();
    }
    draw();
  }

  function onLetter(letter) {
    if (screen !== SCREEN_PLAY) return;
    // Typing a letter picks the first adjacent tile holding it (or any tile to start).
    const size = game.size;
    const candidates = [];
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (game.grid[r][c].letter === letter) candidates.push([r, c]);
      }
    }
    for (const [r, c] of candidates) {
      if (selectTile(game, r, c)) {
        sound.select();
        break;
      }
    }
    draw();
  }

  function onKey(action) {
    if (action === ACTION_CONFIRM) {
      const what = confirmAction(screen);
      if (what === 'start' || what === 'again') start();
      else if (what === 'submit') onButton('submit');
      else if (what === 'next') onButton('next');
      else if (what === 'resume') {
        screen = SCREEN_PLAY;
        draw();
      }
    } else if (action === ACTION_BACK) {
      const what = backAction(screen);
      if (what === 'clear') {
        clearPath(game);
        draw();
      } else if (what === 'resume') {
        screen = SCREEN_PLAY;
        draw();
      }
    } else if (action === ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        draw();
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        draw();
      }
    } else if (action === 'undo') {
      if (screen === SCREEN_PLAY) {
        undoTile(game);
        draw();
      }
    }
  }

  createInput(canvas, renderer.layout, {
    tile: onTile,
    button: onButton,
    letter: onLetter,
    key: onKey,
  });

  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP) {
        tick(game, STEP);
        accumulator -= STEP;
      }
      if (game.screen === SCREEN_ROUND_END) screen = SCREEN_ROUND_END;
      if (game.screen === SCREEN_OVER) endToOver();
    }
    draw();
    requestAnimationFrame(frame);
  }

  announce('Word Echo. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
