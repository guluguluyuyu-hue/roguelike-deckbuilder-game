// Card pool, relics, potions, enemies and events for The Ember Ascent.
// A card's fx object is the whole rules text: describeCard() in engine.js turns it into words,
// so the printed text can never disagree with what the card actually does.

export const CARDS = {
  // ---- starter deck ----
  slash:      { name: 'Ember Slash', cost: 1, type: 'attack', rarity: 'starter', glyph: '🗡️', hue: 16,  fx: { dmg: 6 }, up: { dmg: 9 }, flavor: 'The lantern bites back.' },
  guard:      { name: 'Lantern Guard', cost: 1, type: 'skill', rarity: 'starter', glyph: '🛡️', hue: 212, fx: { block: 5 }, up: { block: 8 }, flavor: 'Hold the light steady.' },
  flare:      { name: 'Lantern Flare', cost: 1, type: 'attack', rarity: 'starter', glyph: '🏮', hue: 38,  fx: { dmg: 3, all: true, burn: 2 }, up: { dmg: 5, burn: 3 }, flavor: 'Every shadow flinches.' },

  // ---- common ----
  cleave:     { name: 'Heavy Cleave', cost: 2, type: 'attack', rarity: 'common', glyph: '🪓', hue: 8,   fx: { dmg: 14 }, up: { dmg: 18 }, flavor: 'One honest swing.' },
  twin:       { name: 'Twin Fangs', cost: 1, type: 'attack', rarity: 'common', glyph: '🦷', hue: 340, fx: { dmg: 4, hits: 2 }, up: { dmg: 5 }, flavor: 'Twice shy, twice bitten.' },
  lance:      { name: 'Piercing Lance', cost: 1, type: 'attack', rarity: 'common', glyph: '🔱', hue: 200, fx: { dmg: 8, vuln: 1 }, up: { dmg: 10, vuln: 2 }, flavor: 'Find the seam in the dark.' },
  brand:      { name: 'Ashen Brand', cost: 1, type: 'attack', rarity: 'common', glyph: '🔥', hue: 24,  fx: { dmg: 5, burn: 3 }, up: { dmg: 7, burn: 4 }, flavor: 'It keeps burning after you leave.' },
  shrapnel:   { name: 'Shrapnel Toss', cost: 0, type: 'attack', rarity: 'common', glyph: '💥', hue: 46,  fx: { dmg: 4 }, up: { dmg: 6 }, flavor: 'Pocketful of broken glass.' },
  momentum:   { name: 'Momentum', cost: 1, type: 'attack', rarity: 'common', glyph: '🌀', hue: 168, fx: { dmg: 6, draw: 1 }, up: { dmg: 8 }, flavor: 'Never stop climbing.' },
  venom:      { name: 'Venom Edge', cost: 1, type: 'attack', rarity: 'common', glyph: '🧪', hue: 110, fx: { dmg: 4, weak: 2 }, up: { dmg: 6, weak: 3 }, flavor: 'A slower kind of wound.' },
  ironwall:   { name: 'Iron Wall', cost: 2, type: 'skill', rarity: 'common', glyph: '🧱', hue: 220, fx: { block: 14 }, up: { block: 18 }, flavor: 'The spire holds its breath.' },
  sidestep:   { name: 'Sidestep', cost: 1, type: 'skill', rarity: 'common', glyph: '👣', hue: 186, fx: { block: 6, draw: 1 }, up: { block: 9 }, flavor: 'Be where the blow is not.' },
  trance:     { name: 'Battle Trance', cost: 0, type: 'skill', rarity: 'common', glyph: '🧘', hue: 262, fx: { draw: 2 }, up: { draw: 3 }, flavor: 'The climb goes quiet.' },
  expose:     { name: 'Expose', cost: 0, type: 'skill', rarity: 'common', glyph: '🎯', hue: 322, fx: { vuln: 2 }, up: { vuln: 3 }, flavor: 'There. That crack.' },
  mist:       { name: 'Weakening Mist', cost: 1, type: 'skill', rarity: 'common', glyph: '🌫️', hue: 196, fx: { weak: 2, all: true }, up: { weak: 3 }, flavor: 'Arms grow heavy as wet wool.' },
  ward:       { name: 'Ember Ward', cost: 1, type: 'skill', rarity: 'common', glyph: '✨', hue: 42,  fx: { block: 7, burn: 1, all: true }, up: { block: 10, burn: 2 }, flavor: 'Come closer. I dare you.' },
  secondwind: { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'common', glyph: '🍃', hue: 130, fx: { heal: 6, exhaust: true }, up: { heal: 10 }, flavor: 'Breathe. Then climb.' },

  // ---- uncommon ----
  whirlwind:  { name: 'Whirlwind', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '🌪️', hue: 190, fx: { dmg: 8, all: true }, up: { dmg: 11 }, flavor: 'A storm with a handle.' },
  execution:  { name: 'Execution', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '⚔️', hue: 356, fx: { dmg: 18 }, up: { dmg: 24 }, flavor: 'The sentence is carried out.' },
  bloodprice: { name: 'Blood Price', cost: 0, type: 'attack', rarity: 'uncommon', glyph: '🩸', hue: 348, fx: { dmg: 10, self: 2 }, up: { dmg: 14 }, flavor: 'Everything here costs something.' },
  needlerain: { name: 'Needle Rain', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '🌧️', hue: 228, fx: { dmg: 3, hits: 3 }, up: { dmg: 4 }, flavor: 'It falls upward here.' },
  shieldbash: { name: 'Shield Bash', cost: 1, type: 'attack', rarity: 'uncommon', glyph: '🔨', hue: 32,  fx: { dmgBlock: true }, up: { dmgBlock: true, block: 4 }, flavor: 'Defense, delivered offensively.' },
  adrenaline: { name: 'Adrenaline', cost: 0, type: 'skill', rarity: 'uncommon', glyph: '⚡', hue: 52,  fx: { energy: 2, exhaust: true }, up: { energy: 2, draw: 1 }, flavor: 'Your heart does the climbing.' },
  meditate:   { name: 'Deep Focus', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '🔮', hue: 276, fx: { draw: 2, energy: 1 }, up: { draw: 3 }, flavor: 'See three steps ahead.' },
  fortify:    { name: 'Fortify', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '🏰', hue: 210, fx: { block: 8, dex: 1 }, up: { block: 11, dex: 2 }, flavor: 'Stone remembers how to stand.' },
  innerflame: { name: 'Inner Flame', cost: 1, type: 'power', rarity: 'uncommon', glyph: '🕯️', hue: 28,  fx: { str: 2 }, up: { str: 3 }, flavor: 'Feed it and it feeds you.' },
  stoneskin:  { name: 'Stone Skin', cost: 1, type: 'power', rarity: 'uncommon', glyph: '🪨', hue: 96,  fx: { dex: 2 }, up: { dex: 3 }, flavor: 'Grow a second, harder self.' },
  thorns:     { name: 'Thorn Mantle', cost: 1, type: 'power', rarity: 'uncommon', glyph: '🌵', hue: 140, fx: { thorns: 3 }, up: { thorns: 5 }, flavor: 'Touch me and bleed.' },

  // ---- rare ----
  cinderstorm:{ name: 'Cinder Storm', cost: 3, type: 'attack', rarity: 'rare', glyph: '☄️', hue: 18,  fx: { dmg: 10, all: true, burn: 2 }, up: { dmg: 13, burn: 3 }, flavor: 'The sky catches fire politely.' },
  meteor:     { name: 'Falling Star', cost: 3, type: 'attack', rarity: 'rare', glyph: '🌠', hue: 258, fx: { dmg: 26, all: true, exhaust: true }, up: { dmg: 34 }, flavor: 'It was falling anyway.' },
  aura:       { name: 'Burning Aura', cost: 2, type: 'power', rarity: 'rare', glyph: '☀️', hue: 36,  fx: { aura: 2 }, up: { aura: 3 }, flavor: 'Stand near me and smoulder.' },
  phoenix:    { name: 'Phoenix Heart', cost: 2, type: 'power', rarity: 'rare', glyph: '🦅', hue: 12,  fx: { str: 2, heal: 8 }, up: { str: 3, heal: 12 }, flavor: 'Ash is just a beginning.' },
  timedilate: { name: 'Time Dilation', cost: 2, type: 'skill', rarity: 'rare', glyph: '⏳', hue: 288, fx: { draw: 3, energy: 2, exhaust: true }, up: { draw: 4 }, flavor: 'Borrow a minute from tomorrow.' },
  colossus:   { name: 'Colossus Form', cost: 3, type: 'power', rarity: 'rare', glyph: '🗿', hue: 80,  fx: { str: 3, dex: 2, block: 10 }, up: { str: 4, dex: 3, block: 14 }, flavor: 'Become the mountain.' },
};

