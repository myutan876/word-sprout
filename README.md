# Word Sprout

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/myutan876/word-sprout/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/myutan876/word-sprout/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A small, complete, original word game for the [make.fun "Build a Word Game People Want to Play" bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The twist: grow a word, don't guess one

Letters rain from the sky. Slide the pot and catch them — but a caught letter only
joins your sprout when the word it spells is still the start of a real word. Catch a
letter that kills the word and it is a **weed**: you lose a life, and the sprout stays
as it was. When your sprout spells a real word, press **Space** to harvest it for
points. Longer words pay much more (length × length × 10), but the longer the word
grows, the fewer letters can keep it alive. Harvest early and safe, or gamble on one
more letter.

## How to play

- **Move the pot:** ← → or A / D, or the mouse.
- **Harvest a finished word:** Space, Enter, or click.
- **Pause:** P or Esc.
- You have **3 lives**. A weed costs one. Letters that fall to the ground cost nothing.
- The game shows, after every catch, how many words can still grow from your sprout,
  so every move gets readable feedback right away.

## Run it

No build step, no network. Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots: `?shot=start|play|end&seed=N` stages the title, a round in progress, or
the end of a round, played forward by an autopilot from a fixed seed.

## Layout

- `game/index.html` — the page; `game/src/` holds one file per job: `config.js`
  (tuning and colours), `words.js` (the word list and dictionary), `random.js`
  (seeded RNG), `input.js` (keyboard and mouse), `world.js` (letters, the sprout,
  harvests and lives), `render.js` (everything painted), `shots.js` (screenshot
  scenes), `main.js` (boot and the game loop).
- `main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`.
- `screenshots/` holds the three screenshots the judge sees.

## License

MIT — see [LICENSE](LICENSE).
