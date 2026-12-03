// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Minimum word length. */
export const MIN_WORD = 3;

/** Points by word length (index = length; 8+ uses the last entry). */
export const LENGTH_POINTS = { 3: 10, 4: 20, 5: 35, 6: 55, 7: 80, 8: 110 };

/** Bonus points for each echo tile used in a word. */
export const ECHO_TILE_BONUS = 3;

/** Bonus for smashing a round's target before the clock runs out. */
export const TARGET_BONUS = 25;

/** Chain multiplier: chain n multiplies the word's points by 1 + 0.5 * (n - 1). */
export const CHAIN_STEP = 0.5;

/** One round's setup. Grids grow, clocks tighten, targets rise. */
export const ROUNDS = [
  { round: 1, size: 5, seconds: 75, target: 80, goldTiles: 0 },
  { round: 2, size: 5, seconds: 70, target: 150, goldTiles: 3 },
  { round: 3, size: 6, seconds: 65, target: 250, goldTiles: 5 },
];

/** Seconds a hint stays on cooldown. */
export const HINT_COOLDOWN = 15;

/** How long a feedback message stays on screen, in seconds. */
export const MESSAGE_SECONDS = 2.2;

/** Weighted letter bag for filling tiles: common letters show up more often. */
export const LETTER_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-echo.best';

export const PALETTE = {
  backdrop: '#141021',
  panel: '#1e1830',
  panelEdge: '#3a2f5e',
  grid: '#221b38',
  tile: '#2e2450',
  tileEdge: '#4a3a78',
  tileSelected: '#f2c94c',
  tileEcho: '#7ee081',
  tileGold: '#ffd166',
  text: '#f4f1ff',
  muted: '#a99ec7',
  accent: '#f2c94c',
  good: '#7ee081',
  bad: '#ff6b6b',
  chain: '#ff9f5a',
  button: '#3d2f6b',
  buttonEdge: '#6b57a8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
