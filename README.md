# best-gardening-game-20261201-2200

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/putriwindiasty22/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/putriwindiasty22/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunpatch Garden** — a complete, original gardening game that plays offline in a desktop browser. Tend four beds of crops across a 40-day year of four seasons, water the soil, and harvest at the right moment to earn 300 coins before winter ends.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and play. Or open `game/index.html` from any static server — the game makes no network requests.

## How to play

- **Plant** — pick a seed from the seed inventory (click to buy more), then click an empty bed plot. Every crop has its own season: Sunpetal loves spring and summer, Star Melon wants a whole summer, Dewberry shrugs off frost.
- **Water** — take the watering can (key `2`) and click a plot. Soil moisture carries between days, so watering today still helps tomorrow. A thirsty plant droops and stops growing.
- **Harvest** — ripe crops glow gold. Take the harvest basket (key `3`) and click them to sell for coins. Your harvest basket and earnings are tracked on screen.
- **End the day** — press `Space` or the End Day button. Watered crops grow; dry soil dries out further. Each season lasts 10 days, and the calendar on the right shows where you are in the year.
- **Tools** — keys `1`–`4` switch between seeds, watering can, harvest basket and shovel. `Q`/`E` cycle the selected seed, `M` toggles sound, `R` starts a new year.

## The game

- 6 original crops (Sunpetal, Cloud Carrot, Moonbean, Ember Tomato, Dewberry, Star Melon) with different growth times, prices and favourite seasons — so there is a real choice between planting fast and cheap now or slow and valuable later.
- 24 plots across 4 beds, soil moisture that persists between days, and growth at four visible stages: seed, sprout, growing, ripe.
- A season calendar, a seed shop and inventory, a harvest basket, a watering can held in hand, and a year-end summary when the 40 days are done.
- Original art drawn in code and original sounds synthesized with WebAudio — no copied assets, no network requests.

## Screenshots

Real renders of the game running in a desktop browser (`screenshots/`, first by name is the cover):

- `1-play.jpg` — mid-summer: beds at every growth stage, watering can in hand
- `2-start.jpg` — day 1 of spring: fresh tilled beds and a pocketful of seeds
- `3-harvest.jpg` — late autumn: ripe crops glowing gold, baskets full
- `4-end.jpg` — the last day of winter: the year's summary

## Layout

- `game/` — the playable game: `index.html`, `styles.css`, and `js/` split by job (`crops.js`, `seasons.js`, `state.js`, `render.js`, `input.js`, `audio.js`, `shots.js`, `main.js`).
- `screenshots/` — real renders of the game running in a browser.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=j9d1a2d9&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
