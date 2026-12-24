# sanfang-qixiang-three-missing-one

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/lhbbs314-ux/sanfang-qixiang-sanqueyi/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/lhbbs314-ux/sanfang-qixiang-sanqueyi/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**三坊七巷 · 三缺一 (Sanfang Qixiang: Three Missing One)** — an original open-world
exploration game set in a Fuzhou-style old lane district. Roam stone lanes between
white-walled courtyard houses with tiled roofs, pass the lane archway, the ancient
banyan, the lotus pond, the Mazu temple, Fishball Old Street, the stone bridge and
the watch tower. Collect 12 golden "jin" mahjong tiles scattered through the lanes,
recruit three players （林阿姨 under the banyan, 陈伯 by the pond, 小梅 at the fishball
stalls) — three seated, one missing — then return to Haipi Mahjong House to start
the game.

## Play

- **WASD / arrow keys** — move
- **Shift** — sprint (stamina)
- **E** — talk / recruit / start the game
- **Mouse click** — walk to a point; click a nearby player to talk
- Minimap shows landmarks, golden tiles and recruitable players; the quest card
  always tells you where to go next. Synthesized pentatonic music and sound effects,
  no audio files. Fully offline: every asset is drawn in code.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Or open `game/index.html` in a desktop browser — no build step, no network requests.

## Structure

- `game/index.html` + `game/src/` — the game (`world.js` map data, `render.js`
  canvas art + HUD, `main.js` game logic, `audio.js` WebAudio synth)
- `main.ts` + `vendor/makefun-game.ts` — make.fun entry hand-in (dossier builder)
- `screenshots/` — 4 staged frames of the real game (`?shot=title|play|quest|win`,
  also reproducible with `node tools/shots.mjs` + node-canvas)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