export const CARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
export const RARITY_WEIGHT = { common: 62, uncommon: 30, rare: 8 };
export const CARD_PRICE = { common: 48, uncommon: 78, rare: 145 };

export const RELICS = {
  lantern:  { name: 'Everlit Lantern', glyph: '🏮', text: 'Start each battle with 6 Block.' },
  heart:    { name: 'Ember Heart', glyph: '❤️‍🔥', text: 'Raise max HP by 12 and heal 12.' },
  boots:    { name: 'Ashwalker Boots', glyph: '🥾', text: 'Draw 1 extra card on the first turn of each battle.' },
  coin:     { name: 'Gilded Compass', glyph: '🧭', text: 'Earn 40% more gold from battles.' },
  whetstone:{ name: 'Whetstone Charm', glyph: '🪨', text: 'Start each battle with 1 Strength.' },
  kettle:   { name: 'Resting Kettle', glyph: '🫖', text: 'Resting heals 50% of max HP instead of 30%.' },
  thornring:{ name: 'Thorn Ring', glyph: '💍', text: 'Attackers take 2 damage when they hit you.' },
  battery:  { name: 'Spark Battery', glyph: '🔋', text: 'Gain 1 extra Energy on the first turn of each battle.' },
  purse:    { name: 'Merchant’s Purse', glyph: '👛', text: 'Shop prices are 25% lower.' },
  phoenixegg:{ name: 'Phoenix Egg', glyph: '🥚', text: 'The first time you would die, revive at 30% HP instead.' },
  hourglass:{ name: 'Cracked Hourglass', glyph: '⌛', text: 'Every 3rd turn, draw 2 extra cards.' },
  magnet:   { name: 'Ember Magnet', glyph: '🧲', text: 'Card rewards offer 4 choices instead of 3.' },
};

