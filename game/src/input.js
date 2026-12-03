// Input: mouse clicks on tiles and buttons, plus the keyboard. The renderer owns the
// rectangles; input asks it where things are and reports what the player did.
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './state.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_BACK = 'back';
export const ACTION_PAUSE = 'pause';

/**
 * Wire up a canvas. `layout` answers the current tile and button rectangles; `handlers`
 * carries one function per player action. Returns a function that removes the listeners.
 */
export function createInput(canvas, layout, handlers) {
  function tileAt(x, y) {
    const rect = layout.tileRects();
    for (let r = 0; r < rect.length; r += 1) {
      for (let c = 0; c < rect[r].length; c += 1) {
        const t = rect[r][c];
        if (x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h) return [r, c];
      }
    }
    return null;
  }

  function buttonAt(x, y) {
    for (const button of layout.buttons()) {
      if (x >= button.x && x < button.x + button.w && y >= button.y && y < button.y + button.h) {
        return button.id;
      }
    }
    return null;
  }

  function toLocal(event) {
    if (typeof layout.toLogical === 'function') {
      return layout.toLogical(event.clientX, event.clientY);
    }
    const rect = canvas.getBoundingClientRect();
    const scaleX = layout.logicalWidth() / rect.width;
    const scaleY = layout.logicalHeight() / rect.height;
    return [(event.clientX - rect.left) * scaleX, (event.clientY - rect.top) * scaleY];
  }

  function onPointerDown(event) {
    const [x, y] = toLocal(event);
    const button = buttonAt(x, y);
    if (button !== null) {
      handlers.button(button);
      return;
    }
    const tile = tileAt(x, y);
    if (tile !== null) handlers.tile(tile[0], tile[1]);
  }

  function onKeyDown(event) {
    const key = event.key;
    if (key === 'Enter') {
      handlers.key(ACTION_CONFIRM);
      event.preventDefault();
    } else if (key === 'Escape') {
      handlers.key(ACTION_BACK);
      event.preventDefault();
    } else if (key === 'p' || key === 'P') {
      handlers.key(ACTION_PAUSE);
    } else if (key === 'Backspace') {
      handlers.key('undo');
      event.preventDefault();
    } else if (/^[a-zA-Z]$/.test(key)) {
      handlers.letter(key.toUpperCase());
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);
  return () => {
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('keydown', onKeyDown);
  };
}

/** What the Enter key does on each screen. */
export function confirmAction(screen) {
  if (screen === SCREEN_TITLE) return 'start';
  if (screen === SCREEN_PLAY) return 'submit';
  if (screen === SCREEN_ROUND_END) return 'next';
  if (screen === SCREEN_OVER) return 'again';
  if (screen === SCREEN_PAUSED) return 'resume';
  return null;
}

/** What the Escape key does on each screen. */
export function backAction(screen) {
  if (screen === SCREEN_PLAY) return 'clear';
  if (screen === SCREEN_PAUSED) return 'resume';
  return null;
}
