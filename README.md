# Word Echo — chain the echo

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ryukaa853/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ryukaa853/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Word Echo** is a small, complete, original word game that runs in desktop Chrome from
static files — no install, no network.

## The twist: the echo chain

Every word you spell leaves an **echo**: its last letter. Your next word must **start**
with that letter to keep the chain alive — chain x2, x3, and beyond. Tiles showing the
echo letter glow green and pay +3 points each; gold tiles pay double. After every word
the board re-deals a word starting with the echo letter, so the chain is always
continuable by skill, never by luck.

## How to play

- Click neighbouring tiles (up, down, sideways, diagonal) to spell a word of 3+ letters
  from the 374-word wordbook. Or type the letters — the game picks the matching tile.
- **ENTER** submits the word. Its letters vanish and fresh ones rain in from the top.
- **3 rounds** — hit each round's target before the clock runs out. Grids grow
  (5×5, 5×5, 6×6), clocks tighten, targets rise.
- **SHUFFLE** re-deals the board, **HINT** glows a findable word. **BACKSPACE** undoes a
  tile, **ESC** clears the word, **P** pauses, **M** mutes the bleeps.

## Play it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open `game/index.html` in desktop Chrome. Screenshots are real renders of the game
(`?shot=start|play|end&seed=1` stages each scene deterministically); see `shots.json`.

## Structure

- `game/src/config.js` — tuning numbers, rounds, palette
- `game/src/words.js` — the 374-word wordbook
- `game/src/grid.js` — board building, word planting, paths, gravity refill
- `game/src/state.js` — screens, rounds, scoring, the echo chain
- `game/src/input.js` — mouse + keyboard
- `game/src/render.js` — canvas drawing for every screen
- `game/src/shots.js` — deterministic screenshot scenes (real play, fixed seed)
- `game/src/sound.js` — synthesized WebAudio bleeps (no audio files)
- `game/src/main.js` — boot + fixed-step loop
- `main.ts` — hands `game/` + `screenshots/` to `/output` with `dossier.json`

<sub>Entered on [make.fun](https://make.fun/?ref=8tc4hwe6&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