export const POTIONS = {
  heal:   { name: 'Mending Draught', glyph: '🧴', text: 'Heal 22 HP.', price: 52 },
  might:  { name: 'Might Tonic', glyph: '🍶', text: 'Gain 2 Strength this battle.', price: 58 },
  stone:  { name: 'Stonebrew', glyph: '🫙', text: 'Gain 16 Block.', price: 46 },
  blast:  { name: 'Blast Phial', glyph: '💣', text: 'Deal 14 damage to ALL enemies.', price: 64 },
  energy: { name: 'Spark Elixir', glyph: '⚗️', text: 'Gain 2 Energy this turn.', price: 56 },
};

// Enemy moves: atk n | atk n x hits | def n | buff (strength) | weak/vuln/burn on the player | charge (big hit next)
export const ENEMIES = {
  imp:      { name: 'Cinder Imp', kind: 'imp', hp: [26, 32], moves: [['atk', 6], ['atk', 8], ['burn', 2], ['atk', 5, 2]] },
  slime:    { name: 'Ash Slime', kind: 'slime', hp: [32, 40], moves: [['atk', 7], ['def', 8], ['atk', 10]] },
  acolyte:  { name: 'Hooded Acolyte', kind: 'cultist', hp: [28, 34], moves: [['buff', 2], ['atk', 7], ['weak', 2], ['atk', 9]] },
  archer:   { name: 'Bone Archer', kind: 'skeleton', hp: [30, 36], moves: [['atk', 8], ['atk', 4, 2], ['vuln', 1], ['atk', 11]] },
  bat:      { name: 'Gloom Bat', kind: 'bat', hp: [22, 27], moves: [['atk', 5, 2], ['atk', 7], ['weak', 1]] },
  golem:    { name: 'Rust Golem', kind: 'golem', hp: [46, 56], moves: [['atk', 11], ['def', 12], ['charge', 18], ['atk', 13]] },
  spider:   { name: 'Thorn Spider', kind: 'spider', hp: [34, 42], moves: [['atk', 7], ['weak', 2], ['atk', 5, 2], ['atk', 10]] },
  witch:    { name: 'Ember Witch', kind: 'witch', hp: [38, 46], moves: [['burn', 3], ['atk', 9], ['def', 9], ['atk', 6, 2]] },
  knight:   { name: 'Grave Knight', kind: 'knight', hp: [52, 62], moves: [['atk', 12], ['def', 10], ['buff', 1], ['atk', 8, 2]] },
  wraith:   { name: 'Mirror Wraith', kind: 'wraith', hp: [36, 44], moves: [['vuln', 2], ['atk', 10], ['atk', 6, 2], ['def', 8]] },
  // elites
  champion: { name: 'Pyre Champion', kind: 'knight', elite: true, hp: [88, 96], moves: [['atk', 14], ['buff', 2], ['atk', 8, 2], ['def', 14], ['charge', 22]] },
  brood:    { name: 'Broodmother', kind: 'spider', elite: true, hp: [80, 88], moves: [['weak', 2], ['atk', 7, 2], ['atk', 15], ['burn', 2], ['atk', 9, 2]] },
  sentinel: { name: 'Obsidian Sentinel', kind: 'golem', elite: true, hp: [98, 108], moves: [['def', 16], ['atk', 15], ['charge', 24], ['buff', 2], ['atk', 17]] },
  // boss
  warden:   { name: 'The Ashen Warden', kind: 'warden', boss: true, hp: [158, 158], moves: [['atk', 15], ['burn', 3], ['def', 16], ['atk', 9, 2], ['vuln', 2], ['charge', 27], ['buff', 2], ['atk', 18]] },
};

