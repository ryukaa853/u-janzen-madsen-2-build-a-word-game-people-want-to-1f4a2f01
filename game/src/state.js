// The game state: screens, rounds, scoring, the echo chain, and every move a player makes.
// Pure logic — no drawing, no input — so the screenshot autopilot can play it for real.
import {
  CHAIN_STEP,
  ECHO_TILE_BONUS,
  HINT_COOLDOWN,
  LENGTH_POINTS,
  MESSAGE_SECONDS,
  MIN_WORD,
  ROUNDS,
  TARGET_BONUS,
} from './config.js';
import { buildGrid, clearAndRefill, findAnyWord, neighbours, shuffleGrid, stampWord } from './grid.js';
import { WORD_SET, WORDS_BY_FIRST } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSED = 'paused';

/** A fresh game, on the title screen, waiting for the player to start. */
export function createGame(random) {
  return {
    random,
    screen: SCREEN_TITLE,
    roundIndex: 0,
    grid: [],
    size: ROUNDS[0].size,
    path: [],
    word: '',
    roundScore: 0,
    totalScore: 0,
    timeLeft: ROUNDS[0].seconds,
    target: ROUNDS[0].target,
    chain: 0,
    bestChain: 0,
    echoLetter: null,
    wordsFound: [],
    roundWords: [],
    message: '',
    messageKind: '',
    messageUntil: 0,
    elapsed: 0,
    hintPath: null,
    hintUntil: 0,
    hintReadyAt: 0,
    targetSmashed: false,
    roundFailed: false,
    roundSummary: null,
  };
}

/** The current round's setup. */
export function roundConfig(game) {
  return ROUNDS[game.roundIndex];
}

/** Start (or restart) a round: fresh board, fresh clock, chain kept only within a game. */
export function startRound(game, roundIndex) {
  game.roundIndex = roundIndex;
  const cfg = ROUNDS[roundIndex];
  game.size = cfg.size;
  game.grid = buildGrid(game.random, cfg.size, cfg.goldTiles);
  game.path = [];
  game.word = '';
  game.roundScore = 0;
  game.timeLeft = cfg.seconds;
  game.target = cfg.target;
  game.chain = 0;
  game.echoLetter = null;
  game.roundWords = [];
  game.message = '';
  game.hintPath = null;
  game.hintReadyAt = 0;
  game.targetSmashed = false;
  game.roundFailed = false;
  game.screen = SCREEN_PLAY;
}

/** Start a whole new game from round 1. */
export function startGame(game) {
  game.totalScore = 0;
  game.wordsFound = [];
  game.bestChain = 0;
  startRound(game, 0);
}

/** Mark every tile of the last accepted word's first and last letters as echo tiles. */
function markEchoTiles(game, word) {
  const first = word[0];
  const last = word[word.length - 1];
  for (let r = 0; r < game.size; r += 1) {
    for (let c = 0; c < game.size; c += 1) {
      const tile = game.grid[r][c];
      tile.echo = tile.letter === first || tile.letter === last;
    }
  }
}

/** Points for a word: length base, chain multiplier, echo tiles, gold tiles. */
export function scoreWord(game, word, path) {
  const base = LENGTH_POINTS[Math.min(word.length, 8)] ?? LENGTH_POINTS[8];
  const chained = game.echoLetter !== null && word[0].toUpperCase() === game.echoLetter;
  const chain = chained ? game.chain + 1 : 1;
  const echoTiles = path.filter(([r, c]) => game.grid[r][c].echo).length;
  const goldTiles = path.filter(([r, c]) => game.grid[r][c].gold).length;
  const multiplied = Math.round(base * (1 + CHAIN_STEP * (chain - 1)));
  const points = multiplied + echoTiles * ECHO_TILE_BONUS + goldTiles * base;
  return { points, chain, chained, echoTiles, goldTiles, base };
}

/** The feedback message shown after a move. */
function say(game, text, kind) {
  game.message = text;
  game.messageKind = kind;
  game.messageUntil = game.elapsed + MESSAGE_SECONDS;
}

/** Add a tile to the current path when it is adjacent and not already used. */
export function selectTile(game, r, c) {
  if (game.screen !== SCREEN_PLAY) return false;
  const key = `${r},${c}`;
  const index = game.path.findIndex(([pr, pc]) => pr === r && pc === c);
  if (index !== -1) {
    // Tapping a tile already in the path trims the path back to it.
    game.path = game.path.slice(0, index + 1);
    game.word = game.path.map(([pr, pc]) => game.grid[pr][pc].letter).join('');
    return true;
  }
  if (game.path.length > 0) {
    const [lr, lc] = game.path[game.path.length - 1];
    const adjacent = neighbours(game.size, lr, lc).some(([nr, nc]) => nr === r && nc === c);
    if (!adjacent) return false;
  }
  game.path.push([r, c]);
  game.word = game.path.map(([pr, pc]) => game.grid[pr][pc].letter).join('');
  return true;
}

