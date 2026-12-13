# The Ember Ascent

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/guluguluyuyu-hue/roguelike-deckbuilder-game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/guluguluyuyu-hue/roguelike-deckbuilder-game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**The Ember Ascent** is a complete roguelike deckbuilder in the browser. You are
the Lantern Keeper, climbing a thirteen-floor spire of ash with nothing but a
lantern, a sword, and a deck of cards that grows — or stays lean — by your
choices. At the crown waits **The Ashen Warden**, and it does not intend to
share the dawn.

**The climb:** each run generates a fresh branching map of rooms — ⚔️ battles,
💀 elites that drop relics, 🔥 rest sites where you heal or forge a card
upgrade, 🛒 the Ash Merchant's shop (cards, relics, potions, card removal),
❓ mystery events with real trade-offs, and 🎁 treasure caches. Every path
ends at the boss; how battered and how rich you arrive is up to you.

**The battles:** turn-based card combat with a 5-card hand, 3 Energy per turn,
draw and discard piles, and enemies who telegraph their **intent** — attack,
defend, buff, curse, or charge something terrible. Thirty-plus cards (attacks,
skills and powers) interact through Burn, Vulnerable, Weak, Strength, Dexterity
and Thorns; twelve relics bend the rules permanently; potions bail you out at
the worst moment. After each victory you draft **1 of 3 cards** (or skip —
a lean deck is a strong deck), and death ends the run for good.

**Controls:** mouse — click a card to play it, click an enemy to target it,
click potions in the top bar to quaff them. Keyboard — `1`–`9` play a card,
`Space`/`E` end turn, `Esc` cancel, `D` view deck, `M` mute. Sound is
synthesised live with WebAudio (ember drone included); all art is painted
procedurally on canvas, so the game is a handful of static files with no
network requests and no build step.

**Run it:** `node serve.ts`, then open http://localhost:8080 — or open
`game/index.html` through any static file server. `node main.ts` with
`MAKEFUN_OUTPUT_DIR` set packages the entry exactly as the grader does.

Referral code: b55cwpv7
