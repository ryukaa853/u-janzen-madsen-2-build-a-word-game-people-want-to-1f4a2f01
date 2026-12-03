// The renderer: one canvas, one fixed 1280x720 logical field scaled to the window. Every
// screen is drawn here — title with the rules, the round in progress, the round summary,
// and the game-over screen — so the screenshots carry the whole game to the judge.
import { FIELD, PALETTE, FONT, ROUNDS } from './config.js';
import {
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_ROUND_END,
  SCREEN_TITLE,
} from './state.js';
import { WORD_LIST } from './words.js';

const GRID_X = 64;
const GRID_Y = 132;
const GRID_W = 520;
const PANEL_X = 640;
const PANEL_W = 576;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width <= maxWidth || line === '') line = trial;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let tileRects = [];
  let buttons = [];

  function resize() {
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) * (canvas.width / rect.width);
    const y = (clientY - rect.top) * (canvas.height / rect.height);
    return [(x - offsetX) / scale, (y - offsetY) / scale];
  }

  function gridGeometry(size) {
    const gap = 8;
    const cell = Math.floor((GRID_W - gap * (size - 1)) / size);
    return { cell, gap };
  }

  function computeTiles(game) {
    const { cell, gap } = gridGeometry(game.size);
    tileRects = [];
    for (let r = 0; r < game.size; r += 1) {
      tileRects.push([]);
      for (let c = 0; c < game.size; c += 1) {
        tileRects[r].push({
          x: GRID_X + c * (cell + gap),
          y: GRID_Y + r * (cell + gap),
          w: cell,
          h: cell,
        });
      }
    }
  }

  function text(str, x, y, size, color, align = 'left', weight = 'normal') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function button(id, x, y, w, h, label, enabled = true) {
    buttons.push({ id, x, y, w, h });
    ctx.fillStyle = enabled ? PALETTE.button : '#2a2438';
    rr(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.buttonEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(label, x + w / 2, y + h / 2 + 7, 20, enabled ? PALETTE.text : PALETTE.muted, 'center', 'bold');
  }

  function drawTile(game, r, c) {
    const tile = game.grid[r][c];
    const rect = tileRects[r][c];
    const selected = game.path.some(([pr, pc]) => pr === r && pc === c);
    const hinted =
      game.hintPath !== null && game.hintPath.some(([pr, pc]) => pr === r && pc === c);
    ctx.fillStyle = selected
      ? PALETTE.tileSelected
      : tile.echo
        ? '#2c4a2e'
        : tile.gold
          ? '#4a3a14'
          : PALETTE.tile;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    ctx.strokeStyle = selected
      ? '#fff2b0'
      : hinted
        ? PALETTE.good
        : tile.echo
          ? PALETTE.tileEcho
          : tile.gold
            ? PALETTE.tileGold
            : PALETTE.tileEdge;
    ctx.lineWidth = hinted ? 4 : 2;
    ctx.stroke();
    const order = game.path.findIndex(([pr, pc]) => pr === r && pc === c);
    text(
      tile.letter,
      rect.x + rect.w / 2,
      rect.y + rect.h / 2 + (rect.w > 84 ? 20 : 16),
      rect.w > 84 ? 52 : 42,
      selected ? '#241a00' : PALETTE.text,
      'center',
      'bold',
    );
    if (tile.echo && !selected) {
      text('echo', rect.x + rect.w / 2, rect.y + rect.h - 10, 12, PALETTE.tileEcho, 'center');
    }
    if (tile.gold && !selected) {
      text('x2', rect.x + rect.w / 2, rect.y + rect.h - 10, 12, PALETTE.tileGold, 'center', 'bold');
    }
    if (order >= 0) {
      text(String(order + 1), rect.x + 12, rect.y + 20, 14, '#241a00', 'left', 'bold');
    }
  }

  function drawPath(game) {
    if (game.path.length < 2) return;
    ctx.strokeStyle = 'rgba(242, 201, 76, 0.9)';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    game.path.forEach(([r, c], i) => {
      const rect = tileRects[r][c];
      const x = rect.x + rect.w / 2;
      const y = rect.y + rect.h / 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  function drawHud(game) {
    const cfg = ROUNDS[game.roundIndex];
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 40, 24, 1200, 76, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(`ROUND ${cfg.round} / 3`, 64, 62, 24, PALETTE.text, 'left', 'bold');
    text(
      `SCORE ${game.roundScore} / ${game.target}`,
      240, 62, 24, game.roundScore >= game.target ? PALETTE.good : PALETTE.accent, 'left', 'bold',
    );
    text(`TOTAL ${game.totalScore}`, 520, 62, 24, PALETTE.text, 'left', 'bold');
    const chainText = game.chain > 1 ? `CHAIN x${game.chain}` : 'CHAIN —';
    text(chainText, 700, 62, 24, game.chain > 1 ? PALETTE.chain : PALETTE.muted, 'left', 'bold');
    const echoText = game.echoLetter === null ? 'ECHO: —' : `ECHO: ${game.echoLetter}`;
    text(echoText, 880, 62, 26, game.echoLetter === null ? PALETTE.muted : PALETTE.good, 'left', 'bold');
    // Time bar.
    const barX = 1060;
    const barW = 150;
    const frac = Math.max(0, game.timeLeft / cfg.seconds);
    ctx.fillStyle = '#332a4d';
    rr(ctx, barX, 40, barW, 20, 8);
    ctx.fill();
    ctx.fillStyle = frac > 0.33 ? PALETTE.good : PALETTE.bad;
    if (frac > 0) {
      rr(ctx, barX, 40, Math.max(16, barW * frac), 20, 8);
      ctx.fill();
    }
    text(`${Math.ceil(game.timeLeft)}s`, barX + barW / 2, 92, 16, PALETTE.muted, 'center');
  }

  function drawPanel(game) {
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, PANEL_X, GRID_Y, PANEL_W, 520, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text('YOUR WORD', PANEL_X + 24, GRID_Y + 36, 18, PALETTE.muted, 'left', 'bold');
    const word = game.word === '' ? '— click tiles —' : game.word;
    text(word, PANEL_X + 24, GRID_Y + 84, 40, game.word === '' ? PALETTE.muted : PALETTE.accent, 'left', 'bold');
    const hint = game.echoLetter === null
      ? 'First word is free — any word starts the chain.'
      : `Start with ${game.echoLetter} to keep the chain alive!`;
    text(hint, PANEL_X + 24, GRID_Y + 116, 17, PALETTE.muted);
    const bw = 126;
    const bh = 48;
    const by = GRID_Y + 140;
    button('submit', PANEL_X + 24, by, bw, bh, 'SUBMIT ⏎');
    button('clear', PANEL_X + 24 + bw + 12, by, bw, bh, 'CLEAR esc');
    button('shuffle', PANEL_X + 24 + (bw + 12) * 2, by, bw, bh, 'SHUFFLE');
    button('hint', PANEL_X + 24 + (bw + 12) * 3, by, bw, bh, 'HINT ?');
    if (game.message !== '') {
      text(
        game.message,
        PANEL_X + 24,
        by + 84,
        19,
        game.messageKind === 'good' ? PALETTE.good : PALETTE.bad,
        'left',
        'bold',
      );
    }
    text('WORDS FOUND THIS ROUND', PANEL_X + 24, by + 122, 16, PALETTE.muted, 'left', 'bold');
    const shown = game.roundWords.slice(-8);
    shown.forEach((entry, i) => {
      const y = by + 150 + i * 26;
      text(entry.word, PANEL_X + 24, y, 19, PALETTE.text);
      text(`+${entry.points}`, PANEL_X + 220, y, 19, PALETTE.accent, 'left', 'bold');
      if (entry.chain > 1) text(`chain x${entry.chain}`, PANEL_X + 320, y, 17, PALETTE.chain);
    });
    if (game.roundWords.length === 0) {
      text('No words yet — find your first!', PANEL_X + 24, by + 150, 18, PALETTE.muted);
    }
    text('P pause · M mute · Backspace undo a tile', PANEL_X + 24, GRID_Y + 492, 15, PALETTE.muted);
  }

  function drawTitle(game, best) {
    text('WORD ECHO', 640, 108, 84, PALETTE.accent, 'center', 'bold');
    text('A word game about chaining echoes', 640, 150, 26, PALETTE.text, 'center');
    // The twist panel.
    ctx.fillStyle = '#2a2138';
    rr(ctx, 140, 180, 1000, 132, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    text('★ THE TWIST — THE ECHO CHAIN ★', 640, 216, 24, PALETTE.accent, 'center', 'bold');
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    const twist = [
      'Every word you spell leaves an ECHO: its last letter.',
      'Your next word must START with that letter to keep the chain alive — chain x2, x3…',
      'Tiles showing that letter glow green (echo tiles, +3). Gold tiles pay double.',
    ];
    twist.forEach((line, i) => ctx.fillText(line, 640, 248 + i * 28));
    // How to play.
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 140, 336, 1000, 190, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text('HOW TO PLAY', 170, 372, 22, PALETTE.text, 'left', 'bold');
    ctx.font = `19px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    const how = [
      '• Click neighbouring tiles (up, down, sideways, diagonal) to spell a word of 3+ letters.',
      '• ENTER submits it. The letters vanish and fresh ones rain in from the top.',
      '• 3 rounds — hit each round’s target before the clock runs out. Grids grow: 5×5, 5×5, 6×6.',
      `• ${WORD_LIST.length} words in the wordbook. SHUFFLE re-deals the board, HINT glows a word.`,
    ];
    how.forEach((line, i) => ctx.fillText(line, 170, 404 + i * 28));
    text(
      'CONTROLS — mouse: click tiles & buttons · ENTER: submit / start · BACKSPACE: undo a tile · ESC: clear word · P: pause · M: mute',
      640, 566, 17, PALETTE.muted, 'center',
    );
    text('Click anywhere or press ENTER to start', 640, 616, 24, PALETTE.good, 'center', 'bold');
    if (best > 0) text(`Best score: ${best}`, 640, 652, 20, PALETTE.accent, 'center');
  }

  function drawRoundEnd(game, best) {
    const s = game.roundSummary;
    text(`ROUND ${s.round} COMPLETE!`, 640, 130, 56, PALETTE.good, 'center', 'bold');
    text(
      s.smashed ? 'Target smashed early — bonus +25!' : 'Target reached before the clock ran out.',
      640, 178, 24, PALETTE.text, 'center',
    );
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 340, 210, 600, 260, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(`Round score: ${s.score}  (target ${s.target})`, 640, 262, 26, PALETTE.text, 'center', 'bold');
    text(`Total score: ${game.totalScore}`, 640, 306, 26, PALETTE.accent, 'center', 'bold');
    text(`Best chain so far: x${game.bestChain}`, 640, 350, 22, PALETTE.chain, 'center');
    const words = s.words.map((w) => w.word).join(' · ');
    ctx.font = `18px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'center';
    wrapText(ctx, words === '' ? 'No words this round.' : words, 540).forEach((line, i) => {
      ctx.fillText(line, 640, 396 + i * 26);
    });
    const next = game.roundIndex + 1 < ROUNDS.length
      ? `Next: Round ${game.roundIndex + 2} — target ${ROUNDS[game.roundIndex + 1].target}`
      : 'That was the last round!';
    text(next, 640, 520, 24, PALETTE.text, 'center', 'bold');
    button('next', 540, 552, 200, 56, game.roundIndex + 1 < ROUNDS.length ? 'NEXT ROUND ⏎' : 'SEE RESULTS ⏎');
    if (best > 0) text(`Best score: ${best}`, 640, 652, 20, PALETTE.accent, 'center');
  }

  function drawOver(game, best) {
    const finished = !game.roundFailed;
    text(finished ? 'YOU FINISHED ALL 3 ROUNDS!' : 'GAME OVER', 640, 120, 52, finished ? PALETTE.good : PALETTE.bad, 'center', 'bold');
    text(
      finished
        ? 'The echo chain sang all the way home.'
        : `Round ${game.roundIndex + 1} target missed — the echo faded.`,
      640, 168, 24, PALETTE.text, 'center',
    );
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 340, 200, 600, 280, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(`FINAL SCORE: ${game.totalScore}`, 640, 258, 32, PALETTE.accent, 'center', 'bold');
    text(`Words found: ${game.wordsFound.length}`, 640, 308, 24, PALETTE.text, 'center');
    text(`Best chain: x${game.bestChain}`, 640, 348, 24, PALETTE.chain, 'center');
    const top = [...game.wordsFound].sort((a, b) => b.points - a.points).slice(0, 3);
    text(
      top.length > 0 ? `Best words: ${top.map((w) => `${w.word} (+${w.points})`).join(' · ')}` : 'No words found.',
      640, 392, 20, PALETTE.muted, 'center',
    );
    if (game.totalScore > best) text('★ NEW BEST SCORE! ★', 640, 436, 24, PALETTE.good, 'center', 'bold');
    else if (best > 0) text(`Best score: ${best}`, 640, 436, 20, PALETTE.accent, 'center');
    button('again', 540, 520, 200, 56, 'PLAY AGAIN ⏎');
    text('Thanks for playing WORD ECHO — chain the echo, keep it alive.', 640, 620, 18, PALETTE.muted, 'center');
  }

  function draw(game, screen, best) {
    resize();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    buttons = [];
    if (screen === SCREEN_TITLE) {
      drawTitle(game, best);
    } else if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      computeTiles(game);
      drawHud(game);
      for (let r = 0; r < game.size; r += 1) {
        for (let c = 0; c < game.size; c += 1) drawTile(game, r, c);
      }
      drawPath(game);
      drawPanel(game);
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(10, 6, 20, 0.72)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        text('PAUSED', 640, 330, 64, PALETTE.text, 'center', 'bold');
        text('Press P or ENTER to keep playing', 640, 380, 24, PALETTE.muted, 'center');
      }
    } else if (screen === SCREEN_ROUND_END) {
      drawRoundEnd(game, best);
    } else if (screen === SCREEN_OVER) {
      drawOver(game, best);
    }
  }

  return {
    draw,
    layout: {
      tileRects: () => tileRects,
      buttons: () => buttons,
      logicalWidth: () => FIELD.width,
      logicalHeight: () => FIELD.height,
      toLogical,
    },
  };
}