/** Remove the last tile from the current path. */
export function undoTile(game) {
  if (game.path.length === 0) return;
  game.path.pop();
  game.word = game.path.map(([pr, pc]) => game.grid[pr][pc].letter).join('');
}

/** Clear the current path without submitting. */
export function clearPath(game) {
  game.path = [];
  game.word = '';
}

/** Submit the current word. Returns 'accepted' | 'rejected' | 'ignored'. */
export function submitWord(game) {
  if (game.screen !== SCREEN_PLAY) return 'ignored';
  const word = game.word.toLowerCase();
  if (word.length < MIN_WORD) {
    say(game, `Too short — words need ${MIN_WORD}+ letters.`, 'bad');
    return 'rejected';
  }
  if (!WORD_SET.has(word)) {
    say(game, `"${word.toUpperCase()}" is not in the wordbook — try another.`, 'bad');
    clearPath(game);
    return 'rejected';
  }
  const scored = scoreWord(game, word, game.path);
  game.chain = scored.chain;
  if (game.chain > game.bestChain) game.bestChain = game.chain;
  game.roundScore += scored.points;
  game.totalScore += scored.points;
  const entry = { word: word.toUpperCase(), points: scored.points, chain: scored.chain };
  game.wordsFound.push(entry);
  game.roundWords.push(entry);
  game.echoLetter = word[word.length - 1].toUpperCase();
  const usedPath = [...game.path];
  clearAndRefill(game.grid, game.random, usedPath);
  // Stamp a word starting with the new echo letter onto the refilled board, so the
  // chain is always continuable by skill, never by luck.
  const chainWords = (WORDS_BY_FIRST.get(game.echoLetter.toLowerCase()) ?? []).filter(
    (w) => w.length >= 3 && w.length <= 6,
  );
  if (chainWords.length > 0) {
    const pick = chainWords[Math.floor(game.random() * chainWords.length)];
    stampWord(game.grid, game.random, pick);
  }
  markEchoTiles(game, word.toUpperCase());
  clearPath(game);
  const chainText = scored.chained ? ` Chain x${scored.chain}!` : '';
  const echoText = scored.echoTiles > 0 ? ` +${scored.echoTiles * ECHO_TILE_BONUS} echo` : '';
  const goldText = scored.goldTiles > 0 ? ` +gold!` : '';
  say(game, `${word.toUpperCase()} +${scored.points} points!${chainText}${echoText}${goldText}`, 'good');
  if (game.roundScore >= game.target && !game.targetSmashed) {
    game.targetSmashed = true;
    game.roundScore += TARGET_BONUS;
    game.totalScore += TARGET_BONUS;
    endRound(game, true);
  }
  return 'accepted';
}

/** Shuffle the board's letters. Costs nothing, keeps the chain. */
export function shuffleBoard(game) {
  if (game.screen !== SCREEN_PLAY) return;
  clearPath(game);
  shuffleGrid(game.grid, game.random);
  say(game, 'Board shuffled — the echo stays.', 'good');
}

/** Highlight a findable word on the board for a few seconds (cooldown applies). */
export function useHint(game) {
  if (game.screen !== SCREEN_PLAY) return false;
  if (game.elapsed < game.hintReadyAt) return false;
  const found = findAnyWord(game.grid, game.echoLetter);
  if (found === null) return false;
  game.hintPath = found.path;
  game.hintUntil = game.elapsed + 4;
  game.hintReadyAt = game.elapsed + HINT_COOLDOWN;
  say(game, `Hint: a ${found.word.length}-letter word is glowing.`, 'good');
  return true;
}

/** End the round: target smashed, or the clock ran out. */
export function endRound(game, smashed) {
  const cfg = roundConfig(game);
  const passed = smashed || game.roundScore >= game.target;
  game.roundFailed = !passed;
  game.roundSummary = {
    round: cfg.round,
    score: game.roundScore,
    target: cfg.target,
    words: [...game.roundWords],
    smashed,
  };
  clearPath(game);
  game.hintPath = null;
  game.screen = passed ? SCREEN_ROUND_END : SCREEN_OVER;
}

/** Advance the clock; the round ends when time runs out. */
export function tick(game, dt) {
  game.elapsed += dt;
  if (game.screen !== SCREEN_PLAY) return;
  game.timeLeft -= dt;
  if (game.message !== '' && game.elapsed > game.messageUntil) game.message = '';
  if (game.hintPath !== null && game.elapsed > game.hintUntil) game.hintPath = null;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    endRound(game, false);
  }
}

/** Move to the next round, or to the game-over screen after the last one. */
export function nextRound(game) {
  if (game.roundIndex + 1 >= ROUNDS.length) {
    game.screen = SCREEN_OVER;
    return;
  }
  startRound(game, game.roundIndex + 1);
}

/** The word currently spelled, for the HUD. */
export function currentWord(game) {
  return game.word;
}

/** Is `word` a legal next chain word (starts with the echo letter)? */
export function isChainWord(game, word) {
  return game.echoLetter !== null && word.length > 0 && word[0].toUpperCase() === game.echoLetter;
}
