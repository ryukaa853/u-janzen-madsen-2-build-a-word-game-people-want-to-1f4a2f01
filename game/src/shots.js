// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh game with a fixed seed, steered by a simple autopilot that finds real words
// on the board and submits them — so every frame is what a short game really looks like,
// and the same seed always gives the same frame.
import { STEP } from './config.js';
import { findAnyWord } from './grid.js';
import {
  SCREEN_OVER,
  SCREEN_PLAY,
  SCREEN_ROUND_END,
  SCREEN_TITLE,
  nextRound,
  selectTile,
  startGame,
  submitWord,
  tick,
} from './state.js';

/** Play one real word: pick the longest findable word (chained when possible) and submit it. */
function playOneWord(game) {
  const chained = game.echoLetter !== null ? findAnyWord(game.grid, game.echoLetter) : null;
  const found = chained ?? findAnyWord(game.grid, null);
  if (found === null) return false;
  for (const [r, c] of found.path) selectTile(game, r, c);
  return submitWord(game) === 'accepted';
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw and the best score to show.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'end') {
    game.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  startGame(game);
  // Play scene: finish round 1 for real (exactly one round), then play partway into
  // round 2 — a mid-round frame with a score, a live chain, an echo letter, gold tiles,
  // a part-spent clock, and a word half-spelled.
  if (name === 'play') {
    let guard = 0;
    let finishedRounds = 0;
    while (game.screen === SCREEN_PLAY && guard < 100 && finishedRounds < 1) {
      guard += 1;
      if (!playOneWord(game)) break;
      if (game.screen === SCREEN_ROUND_END) {
        nextRound(game);
        finishedRounds += 1;
      }
    }
    if (game.screen === SCREEN_ROUND_END) {
      nextRound(game);
      finishedRounds += 1;
    }
    // Round 2: at most two words (staying under the target), some clock spent, then a
    // word half-spelled so the selection path shows.
    guard = 0;
    let played = 0;
    while (game.screen === SCREEN_PLAY && played < 2 && game.roundScore < 100 && guard < 40) {
      guard += 1;
      if (!playOneWord(game)) break;
      played += 1;
    }
    for (let i = 0; i < 25 / STEP; i += 1) tick(game, STEP);
    const next = findAnyWord(game.grid, game.echoLetter) ?? findAnyWord(game.grid, null);
    if (next !== null) {
      const partial = next.path.slice(0, Math.min(3, next.path.length));
      for (const [r, c] of partial) selectTile(game, r, c);
    }
    return { screen: SCREEN_PLAY, best: game.totalScore };
  }
  // End scene: play round after round for real until the game ends — either by smashing
  // every round's target or by the clock running out — so the frame shows the real
  // game-over screen with a real final score and word list.
  let guard = 0;
  while (guard < 600) {
    guard += 1;
    if (game.screen === SCREEN_PLAY) {
      if (!playOneWord(game)) {
        // No word found (rare): run the clock out instead.
        for (let i = 0; i < 80 / STEP; i += 1) tick(game, STEP);
      }
    } else if (game.screen === SCREEN_ROUND_END) {
      nextRound(game);
    } else {
      break;
    }
  }
  return { screen: SCREEN_OVER, best: 0 };
}
