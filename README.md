# NIGHTBREW: every card is an ingredient — brew 3 of a flavour and the pot boils over - 36 cards, 12 spirits, 3 flooded floors, 12 charms

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Donnyp21/nightbrew-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Donnyp21/nightbrew-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder in a flooded kopitiam. You are the night barista;
the spirits of stale buns, sour cups and steam wraiths woke thirsty at
midnight. Climb 3 flooded floors of branching rooms (fight / elite / rest /
shop / event), draft ingredient cards after every fight, collect charms,
and face THE KOPI KING — the first barista, who never paid his tab.

## The twist: brewing

Every card has a flavour. Play **3 cards of one flavour in a turn** and it
**brews**: ☕ Bitter deals 6 to ALL spirits, 🍯 Sweet heals 5,
🌫 Smoke gains 10 Block, 🌶 Spice gains +1 Energy and draws 1.
Deckbuilding is flavour-building: a lean Bitter deck boils over every turn,
a mixed deck answers everything but brews rarely.

## Content

- **36 ingredient cards** (4 flavours, upgrades, Vulnerable/Weak/Sour/Strength)
- **12 spirits** with telegraphed intents (exact attack numbers, multi-hit,
  block, buff, debuff) + a 5-move boss
- **3 floors**, each a branching map of 16 rooms ending in a guardian/boss
- **12 charms** (relics), rest (heal or upgrade), shop (buy/remove/charm),
  3 story events, seeded runs (`?seed=42`), death ends the run

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts`).
Mouse, or keys: `1`–`9` play a card, `←`/`→` choose target, `E` end turn,
`D` view deck, `M` mute, `R` new run. No network, no assets — procedural
WebAudio and canvas steam.

## Verify

`node playtest.mjs` — a greedy bot plays 60 full seeded runs headlessly
(combat rules are DOM-free in `game/src/combat.js`).
`MAKEFUN_OUTPUT_DIR=out node main.ts` — writes the make.fun dossier.

Source layout, one job per file: `cards.js`, `enemies.js`, `relics.js`,
`combat.js` (pure rules), `map-gen.js`, `render.js`, `audio.js`,
`particles.js`, `input.js`, `rng.js`, `main.js` (screens/flow).
MIT licensed.
