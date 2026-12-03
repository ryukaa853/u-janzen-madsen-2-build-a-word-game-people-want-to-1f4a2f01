// The letter board: building it, planting findable words in it, finding paths through it,
// and refilling it with gravity after words are taken.
import { LETTER_BAG } from './config.js';
import { int } from './random.js';
import { WORD_LIST, WORDS_BY_FIRST } from './words.js';

/** A tile: one letter, and whether it is gold (double points) or an echo tile. */
export function makeTile(letter, gold = false) {
  return { letter, gold, echo: false };
}

/** The 8 neighbours of a cell (including diagonals), inside the board. */
export function neighbours(size, r, c) {
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) out.push([nr, nc]);
    }
  }
  return out;
}

/** A random letter from the weighted bag. */
export function randomLetter(random) {
  return LETTER_BAG[int(random, LETTER_BAG.length)];
}

/**
 * Find a path spelling `word` on `grid` (a size x size array of tiles), using each cell at
 * most once and stepping only to neighbours. Returns the list of [r, c] cells, or null.
 * `mustStart` (a letter) restricts the first cell when given.
 */
export function findPath(grid, word, mustStart = null) {
  const size = grid.length;
  const letters = word.toUpperCase().split('');
  const used = new Set();
  const path = [];
  function walk(r, c, i) {
    if (grid[r][c].letter !== letters[i]) return false;
    if (mustStart !== null && i === 0 && letters[0] !== mustStart) return false;
    const key = r * size + c;
    if (used.has(key)) return false;
    used.add(key);
    path.push([r, c]);
    if (i === letters.length - 1) return true;
    for (const [nr, nc] of neighbours(size, r, c)) {
      if (walk(nr, nc, i + 1)) return true;
    }
    used.delete(key);
    path.pop();
    return false;
  }
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c].letter === letters[0] && walk(r, c, 0)) return [...path];
    }
  }
  return null;
}

/** The longest word from the wordbook that can be spelled on this grid right now. */
export function findAnyWord(grid, mustStart = null) {
  const candidates = mustStart
    ? [...(WORDS_BY_FIRST.get(mustStart.toLowerCase()) ?? [])]
    : [...WORD_LIST];
  candidates.sort((a, b) => b.length - a.length);
  for (const word of candidates) {
    const path = findPath(grid, word, mustStart);
    if (path !== null) return { word, path };
  }
  return null;
}

/**
 * Lay a word onto empty cells of the grid along a random walk, so the board always holds
 * at least one word to find. Returns true when the word was planted.
 */
function plantWord(grid, random, word) {
  const size = grid.length;
  const letters = word.toUpperCase().split('');
  for (let attempt = 0; attempt < 40; attempt += 1) {
    let r = int(random, size);
    let c = int(random, size);
    const cells = [[r, c]];
    const taken = new Set([r * size + c]);
    let ok = true;
    for (let i = 1; i < letters.length; i += 1) {
      const options = neighbours(size, r, c).filter(([nr, nc]) => !taken.has(nr * size + nc));
      if (options.length === 0) {
        ok = false;
        break;
      }
      [r, c] = options[int(random, options.length)];
      taken.add(r * size + c);
      cells.push([r, c]);
    }
    if (!ok) continue;
    // Only plant where the cells are still empty (null) or already hold the same letter.
    if (cells.every(([pr, pc], i) => grid[pr][pc] === null || grid[pr][pc].letter === letters[i])) {
      cells.forEach(([pr, pc], i) => {
        grid[pr][pc] = makeTile(letters[i]);
      });
      return true;
    }
  }
  return false;
}

/**
 * Build a fresh board: plant two or three words from the wordbook, fill the rest with
 * weighted random letters, and sprinkle gold tiles. The same seed always builds the same board.
 */
export function buildGrid(random, size, goldTiles, seedWords = 3) {
  const grid = Array.from({ length: size }, () => Array(size).fill(null));
  const shuffled = [...WORD_LIST].sort(() => random() - 0.5);
  let planted = 0;
  for (const word of shuffled) {
    if (planted >= seedWords) break;
    if (word.length > size + 2) continue;
    if (plantWord(grid, random, word)) planted += 1;
  }
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c] === null) grid[r][c] = makeTile(randomLetter(random));
    }
  }
  for (let i = 0; i < goldTiles; i += 1) {
    const r = int(random, size);
    const c = int(random, size);
    grid[r][c].gold = true;
  }
  return grid;
}

/**
 * Remove the tiles on `path`, let the tiles above fall down, and fill the top with fresh
 * letters. Returns the new grid (same array, mutated in place).
 */
export function clearAndRefill(grid, random, path) {
  const size = grid.length;
  const removed = new Set(path.map(([r, c]) => r * size + c));
  for (let c = 0; c < size; c += 1) {
    const kept = [];
    for (let r = size - 1; r >= 0; r -= 1) {
      if (!removed.has(r * size + c)) kept.push(grid[r][c]);
    }
    for (let r = size - 1, k = 0; r >= 0; r -= 1, k += 1) {
      grid[r][c] = k < kept.length ? kept[k] : makeTile(randomLetter(random));
    }
  }
  return grid;
}

/**
 * Lay a word onto the board along a random walk, overwriting the tiles it covers. Used
 * after a word is accepted: a word starting with the new echo letter is stamped in, so
 * the chain is always continuable by skill, never by luck.
 */
export function stampWord(grid, random, word) {
  const size = grid.length;
  const letters = word.toUpperCase().split('');
  for (let attempt = 0; attempt < 40; attempt += 1) {
    let r = int(random, size);
    let c = int(random, size);
    const cells = [[r, c]];
    const taken = new Set([r * size + c]);
    let ok = true;
    for (let i = 1; i < letters.length; i += 1) {
      const options = neighbours(size, r, c).filter(([nr, nc]) => !taken.has(nr * size + nc));
      if (options.length === 0) {
        ok = false;
        break;
      }
      [r, c] = options[int(random, options.length)];
      taken.add(r * size + c);
      cells.push([r, c]);
    }
    if (!ok) continue;
    cells.forEach(([pr, pc], i) => {
      grid[pr][pc].letter = letters[i];
    });
    return true;
  }
  return false;
}

/** Shuffle the board's letters in place (keeps gold tiles where they are). */
export function shuffleGrid(grid, random) {
  const size = grid.length;
  const letters = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) letters.push(grid[r][c].letter);
  }
  for (let i = letters.length - 1; i > 0; i -= 1) {
    const j = int(random, i + 1);
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  let k = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) grid[r][c].letter = letters[k++];
  }
  return grid;
}