export const ENCOUNTERS = {
  easy: [['imp'], ['slime'], ['acolyte'], ['bat', 'bat'], ['imp', 'bat']],
  mid: [['archer'], ['spider'], ['witch'], ['imp', 'acolyte'], ['slime', 'bat'], ['golem'], ['wraith']],
  hard: [['knight'], ['golem', 'imp'], ['witch', 'spider'], ['wraith', 'archer'], ['knight', 'bat'], ['golem', 'acolyte']],
  elite: [['champion'], ['brood'], ['sentinel']],
};

export const EVENTS = [
  {
    title: 'The Weeping Statue', glyph: '🗿',
    text: 'A stone keeper weeps molten gold into a cracked basin. Its plaque reads: “Take, and be taken from.”',
    choices: [
      { label: 'Drink from the basin', detail: 'Lose 8 HP. Gain a random relic.', fx: 'statueDrink' },
      { label: 'Fill your purse', detail: 'Gain 85 gold.', fx: 'statueGold' },
      { label: 'Leave it weeping', detail: 'Nothing happens.', fx: 'nothing' },
    ],
  },
  {
    title: 'The Card Sharp’s Ghost', glyph: '👻',
    text: 'A translucent gambler shuffles a deck that shuffles itself. “One card of yours, friend — I’ll make it sing. Or eat it. Fifty-fifty.”',
    choices: [
      { label: 'Let him touch a card', detail: 'A random card is upgraded — or removed.', fx: 'ghostGamble' },
      { label: 'Buy his silence', detail: 'Pay 40 gold. Remove a card from your deck.', fx: 'ghostRemove' },
      { label: 'Walk away', detail: 'Nothing happens.', fx: 'nothing' },
    ],
  },
  {
    title: 'A Shrine of Coals', glyph: '🔥',
    text: 'Warm coals glow in a brazier shaped like cupped hands. The warmth feels like it remembers you.',
    choices: [
      { label: 'Rest by the coals', detail: 'Heal 18 HP.', fx: 'shrineHeal' },
      { label: 'Offer a card to the fire', detail: 'Remove a card from your deck.', fx: 'shrineRemove' },
      { label: 'Stoke the flames', detail: 'Gain a random rare card.', fx: 'shrineRare' },
    ],
  },
  {
    title: 'The Lost Merchant', glyph: '🧳',
    text: '“You’re the first climber in a century who isn’t on fire!” He opens a case of dubious wonders.',
    choices: [
      { label: 'Buy a mystery phial', detail: 'Pay 35 gold. Gain a random potion.', fx: 'merchantPotion' },
      { label: 'Trade stories', detail: 'Heal 10 HP and gain 30 gold.', fx: 'merchantStory' },
      { label: 'Keep climbing', detail: 'Nothing happens.', fx: 'nothing' },
    ],
  },
];
