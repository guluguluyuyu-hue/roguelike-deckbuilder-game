// Rules engine: run state, map generation, card resolution, enemy intents, rewards.
// Pure state transitions — ui.js renders and animates the events these functions return.
import { CARDS, CARD_POOL, RARITY_WEIGHT, RELICS, POTIONS, ENEMIES, ENCOUNTERS, EVENTS } from './data.js';

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  const rng = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  rng.pick = (arr) => arr[Math.floor(rng() * arr.length)];
  rng.shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  rng.chance = (p) => rng() < p;
  return rng;
}

let uidCounter = 1;
export const cardInst = (id, up = false) => ({ id, up, uid: uidCounter++ });
export const cardDef = (inst) => CARDS[inst.id];
export function cardFx(inst) {
  const def = CARDS[inst.id];
  return inst.up ? { ...def.fx, ...def.up } : { ...def.fx };
}
export function cardName(inst) { return CARDS[inst.id].name + (inst.up ? '+' : ''); }

/** Rules text generated from the fx object, so text and behaviour always agree. */
export function describeCard(inst) {
  const fx = cardFx(inst), parts = [];
  if (fx.dmg) parts.push(`Deal <b>${fx.dmg}</b> damage${fx.hits ? ` <b>${fx.hits}</b> times` : ''}${fx.all ? ' to <b>ALL</b> enemies' : ''}.`);
  if (fx.dmgBlock) parts.push('Deal damage equal to your <b>Block</b>.');
  if (fx.block) parts.push(`Gain <b>${fx.block}</b> Block.`);
  if (fx.burn) parts.push(`Apply <b>${fx.burn}</b> Burn${fx.all && !fx.dmg ? ' to ALL enemies' : ''}.`);
  if (fx.vuln) parts.push(`Apply <b>${fx.vuln}</b> Vulnerable${fx.all ? ' to ALL enemies' : ''}.`);
  if (fx.weak) parts.push(`Apply <b>${fx.weak}</b> Weak${fx.all ? ' to ALL enemies' : ''}.`);
  if (fx.str) parts.push(`Gain <b>${fx.str}</b> Strength.`);
  if (fx.dex) parts.push(`Gain <b>${fx.dex}</b> Dexterity.`);
  if (fx.thorns) parts.push(`Gain <b>${fx.thorns}</b> Thorns.`);
  if (fx.aura) parts.push(`At the start of your turn, apply <b>${fx.aura}</b> Burn to ALL enemies.`);
  if (fx.draw) parts.push(`Draw <b>${fx.draw}</b> card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.energy) parts.push(`Gain <b>${fx.energy}</b> Energy.`);
  if (fx.heal) parts.push(`Heal <b>${fx.heal}</b> HP.`);
  if (fx.self) parts.push(`Lose <b>${fx.self}</b> HP.`);
  if (fx.exhaust) parts.push('<i>Exhaust.</i>');
  return parts.join(' ');
}

/* ---------------- run & map ---------------- */
export const FLOORS = 12; // rows 0..11, then the boss on row 12
const NODE_ICON = { battle: '⚔️', elite: '💀', rest: '🔥', shop: '🛒', event: '❓', treasure: '🎁', boss: '🐉' };
export const nodeIcon = (type) => NODE_ICON[type];
export const nodeLabel = (type) => ({ battle: 'Battle', elite: 'Elite', rest: 'Rest', shop: 'Shop', event: 'Mystery', treasure: 'Treasure', boss: 'THE WARDEN' })[type];

export function newRun(seed) {
  const rng = makeRng(seed);
  const deck = [
    ...Array.from({ length: 5 }, () => cardInst('slash')),
    ...Array.from({ length: 4 }, () => cardInst('guard')),
    cardInst('flare'),
  ];
  return {
    seed, rng, hp: 72, maxHp: 72, gold: 99, deck, relics: [], potions: [null, null],
    map: genMap(rng), pos: null, visited: [], floor: 0, phoenixUsed: false,
    stats: { kills: 0, goldEarned: 0, cardsPlayed: 0, turns: 0, elites: 0 },
    startedAt: Date.now(),
  };
}

function genMap(rng) {
  const rows = [];
  for (let row = 0; row < FLOORS; row++) {
    const count = row === 0 ? 3 : rng.int(2, 4);
    const nodes = [];
    for (let col = 0; col < count; col++) {
      let type;
      if (row === 0) type = 'battle';
      else if (row === FLOORS - 1) type = 'rest';
      else if (row === 5) type = rng.chance(0.6) ? 'treasure' : 'battle';
      else {
        const roll = rng();
        type = roll < 0.46 ? 'battle' : roll < 0.58 ? 'elite' : roll < 0.70 ? 'event'
          : roll < 0.82 ? 'rest' : roll < 0.93 ? 'shop' : 'treasure';
        if (row < 3 && type === 'elite') type = 'battle';
      }
      nodes.push({
        id: `${row}-${col}`, row, col, type, children: [],
        x: 0.5 + (col - (count - 1) / 2) * 0.23 + (rng() - 0.5) * 0.045,
      });
    }
    rows.push(nodes);
  }
  rows.push([{ id: 'boss', row: FLOORS, col: 0, type: 'boss', children: [], x: 0.5 }]);
  // wire each node to 1-2 nearest nodes on the next row; guarantee every node is reachable
  for (let row = 0; row < rows.length - 1; row++) {
    const next = rows[row + 1];
    for (const node of rows[row]) {
      const sorted = [...next].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.children.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.children.push(sorted[1].id);
    }
    for (const target of next) {
      if (!rows[row].some((n) => n.children.includes(target.id))) {
        const nearest = [...rows[row]].sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.children.push(target.id);
      }
    }
  }
  return rows;
}
export const findNode = (run, id) => run.map.flat().find((n) => n.id === id);
export function reachableNodes(run) {
  if (!run.pos) return run.map[0].map((n) => n.id);
  return findNode(run, run.pos).children;
}

/* ---------------- rewards & shops ---------------- */
export function rollCardId(rng, rareBoost = 0) {
  const weights = { ...RARITY_WEIGHT, rare: RARITY_WEIGHT.rare + rareBoost };
  let roll = rng() * (weights.common + weights.uncommon + weights.rare);
  let rarity = 'common';
  for (const r of ['common', 'uncommon', 'rare']) { roll -= weights[r]; if (roll <= 0) { rarity = r; break; } }
  const pool = CARD_POOL.filter((id) => CARDS[id].rarity === rarity);
  return rng.pick(pool);
}
export function rollCardChoices(run, rareBoost = 0) {
  const n = run.relics.includes('magnet') ? 4 : 3;
  const ids = new Set();
  while (ids.size < n) ids.add(rollCardId(run.rng, rareBoost));
  return [...ids].map((id) => cardInst(id));
}
export function randomRelic(run) {
  const pool = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return pool.length ? run.rng.pick(pool) : null;
}
export function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'heart') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
}
export const randomPotion = (rng) => rng.pick(Object.keys(POTIONS));
export function gainPotion(run, id) {
  const slot = run.potions.indexOf(null);
  if (slot === -1) return false;
  run.potions[slot] = id; return true;
}
export function battleGold(run, nodeType) {
  const base = nodeType === 'elite' ? run.rng.int(38, 55) : nodeType === 'boss' ? 0 : run.rng.int(14, 26);
  return Math.round(base * (run.relics.includes('coin') ? 1.4 : 1));
}
export function shopStock(run) {
  const discount = run.relics.includes('purse') ? 0.75 : 1;
  const ids = new Set();
  while (ids.size < 4) ids.add(rollCardId(run.rng, 4));
  return {
    cards: [...ids].map((id) => ({
      inst: cardInst(id),
      price: Math.round((({ common: 48, uncommon: 78, rare: 145 })[CARDS[id].rarity] + run.rng.int(-6, 8)) * discount),
      sold: false,
    })),
    relic: (() => { const id = randomRelic(run); return id ? { id, price: Math.round(150 * discount), sold: false } : null; })(),
    potion: { id: randomPotion(run.rng), price: 0, sold: false },
    removePrice: Math.round(75 * discount), removed: false,
  };
}
export const pickEvent = (run) => run.rng.pick(EVENTS);

/* ---------------- battle ---------------- */
function makeEnemy(run, key) {
  const def = ENEMIES[key];
  const scale = 1 + Math.max(0, run.floor - 3) * 0.045;
  const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * (def.boss || def.elite ? 1 : scale));
  const enemy = {
    key, name: def.name, kind: def.kind, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, str: 0, dex: 0, vuln: 0, weak: 0, burn: 0, thorns: 0,
    moveIdx: run.rng.int(0, def.moves.length - 1), intent: null, charged: 0, enraged: false,
  };
  enemy.intent = nextIntent(run, enemy);
  return enemy;
}
function nextIntent(run, enemy) {
  if (enemy.charged) { const amt = enemy.charged; enemy.charged = 0; return { type: 'atk', amount: amt, hits: 1, heavy: true }; }
  const moves = ENEMIES[enemy.key].moves;
  enemy.moveIdx = (enemy.moveIdx + 1) % moves.length;
  if (run.rng.chance(0.22)) enemy.moveIdx = (enemy.moveIdx + 1) % moves.length;
  const [type, amount, hits] = moves[enemy.moveIdx];
  const scale = enemy.boss || enemy.elite ? 1 : 1 + Math.max(0, run.floor - 4) * 0.05;
  return { type, amount: Math.round(amount * scale), hits: hits || 1 };
}
export function intentText(enemy) {
  const i = enemy.intent;
  if (!i) return '';
  const dmg = Math.max(0, i.amount + enemy.str);
  switch (i.type) {
    case 'atk': return `⚔️ ${dmg}${i.hits > 1 ? ` × ${i.hits}` : ''}${i.heavy ? ' !' : ''}`;
    case 'def': return `🛡️ Defend ${i.amount}`;
    case 'buff': return `💪 Buff +${i.amount} Str`;
    case 'weak': return `🌫️ Weak ${i.amount}`;
    case 'vuln': return `🎯 Vulnerable ${i.amount}`;
    case 'burn': return `🔥 Burn ${i.amount}`;
    case 'charge': return `☠️ Charging…`;
    default: return '';
  }
}
export function intentClass(enemy) {
  const t = enemy.intent?.type;
  return t === 'atk' || t === 'charge' ? 'atk' : t === 'def' ? 'def' : 'buff';
}

export function startBattle(run, nodeType) {
  let keys;
  if (nodeType === 'boss') keys = ['warden'];
  else if (nodeType === 'elite') keys = run.rng.pick(ENCOUNTERS.elite);
  else if (run.floor <= 2) keys = run.rng.pick(ENCOUNTERS.easy);
  else if (run.floor <= 6) keys = run.rng.pick(ENCOUNTERS.mid);
  else keys = run.rng.pick(ENCOUNTERS.hard);
  const battle = {
    nodeType, enemies: keys.map((k) => makeEnemy(run, k)),
    player: { block: 0, str: 0, dex: 0, vuln: 0, weak: 0, burn: 0, thorns: 0, aura: 0 },
    energy: 3, maxEnergy: 3, turn: 0, over: false, won: false, log: '',
    draw: run.rng.shuffle(run.deck.map((c) => cardInst(c.id, c.up))),
    hand: [], discard: [], exhausted: [],
  };
  if (run.relics.includes('lantern')) battle.player.block += 6;
  if (run.relics.includes('whetstone')) battle.player.str += 1;
  if (run.relics.includes('thornring')) battle.player.thorns += 2;
  battle.log = nodeType === 'boss' ? 'The Ashen Warden unfolds its wings. The climb ends here — one way or another.'
    : nodeType === 'elite' ? `An elite blocks the stair: ${battle.enemies[0].name}!`
    : `${battle.enemies.map((e) => e.name).join(' and ')} ${battle.enemies.length > 1 ? 'bar' : 'bars'} the way.`;
  return battle;
}

export function drawCards(battle, run, n, events = []) {
  for (let i = 0; i < n; i++) {
    if (!battle.draw.length) {
      if (!battle.discard.length) break;
      battle.draw = run.rng.shuffle(battle.discard);
      battle.discard = [];
      events.push({ t: 'log', text: 'Discard pile shuffled back into the deck.' });
    }
    if (battle.hand.length >= 10) { battle.discard.push(battle.draw.pop()); continue; }
    battle.hand.push(battle.draw.pop());
  }
  return events;
}

/** Damage with Strength / Weak / Vulnerable / Block applied. who: 'player' or enemy index. */
function dealDamage(battle, run, who, base, events, source) {
  const target = who === 'player' ? battle.player : battle.enemies[who];
  let amount = base;
  if (source?.weak) amount = Math.floor(amount * 0.75);
  if (target.vuln > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const dealt = amount - blocked;
  if (who === 'player') {
    run.hp -= dealt;
    events.push({ t: dealt > 0 ? 'dmg' : 'block', who, amt: dealt > 0 ? dealt : blocked });
    if (run.hp <= 0 && run.relics.includes('phoenixegg') && !run.phoenixUsed) {
      run.phoenixUsed = true;
      run.hp = Math.max(1, Math.round(run.maxHp * 0.3));
      events.push({ t: 'status', who, label: '🥚 Phoenix Egg!' });
      events.push({ t: 'heal', who, amt: run.hp });
    }
  } else {
    target.hp -= dealt;
    events.push({ t: dealt > 0 ? 'dmg' : 'block', who, amt: dealt > 0 ? dealt : blocked });
    if (target.hp <= 0 && !target.counted) {
      target.counted = true; run.stats.kills++;
      events.push({ t: 'death', who });
    }
    if (target.boss && !target.enraged && target.hp > 0 && target.hp <= target.maxHp / 2) {
      target.enraged = true; target.str += 2;
      events.push({ t: 'status', who, label: '🔥 ENRAGED +2 Str' });
    }
  }
  return dealt;
}

export function startPlayerTurn(battle, run) {
  const events = [];
  battle.turn++; run.stats.turns++;
  battle.player.block = 0;
  if (battle.player.burn > 0) {
    run.hp -= battle.player.burn;
    events.push({ t: 'dmg', who: 'player', amt: battle.player.burn, label: '🔥' });
    battle.player.burn = Math.max(0, battle.player.burn - 1);
    if (run.hp <= 0 && run.relics.includes('phoenixegg') && !run.phoenixUsed) {
      run.phoenixUsed = true; run.hp = Math.max(1, Math.round(run.maxHp * 0.3));
      events.push({ t: 'status', who: 'player', label: '🥚 Phoenix Egg!' });
    }
  }
  if (battle.player.aura > 0) {
    battle.enemies.forEach((e, i) => { if (e.hp > 0) { e.burn += battle.player.aura; events.push({ t: 'status', who: i, label: `🔥 +${battle.player.aura} Burn` }); } });
  }
  battle.energy = battle.maxEnergy + (battle.turn === 1 && run.relics.includes('battery') ? 1 : 0);
  let draw = 5;
  if (battle.turn === 1 && run.relics.includes('boots')) draw += 1;
  if (battle.turn % 3 === 0 && run.relics.includes('hourglass')) draw += 2;
  drawCards(battle, run, draw, events);
  battle.log = `Turn ${battle.turn} — your move, Keeper.`;
  return events;
}

export function canPlay(battle, handIdx) {
  const inst = battle.hand[handIdx];
  return !!inst && !battle.over && CARDS[inst.id].cost <= battle.energy;
}
export function needsTarget(battle, handIdx) {
  const fx = cardFx(battle.hand[handIdx]);
  const targeted = fx.dmg || fx.dmgBlock || fx.burn || fx.vuln || fx.weak;
  return !!targeted && !fx.all && battle.enemies.filter((e) => e.hp > 0).length > 1;
}

export function playCard(battle, run, handIdx, targetIdx = -1) {
  const events = [];
  const inst = battle.hand[handIdx];
  if (!inst || !canPlay(battle, handIdx)) return events;
  const def = CARDS[inst.id], fx = cardFx(inst);
  battle.energy -= def.cost;
  battle.hand.splice(handIdx, 1);
  run.stats.cardsPlayed++;
  const p = battle.player;
  const alive = battle.enemies.map((e, i) => i).filter((i) => battle.enemies[i].hp > 0);
  const targets = fx.all ? alive : [targetIdx >= 0 && battle.enemies[targetIdx]?.hp > 0 ? targetIdx : alive[0]];
  if (fx.dmg || fx.dmgBlock) {
    const base = fx.dmgBlock ? p.block : fx.dmg + p.str;
    for (const t of targets) {
      for (let hit = 0; hit < (fx.hits || 1); hit++) {
        if (battle.enemies[t].hp <= 0) break;
        dealDamage(battle, run, t, base, events, p);
      }
    }
  }
  for (const t of targets) {
    const e = battle.enemies[t];
    if (!e || e.hp <= 0) continue;
    if (fx.burn) { e.burn += fx.burn; events.push({ t: 'status', who: t, label: `🔥 +${fx.burn} Burn` }); }
    if (fx.vuln) { e.vuln += fx.vuln; events.push({ t: 'status', who: t, label: `🎯 +${fx.vuln} Vuln` }); }
    if (fx.weak) { e.weak += fx.weak; events.push({ t: 'status', who: t, label: `🌫️ +${fx.weak} Weak` }); }
  }
  if (fx.block) { const amt = fx.block + p.dex; p.block += amt; events.push({ t: 'block', who: 'player', amt }); }
  if (fx.str) { p.str += fx.str; events.push({ t: 'status', who: 'player', label: `💪 +${fx.str} Str` }); }
  if (fx.dex) { p.dex += fx.dex; events.push({ t: 'status', who: 'player', label: `🦶 +${fx.dex} Dex` }); }
  if (fx.thorns) { p.thorns += fx.thorns; events.push({ t: 'status', who: 'player', label: `🌵 +${fx.thorns} Thorns` }); }
  if (fx.aura) { p.aura += fx.aura; events.push({ t: 'status', who: 'player', label: `☀️ Aura ${p.aura}` }); }
  if (fx.energy) { battle.energy += fx.energy; events.push({ t: 'status', who: 'player', label: `⚡ +${fx.energy} Energy` }); }
  if (fx.heal) { const amt = Math.min(fx.heal, run.maxHp - run.hp); run.hp += amt; events.push({ t: 'heal', who: 'player', amt }); }
  if (fx.self) { run.hp -= fx.self; events.push({ t: 'dmg', who: 'player', amt: fx.self }); }
  if (fx.draw) drawCards(battle, run, fx.draw, events);
  if (def.type === 'power' || fx.exhaust) battle.exhausted.push(inst);
  else battle.discard.push(inst);
  battle.log = `You play ${cardName(inst)}.`;
  checkBattleEnd(battle, run);
  return events;
}

export function usePotion(battle, run, slot) {
  const events = [];
  const id = run.potions[slot];
  if (!id || battle.over) return events;
  run.potions[slot] = null;
  const p = battle.player;
  if (id === 'heal') { const amt = Math.min(22, run.maxHp - run.hp); run.hp += amt; events.push({ t: 'heal', who: 'player', amt }); }
  if (id === 'might') { p.str += 2; events.push({ t: 'status', who: 'player', label: '💪 +2 Str' }); }
  if (id === 'stone') { p.block += 16; events.push({ t: 'block', who: 'player', amt: 16 }); }
  if (id === 'energy') { battle.energy += 2; events.push({ t: 'status', who: 'player', label: '⚡ +2 Energy' }); }
  if (id === 'blast') battle.enemies.forEach((e, i) => { if (e.hp > 0) dealDamage(battle, run, i, 14, events, null); });
  battle.log = `You quaff the ${POTIONS[id].name}.`;
  checkBattleEnd(battle, run);
  return events;
}

/** One enemy acts. UI calls these in sequence with pauses so each blow lands visibly. */
export function enemyAct(battle, run, idx) {
  const events = [];
  const e = battle.enemies[idx];
  if (!e || e.hp <= 0 || battle.over) return events;
  e.block = 0;
  if (e.burn > 0) {
    e.hp -= e.burn;
    events.push({ t: 'dmg', who: idx, amt: e.burn, label: '🔥' });
    e.burn = Math.max(0, e.burn - 1);
    if (e.hp <= 0) {
      if (!e.counted) { e.counted = true; run.stats.kills++; }
      events.push({ t: 'death', who: idx });
      e.intent = nextIntent(run, e);
      checkBattleEnd(battle, run);
      return events;
    }
  }
  const intent = e.intent;
  if (intent.type === 'atk') {
    for (let hit = 0; hit < intent.hits; hit++) {
      dealDamage(battle, run, 'player', intent.amount + e.str, events, e);
      if (battle.player.thorns > 0 && e.hp > 0) {
        e.hp -= battle.player.thorns;
        events.push({ t: 'dmg', who: idx, amt: battle.player.thorns, label: '🌵' });
        if (e.hp <= 0 && !e.counted) { e.counted = true; run.stats.kills++; events.push({ t: 'death', who: idx }); }
      }
      if (run.hp <= 0) break;
    }
    battle.log = `${e.name} attacks for ${intent.amount + e.str}${intent.hits > 1 ? ` × ${intent.hits}` : ''}.`;
  } else if (intent.type === 'def') {
    e.block += intent.amount;
    events.push({ t: 'block', who: idx, amt: intent.amount });
    battle.log = `${e.name} braces behind ${intent.amount} Block.`;
  } else if (intent.type === 'buff') {
    e.str += intent.amount;
    events.push({ t: 'status', who: idx, label: `💪 +${intent.amount} Str` });
    battle.log = `${e.name} grows stronger.`;
  } else if (intent.type === 'charge') {
    e.charged = intent.amount;
    events.push({ t: 'status', who: idx, label: '☠️ CHARGING' });
    battle.log = `${e.name} is winding up something terrible…`;
  } else {
    battle.player[intent.type] += intent.amount;
    const label = { weak: '🌫️ Weak', vuln: '🎯 Vulnerable', burn: '🔥 Burn' }[intent.type];
    events.push({ t: 'status', who: 'player', label: `${label} +${intent.amount}` });
    battle.log = `${e.name} curses you: ${label} ${intent.amount}.`;
  }
  e.intent = nextIntent(run, e);
  checkBattleEnd(battle, run);
  return events;
}

export function endPlayerTurn(battle) {
  battle.discard.push(...battle.hand);
  battle.hand = [];
}
export function finishRound(battle) {
  for (const c of [battle.player, ...battle.enemies]) {
    c.vuln = Math.max(0, c.vuln - 1);
    c.weak = Math.max(0, c.weak - 1);
  }
}
export function checkBattleEnd(battle, run) {
  if (run.hp <= 0) { battle.over = true; battle.won = false; }
  else if (battle.enemies.every((e) => e.hp <= 0)) { battle.over = true; battle.won = true; }
  return battle.over;
}

export function scoreRun(run, won) {
  const mins = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  return Math.max(0,
    run.floor * 120 + run.stats.kills * 45 + run.stats.elites * 150 +
    run.relics.length * 60 + run.deck.length * 8 + Math.floor(run.gold / 2) +
    (won ? 1000 + run.hp * 6 : 0) - mins * 2);
}
