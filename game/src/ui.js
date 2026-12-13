// Screens and interaction: title, map, battle, rewards, rest, shop, events, endings.
// Renders DOM cards and HUD over the painted canvas scenes from art.js.
import { CARDS, RELICS, POTIONS } from './data.js';
import {
  newRun, findNode, reachableNodes, nodeIcon, nodeLabel, cardInst, cardDef, cardName, describeCard,
  rollCardChoices, randomRelic, gainRelic, randomPotion, gainPotion, battleGold, shopStock, pickEvent,
  startBattle, startPlayerTurn, canPlay, needsTarget, playCard, usePotion, enemyAct,
  endPlayerTurn, finishRound, intentText, intentClass, scoreRun,
} from './engine.js';
import { paintBackground, drawCreature, cardArtStyle } from './art.js';
import { initAudio, toggleMute, sfx } from './audio.js';

const app = document.getElementById('app');
const bg = document.getElementById('bg');
const fxLayer = document.getElementById('fx');
const modal = document.getElementById('modal');

let run = null, battle = null, screen = 'title', scene = 'title';
let selected = -1, busy = false, reward = null, shop = null, eventState = null, restMode = null;
let creatures = []; // {canvas, kind, elite} redrawn each frame for idle animation
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function startLoop() {
  const frame = (now) => {
    paintBackground(bg, scene, now / 1000);
    for (const c of creatures) if (c.canvas.isConnected) drawCreature(c.canvas, c.kind, now / 1000, c.elite);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', initAudio, { once: false });
}

/* ---------------- shared pieces ---------------- */
function topbar() {
  if (!run) return '';
  const pct = Math.max(0, (run.hp / run.maxHp) * 100);
  const relics = run.relics.map((id) =>
    `<div class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].glyph}</div>`).join('');
  const potions = run.potions.map((id, i) => id
    ? `<div class="potion" data-potion="${i}" title="${esc(POTIONS[id].name)} — ${esc(POTIONS[id].text)}${screen === 'battle' ? ' (click to use)' : ''}">${POTIONS[id].glyph}</div>`
    : '<div class="potion empty" title="Empty potion slot">·</div>').join('');
  return `<div class="topbar">
    <div class="brand">🏮 The Ember Ascent</div>
    <div class="stat">❤️</div>
    <div class="hpbar"><i style="width:${pct}%"></i><span>${run.hp} / ${run.maxHp} HP</span></div>
    <div class="stat">🪙 <b>${run.gold}</b></div>
    <div class="stat">🗼 Floor <b>${Math.min(run.floor + 1, 13)}</b> / 13</div>
    <button class="topbtn" id="deckbtn">🎴 Deck (${run.deck.length})</button>
    <div class="relics">${relics}</div>
    <div class="potions">${potions}</div>
    <button class="topbtn" id="mutebtn" title="Toggle sound (M)">🔊</button>
    <button class="topbtn" id="helpbtn" title="How to play">?</button>
  </div>`;
}
function wireTopbar() {
  const deck = document.getElementById('deckbtn');
  if (deck) deck.onclick = () => { sfx.click(); showDeck(); };
  const mute = document.getElementById('mutebtn');
  if (mute) mute.onclick = () => { mute.textContent = toggleMute() ? '🔇' : '🔊'; };
  const help = document.getElementById('helpbtn');
  if (help) help.onclick = () => { sfx.click(); showHelp(); };
  document.querySelectorAll('[data-potion]').forEach((el) => {
    el.onclick = async () => {
      if (screen !== 'battle' || busy || !battle || battle.over) return;
      busy = true;
      const events = usePotion(battle, run, Number(el.dataset.potion));
      renderBattle(); await showEvents(events); busy = false; renderBattle();
      await afterAction();
    };
  });
}
function cardHTML(inst, extra = '') {
  const def = cardDef(inst);
  return `<div class="card ${def.type} ${def.rarity === 'rare' ? 'rare' : ''} ${extra}" data-uid="${inst.uid}">
    <div class="cost">${def.cost}</div>
    <div class="cname">${esc(def.name)}${inst.up ? '<span class="up">+</span>' : ''}</div>
    <div class="cart" style="${cardArtStyle(def.hue)}"><div class="glyph">${def.glyph}</div></div>
    <div class="ctype">${def.type} · ${def.rarity}</div>
    <div class="ctext">${describeCard(inst)}</div>
    <div class="cflavor">${esc(def.flavor)}</div>
  </div>`;
}
function showModal(html) { modal.innerHTML = `<div class="modalbox">${html}</div>`; modal.hidden = false; }
function hideModal() { modal.hidden = true; modal.innerHTML = ''; }
modal.addEventListener('click', (e) => { if (e.target === modal) hideModal(); });

function showDeck() {
  const sorted = [...run.deck].sort((a, b) => cardName(a).localeCompare(cardName(b)));
  showModal(`<h2>Your Deck — ${run.deck.length} cards</h2>
    <div class="cardgrid">${sorted.map((c) => cardHTML(c)).join('')}</div>
    <div class="btnrow" style="margin-top:16px"><button class="ghostbtn" onclick="document.getElementById('modal').hidden=true">Close</button></div>`);
}
function showPile(title, cards) {
  showModal(`<h2>${title} — ${cards.length} cards</h2>
    <div class="cardgrid">${cards.length ? cards.map((c) => cardHTML(c)).join('') : '<p>No cards here.</p>'}</div>
    <div class="btnrow" style="margin-top:16px"><button class="ghostbtn" onclick="document.getElementById('modal').hidden=true">Close</button></div>`);
}
export function showHelp() {
  showModal(`<h2>How to Play</h2>
    <p>You are the <b>Lantern Keeper</b>, climbing a drowned spire of ash. Thirteen floors of battles, elites, shops and strange shrines stand between you and <b>The Ashen Warden</b> at the crown. Die, and the run ends — that is the roguelike bargain.</p>
    <p><b>🗺️ The map:</b> choose a glowing room to climb. ⚔️ battle · 💀 elite (relic!) · 🔥 rest (heal or upgrade a card) · 🛒 shop · ❓ mystery · 🎁 treasure.</p>
    <p><b>🂠 Battle:</b> you draw 5 cards and gain <b>3 Energy</b> each turn. Click a card to play it; if several enemies live, click your target. The badge over each enemy is its <b>intent</b> — what it will do after you end your turn. Block absorbs damage and fades at the start of your next turn.</p>
    <p><b>Statuses:</b> 🔥 Burn hurts at the start of the victim's turn, then fades by 1. 🎯 Vulnerable: +50% damage taken. 🌫️ Weak: −25% damage dealt. 💪 Strength adds damage to every hit; 🦶 Dexterity adds Block to every guard.</p>
    <p><b>After battle:</b> take gold and add <b>1 of 3 cards</b> to your deck (or skip — a lean deck is a strong deck). Elites and treasure grant <b>relics</b> with permanent powers. Potions in the top bar can be clicked mid-battle.</p>
    <p><b>Keys:</b> <kbd>1</kbd>–<kbd>9</kbd> play a card · <kbd>Space</kbd>/<kbd>E</kbd> end turn · <kbd>Esc</kbd> cancel · <kbd>D</kbd> deck · <kbd>M</kbd> mute.</p>
    <div class="btnrow" style="margin-top:14px"><button class="ghostbtn" onclick="document.getElementById('modal').hidden=true">Back to the climb</button></div>`);
}

/* ---------------- title ---------------- */
export function showTitle() {
  screen = 'title'; scene = 'title'; creatures = []; run = null; battle = null;
  app.innerHTML = `<div class="screen">
    <div style="font-size:64px; filter:drop-shadow(0 0 26px rgba(255,170,70,.8))">🏮</div>
    <h1 class="title">THE EMBER<br>ASCENT</h1>
    <div class="subtitle">a roguelike deckbuilder · thirteen floors · one lantern</div>
    <div class="btnrow">
      <button class="bigbtn" id="startbtn">▶ &nbsp;Begin the Climb</button>
      <button class="ghostbtn" id="howbtn">How to Play</button>
    </div>
    <p class="seedline">Build a deck card by card · out-read every enemy intent · slay the Ashen Warden<br>
    Mouse or keyboard · sound on for ember crackle 🔊</p>
  </div>`;
  document.getElementById('startbtn').onclick = () => { initAudio(); sfx.power(); beginRun(); };
  document.getElementById('howbtn').onclick = () => { initAudio(); sfx.click(); showHelp(); };
}
function beginRun(seed = (Math.random() * 1e9) | 0) {
  run = newRun(seed); battle = null; selected = -1; busy = false;
  showMap('The spire waits. Choose your first room, Keeper.');
}

/* ---------------- map ---------------- */
function showMap(message = '') {
  screen = 'map'; scene = 'map'; creatures = []; battle = null;
  const open = new Set(reachableNodes(run));
  const y = (row) => 95 - (row / 12) * 89;
  const pathPairs = new Set(run.visited.slice(1).map((id, i) => `${run.visited[i]}>${id}`));
  let lines = '';
  for (const row of run.map) for (const node of row) for (const childId of node.children) {
    const child = findNode(run, childId);
    const taken = pathPairs.has(`${node.id}>${childId}`);
    lines += `<line x1="${node.x * 100}" y1="${y(node.row)}" x2="${child.x * 100}" y2="${y(child.row)}"
      stroke="${taken ? 'rgba(242,181,68,.85)' : 'rgba(201,179,145,.34)'}" stroke-width="${taken ? 0.55 : 0.34}" stroke-dasharray="${taken ? '' : '1.4 1.1'}"/>`;
  }
  const nodes = run.map.flat().map((node) => {
    const cls = ['node', node.type === 'boss' ? 'boss' : '',
      run.visited.includes(node.id) ? 'done' : '',
      run.pos === node.id ? 'here' : '',
      open.has(node.id) ? 'open' : ''].join(' ');
    return `<div class="${cls}" data-node="${node.id}" title="${nodeLabel(node.type)}"
      style="left:${node.x * 100}%; top:${y(node.row)}%">${nodeIcon(node.type)}<small>${nodeLabel(node.type)}</small></div>`;
  }).join('');
  app.innerHTML = `${topbar()}
    <div class="mapwrap">
      <div class="maphead"><h2>🗼 The Ember Spire</h2>
      <p>${message || 'Choose a glowing room to climb.'}</p></div>
      <div class="mapbox"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${nodes}</div>
      <div class="legend"><span>⚔️ Battle</span><span>💀 Elite — win a relic</span><span>🔥 Rest</span>
      <span>🛒 Shop</span><span>❓ Mystery</span><span>🎁 Treasure</span><span>🐉 The Ashen Warden</span></div>
    </div>`;
  wireTopbar();
  document.querySelectorAll('.node.open').forEach((el) => {
    el.onclick = () => { initAudio(); enterNode(el.dataset.node); };
  });
}

function enterNode(id) {
  const node = findNode(run, id);
  run.pos = id; run.floor = node.row;
  if (!run.visited.includes(id)) run.visited.push(id);
  sfx.click();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    battle = startBattle(run, node.type);
    screen = 'battle'; scene = node.type === 'boss' ? 'boss' : 'battle';
    selected = -1; busy = true;
    renderBattle(battle.nodeType === 'boss' ? '🐉 THE ASHEN WARDEN' : battle.nodeType === 'elite' ? '💀 ELITE' : '');
    const events = startPlayerTurn(battle, run);
    renderBattle();
    showEvents(events).then(() => { busy = false; renderBattle(); });
  } else if (node.type === 'rest') { restMode = null; showRest(); }
  else if (node.type === 'shop') { shop = shopStock(run); shop.potion.price = POTIONS[shop.potion.id].price; showShop(); }
  else if (node.type === 'event') { eventState = { event: pickEvent(run), result: null }; showEvent(); }
  else if (node.type === 'treasure') showTreasure();
}

/* ---------------- battle ---------------- */
function chipsHTML(c) {
  const chips = [];
  if (c.str) chips.push(`<span class="chip good">💪 ${c.str} Str</span>`);
  if (c.dex) chips.push(`<span class="chip good">🦶 ${c.dex} Dex</span>`);
  if (c.thorns) chips.push(`<span class="chip good">🌵 ${c.thorns} Thorns</span>`);
  if (c.aura) chips.push(`<span class="chip fire">☀️ Aura ${c.aura}</span>`);
  if (c.burn) chips.push(`<span class="chip fire">🔥 ${c.burn} Burn</span>`);
  if (c.vuln) chips.push(`<span class="chip bad">🎯 ${c.vuln} Vuln</span>`);
  if (c.weak) chips.push(`<span class="chip bad">🌫️ ${c.weak} Weak</span>`);
  return `<div class="chips">${chips.join('')}</div>`;
}
function fighterHTML(kind, name, hp, maxHp, block, statusObj, extra = '', intent = '') {
  const pct = Math.max(0, (hp / maxHp) * 100);
  return `<div class="fighter ${extra}" data-kind="${kind}">
    ${intent ? `<div><span class="intent ${intent.cls}">${intent.text}</span></div>` : '<div style="min-height:32px"></div>'}
    <canvas width="210" height="240"></canvas><div class="shadow"></div>
    <div class="fname">${esc(name)}</div>
    <div class="fhp"><div class="hpbar"><i style="width:${pct}%"></i><span>${Math.max(0, hp)} / ${maxHp}</span></div></div>
    ${block > 0 ? `<div><span class="blockchip">🛡️ ${block} Block</span></div>` : ''}
    ${chipsHTML(statusObj)}
  </div>`;
}
function renderBattle(banner = '') {
  screen = 'battle';
  const n = battle.enemies.length;
  const enemyLeft = (i) => n === 1 ? 63 : n === 2 ? 54 + i * 24 : 47 + i * 21;
  const targeting = selected >= 0;
  const enemies = battle.enemies.map((e, i) => {
    const html = fighterHTML(e.kind, e.name, e.hp, e.maxHp, e.block, e,
      `${e.hp <= 0 ? 'dead' : ''} ${targeting && e.hp > 0 ? 'targetable' : ''}`,
      e.hp > 0 ? { text: intentText(e), cls: intentClass(e) } : null);
    return html.replace('class="fighter', `data-enemy="${i}" style="left:${enemyLeft(i)}%" class="fighter`);
  }).join('');
  const hand = battle.hand.map((inst, i) => {
    const mid = (battle.hand.length - 1) / 2;
    const rot = (i - mid) * 4.2, lift = Math.abs(i - mid) * 7;
    const cls = `${canPlay(battle, i) && !busy ? '' : 'unplayable'} ${selected === i ? 'sel' : ''}`;
    return cardHTML(inst, cls).replace('class="card',
      `data-hand="${i}" style="transform:rotate(${rot}deg) translateY(${lift}px); z-index:${10 + i}" class="card`);
  }).join('');
  app.innerHTML = `${topbar()}
    <div class="arena">
      <div class="battlelog">${esc(battle.log)}</div>
      ${banner ? `<div class="turnbanner">${banner}</div>` : ''}
      <div data-hero>${fighterHTML('hero', 'The Lantern Keeper', run.hp, run.maxHp, battle.player.block, battle.player)
        .replace('class="fighter', 'style="left:7%" class="fighter')}</div>
      ${enemies}
    </div>
    <div class="handbar">
      <div class="energy"><div><b>${battle.energy}</b><small>ENERGY</small></div></div>
      <div class="pile draw" id="drawpile" title="Draw pile">🎴<b>${battle.draw.length}</b>Draw</div>
      <div class="hand">${hand}</div>
      <button class="endturn" id="endturn" ${busy || battle.over ? 'disabled' : ''}>End Turn ⏭</button>
      <div class="pile discard" id="discardpile" title="Discard pile">♻️<b>${battle.discard.length}</b>Discard</div>
    </div>`;
  wireTopbar();
  creatures = [{ canvas: app.querySelector('[data-hero] canvas'), kind: 'hero', elite: false },
    ...battle.enemies.map((e, i) => ({ canvas: app.querySelector(`[data-enemy="${i}"] canvas`), kind: e.kind, elite: e.elite }))];
  document.querySelectorAll('[data-hand]').forEach((el) => {
    el.onclick = () => onCardClick(Number(el.dataset.hand), el);
  });
  document.querySelectorAll('[data-enemy]').forEach((el) => {
    el.onclick = () => { if (selected >= 0) playSelected(Number(el.dataset.enemy)); };
  });
  document.getElementById('endturn').onclick = () => endTurn();
  document.getElementById('drawpile').onclick = () => showPile('Draw Pile', [...battle.draw].sort((a, b) => cardName(a).localeCompare(cardName(b))));
  document.getElementById('discardpile').onclick = () => showPile('Discard Pile', battle.discard);
}

function fighterEl(who) {
  return who === 'player' ? app.querySelector('[data-hero] .fighter') : app.querySelector(`[data-enemy="${who}"]`);
}
function spawnFloat(who, text, cls) {
  const el = fighterEl(who);
  if (!el) return;
  const r = el.getBoundingClientRect();
  const div = document.createElement('div');
  div.className = `float ${cls}`; div.textContent = text;
  div.style.left = `${r.left + r.width / 2 + (Math.random() * 46 - 23)}px`;
  div.style.top = `${r.top + r.height * 0.34}px`;
  fxLayer.appendChild(div);
  setTimeout(() => div.remove(), 1100);
}
function spawnSlash(who) {
  const el = fighterEl(who);
  if (!el) return;
  const r = el.getBoundingClientRect();
  const div = document.createElement('div');
  div.className = 'slash';
  div.style.left = `${r.left + r.width / 2}px`; div.style.top = `${r.top + r.height * 0.42}px`;
  fxLayer.appendChild(div);
  setTimeout(() => div.remove(), 320);
}
async function showEvents(events) {
  for (const ev of events) {
    if (ev.t === 'log') { battle.log = ev.text; continue; }
    const el = fighterEl(ev.who);
    if (ev.t === 'dmg') {
      spawnFloat(ev.who, `${ev.label || ''}−${ev.amt}`, 'dmg');
      if (!ev.label) spawnSlash(ev.who);
      if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
      if (ev.who === 'player') sfx.hurt(); else if (ev.amt >= 14) sfx.bigHit(); else sfx.hit();
      if (ev.label === '🔥') sfx.burn();
    } else if (ev.t === 'block') { spawnFloat(ev.who, `🛡️ +${ev.amt}`, 'block'); sfx.block(); }
    else if (ev.t === 'heal') { if (ev.amt > 0) spawnFloat(ev.who, `✚ +${ev.amt}`, 'heal'); sfx.heal(); }
    else if (ev.t === 'status') { spawnFloat(ev.who, ev.label, 'status'); sfx.power(); }
    else if (ev.t === 'death') { sfx.death(); }
    await sleep(210);
  }
}

async function onCardClick(idx, el) {
  if (busy || !battle || battle.over) return;
  if (!canPlay(battle, idx)) { sfx.click(); battle.log = 'Not enough Energy for that card.'; renderBattle(); return; }
  if (needsTarget(battle, idx)) {
    selected = selected === idx ? -1 : idx;
    sfx.click();
    if (selected >= 0) battle.log = `Choose a target for ${cardName(battle.hand[idx])}…`;
    renderBattle();
    return;
  }
  selected = idx;
  await playSelected(-1, el);
}
async function playSelected(targetIdx, el = null) {
  if (selected < 0 || busy) return;
  const idx = selected; selected = -1; busy = true;
  const cardEl = el || app.querySelector(`[data-hand="${idx}"]`);
  const def = cardDef(battle.hand[idx]);
  sfx.card();
  if (cardEl) cardEl.classList.add('playing');
  const hero = fighterEl('player');
  if (hero && def.type === 'attack') hero.classList.add('lunge-l');
  await sleep(300);
  const events = playCard(battle, run, idx, targetIdx);
  renderBattle();
  await showEvents(events);
  busy = false;
  renderBattle();
  await afterAction();
}
async function endTurn() {
  if (busy || !battle || battle.over) return;
  busy = true; selected = -1;
  endPlayerTurn(battle);
  battle.log = 'The shadows move…';
  renderBattle('ENEMY TURN');
  await sleep(620);
  for (let i = 0; i < battle.enemies.length; i++) {
    if (battle.over) break;
    const e = battle.enemies[i];
    if (e.hp <= 0) continue;
    const el = fighterEl(i);
    if (el && e.intent.type === 'atk') el.classList.add('lunge-r');
    await sleep(240);
    const events = enemyAct(battle, run, i);
    renderBattle();
    await showEvents(events);
    await sleep(180);
  }
  finishRound(battle);
  if (!battle.over) {
    const events = startPlayerTurn(battle, run);
    sfx.turn();
    renderBattle(`TURN ${battle.turn}`);
    await showEvents(events);
  }
  busy = false;
  renderBattle();
  await afterAction();
}
async function afterAction() {
  if (!battle || !battle.over) return;
  busy = true;
  await sleep(650);
  if (!battle.won) { sfx.defeat(); showEnd(false); return; }
  if (battle.nodeType === 'boss') { sfx.victory(); showEnd(true); return; }
  if (battle.nodeType === 'elite') run.stats.elites++;
  const gold = battleGold(run, battle.nodeType);
  run.gold += gold; run.stats.goldEarned += gold;
  reward = {
    gold,
    choices: rollCardChoices(run, battle.nodeType === 'elite' ? 10 : 0),
    picked: false,
    relic: battle.nodeType === 'elite' ? randomRelic(run) : null,
    potion: run.rng.chance(0.32) ? randomPotion(run.rng) : null,
  };
  if (reward.relic) gainRelic(run, reward.relic);
  if (reward.potion && !gainPotion(run, reward.potion)) reward.potion = null;
  sfx.coin();
  showReward();
}

/* ---------------- reward / rest / shop / event / treasure ---------------- */
function continueBtn(label = 'Climb Onward 🗼') {
  return `<div class="btnrow" style="margin-top:24px"><button class="bigbtn" id="continuebtn">${label}</button></div>`;
}
function wireContinue(message) {
  document.getElementById('continuebtn').onclick = () => { sfx.click(); showMap(message); };
}
function showReward() {
  screen = 'reward'; scene = 'calm'; creatures = [];
  const relicLine = reward.relic
    ? `<div class="rewardline">💎 Relic claimed: <b>${RELICS[reward.relic].glyph} ${esc(RELICS[reward.relic].name)}</b> — ${esc(RELICS[reward.relic].text)}</div>` : '';
  const potionLine = reward.potion
    ? `<div class="rewardline">🧪 Potion found: <b>${POTIONS[reward.potion].glyph} ${esc(POTIONS[reward.potion].name)}</b></div>` : '';
  app.innerHTML = `${topbar()}<div class="screen">
    <h1 class="title" style="font-size:56px">VICTORY</h1>
    <div class="rewardline">🪙 You plunder <b>${reward.gold} gold</b> from the ashes.</div>
    ${relicLine}${potionLine}
    ${reward.picked
      ? '<p style="font-size:19px;color:var(--dim)">The card joins your deck. The spire approves.</p>'
      : `<p style="font-size:19px;margin-bottom:16px">Choose <b style="color:var(--gold)">1 card</b> to add to your deck — or skip and stay lean.</p>
         <div class="cardrow">${reward.choices.map((c, i) => cardHTML(c).replace('class="card', `data-choice="${i}" class="card`)).join('')}</div>`}
    ${continueBtn(reward.picked ? 'Climb Onward 🗼' : 'Skip Card — Climb Onward 🗼')}
  </div>`;
  wireTopbar();
  document.querySelectorAll('[data-choice]').forEach((el) => {
    el.onclick = () => {
      run.deck.push(reward.choices[Number(el.dataset.choice)]);
      reward.picked = true; sfx.power(); showReward();
    };
  });
  wireContinue('Victory echoes up the stairwell. Choose the next room.');
}
function showRest() {
  screen = 'rest'; scene = 'calm'; creatures = [];
  const healAmt = Math.round(run.maxHp * (run.relics.includes('kettle') ? 0.5 : 0.3));
  if (restMode === 'upgrade') {
    const upgradable = run.deck.map((c, i) => ({ c, i })).filter(({ c }) => !c.up);
    app.innerHTML = `${topbar()}<div class="screen">
      <div class="panel" style="width:min(1020px,96vw)"><h2>🔨 Forge — Upgrade a Card</h2>
      <div class="cardgrid">${upgradable.map(({ c, i }) =>
        cardHTML(c).replace('class="card', `data-upgrade="${i}" class="card`)).join('') || '<p>Every card already shines.</p>'}</div>
      <div class="btnrow" style="margin-top:14px"><button class="ghostbtn" id="backbtn">Back</button></div></div></div>`;
    wireTopbar();
    document.querySelectorAll('[data-upgrade]').forEach((el) => {
      el.onclick = () => {
        run.deck[Number(el.dataset.upgrade)].up = true;
        sfx.power(); restMode = 'done'; showRest();
      };
    });
    document.getElementById('backbtn').onclick = () => { restMode = null; showRest(); };
    return;
  }
  app.innerHTML = `${topbar()}<div class="screen">
    <div style="font-size:72px;filter:drop-shadow(0 0 30px rgba(255,150,60,.8))">🔥</div>
    <h1 class="title" style="font-size:54px">REST SITE</h1>
    <div class="subtitle">a brazier, a bench, a moment of warmth</div>
    ${restMode === 'done'
      ? '<p style="font-size:19px">You feel ready for whatever waits above.</p>'
      : `<div class="choices">
          <button class="choice" id="healbtn"><span class="icon">🛏️</span><h3>Rest</h3>
            <p>Heal <b>${healAmt} HP</b> (${run.relics.includes('kettle') ? '50' : '30'}% of max). Currently ${run.hp}/${run.maxHp}.</p></button>
          <button class="choice" id="forgebtn"><span class="icon">🔨</span><h3>Forge</h3>
            <p>Upgrade one card in your deck — permanently stronger, marked with a <b style="color:var(--good)">+</b>.</p></button>
        </div>`}
    ${continueBtn()}
  </div>`;
  wireTopbar();
  const heal = document.getElementById('healbtn');
  if (heal) heal.onclick = () => { run.hp = Math.min(run.maxHp, run.hp + healAmt); sfx.heal(); restMode = 'done'; showRest(); };
  const forge = document.getElementById('forgebtn');
  if (forge) forge.onclick = () => { sfx.click(); restMode = 'upgrade'; showRest(); };
  wireContinue('Rested and ready. The stair continues up.');
}
function showShop() {
  screen = 'shop'; scene = 'calm'; creatures = [];
  const cards = shop.cards.map((item, i) => `
    <div>${item.sold ? '<div class="card" style="display:grid;place-items:center;font-size:20px;color:var(--dim)">SOLD</div>' : cardHTML(item.inst).replace('class="card', `data-buy="${i}" class="card`)}
    <div class="price ${run.gold < item.price ? 'cant' : ''}">🪙 ${item.price}</div></div>`).join('');
  const relicBtn = shop.relic ? `<button class="shopitem" id="buyrelic" ${shop.relic.sold || run.gold < shop.relic.price ? 'disabled' : ''}>
    <span class="icon">${RELICS[shop.relic.id].glyph}</span><b>${esc(RELICS[shop.relic.id].name)}</b>
    <small>${esc(RELICS[shop.relic.id].text)}</small><div class="price">🪙 ${shop.relic.price}${shop.relic.sold ? ' — SOLD' : ''}</div></button>` : '';
  app.innerHTML = `${topbar()}<div class="screen">
    <h1 class="title" style="font-size:52px">🛒 THE ASH MERCHANT</h1>
    <div class="subtitle">“No refunds. The spire ate my ledger.”</div>
    <div class="shoprow">
      <div class="cardrow" style="gap:20px">${cards}</div>
      <div class="shopside">
        ${relicBtn}
        <button class="shopitem" id="buypotion" ${shop.potion.sold || run.gold < shop.potion.price || !run.potions.includes(null) ? 'disabled' : ''}>
          <span class="icon">${POTIONS[shop.potion.id].glyph}</span><b>${esc(POTIONS[shop.potion.id].name)}</b>
          <small>${esc(POTIONS[shop.potion.id].text)}</small>
          <div class="price">🪙 ${shop.potion.price}${shop.potion.sold ? ' — SOLD' : ''}</div></button>
        <button class="shopitem" id="removecard" ${shop.removed || run.gold < shop.removePrice ? 'disabled' : ''}>
          <span class="icon">🗑️</span><b>Card Removal</b>
          <small>The merchant burns one card from your deck. A lean deck draws its best cards more often.</small>
          <div class="price">🪙 ${shop.removePrice}${shop.removed ? ' — DONE' : ''}</div></button>
      </div>
    </div>
    ${continueBtn('Leave the Shop 🗼')}
  </div>`;
  wireTopbar();
  document.querySelectorAll('[data-buy]').forEach((el) => {
    el.onclick = () => {
      const item = shop.cards[Number(el.dataset.buy)];
      if (run.gold < item.price) { sfx.click(); return; }
      run.gold -= item.price; item.sold = true; run.deck.push(item.inst); sfx.coin(); showShop();
    };
  });
  const buyRelic = document.getElementById('buyrelic');
  if (buyRelic) buyRelic.onclick = () => {
    run.gold -= shop.relic.price; shop.relic.sold = true; gainRelic(run, shop.relic.id); sfx.power(); showShop();
  };
  const buyPotion = document.getElementById('buypotion');
  if (buyPotion) buyPotion.onclick = () => {
    if (!gainPotion(run, shop.potion.id)) return;
    run.gold -= shop.potion.price; shop.potion.sold = true; sfx.coin(); showShop();
  };
  const remove = document.getElementById('removecard');
  if (remove) remove.onclick = () => pickCardToRemove('Choose a card to burn', () => {
    run.gold -= shop.removePrice; shop.removed = true; showShop();
  });
  wireContinue('The merchant waves a sooty goodbye.');
}
function pickCardToRemove(title, done) {
  showModal(`<h2>${title}</h2>
    <div class="cardgrid">${run.deck.map((c, i) => cardHTML(c).replace('class="card', `data-remove="${i}" class="card`)).join('')}</div>
    <div class="btnrow" style="margin-top:14px"><button class="ghostbtn" id="cancelremove">Cancel</button></div>`);
  document.querySelectorAll('[data-remove]').forEach((el) => {
    el.onclick = () => {
      const [gone] = run.deck.splice(Number(el.dataset.remove), 1);
      hideModal(); sfx.burn(); done(gone);
    };
  });
  document.getElementById('cancelremove').onclick = hideModal;
}
function showTreasure() {
  screen = 'treasure'; scene = 'calm'; creatures = [];
  if (!showTreasure.claimed) {
    const relic = randomRelic(run);
    const gold = run.rng.int(24, 44);
    run.gold += gold; run.stats.goldEarned += gold;
    if (relic) gainRelic(run, relic);
    showTreasure.claimed = { relic, gold };
    sfx.coin();
  }
  const { relic, gold } = showTreasure.claimed;
  app.innerHTML = `${topbar()}<div class="screen">
    <div style="font-size:84px;filter:drop-shadow(0 0 34px rgba(242,181,68,.85))">🎁</div>
    <h1 class="title" style="font-size:54px">TREASURE</h1>
    <div class="rewardline">🪙 <b>${gold} gold</b> spills from a keeper's old cache.</div>
    ${relic ? `<div class="rewardline">${RELICS[relic].glyph} <b>${esc(RELICS[relic].name)}</b> — ${esc(RELICS[relic].text)}</div>` : ''}
    ${continueBtn()}
  </div>`;
  wireTopbar();
  document.getElementById('continuebtn').onclick = () => { showTreasure.claimed = null; sfx.click(); showMap('Pockets heavier, heart lighter. Up we go.'); };
}
function showEvent() {
  screen = 'event'; scene = 'calm'; creatures = [];
  const { event, result } = eventState;
  app.innerHTML = `${topbar()}<div class="screen">
    <div style="font-size:76px;filter:drop-shadow(0 0 28px rgba(177,140,255,.75))">${event.glyph}</div>
    <h1 class="title" style="font-size:50px">${esc(event.title).toUpperCase()}</h1>
    <div class="panel" style="margin-top:14px"><p>${esc(event.text)}</p>
    ${result ? `<p style="color:var(--gold)">${esc(result)}</p>` : ''}</div>
    ${result ? continueBtn() : `<div class="choices">${event.choices.map((c, i) => `
      <button class="choice" data-event="${i}"><h3>${esc(c.label)}</h3><p>${esc(c.detail)}</p></button>`).join('')}</div>`}
  </div>`;
  wireTopbar();
  document.querySelectorAll('[data-event]').forEach((el) => {
    el.onclick = () => applyEvent(event.choices[Number(el.dataset.event)].fx);
  });
  if (result) wireContinue('The spire keeps its secrets. Onward.');
}
function applyEvent(fx) {
  const done = (text) => { eventState.result = text; showEvent(); };
  switch (fx) {
    case 'statueDrink': {
      run.hp = Math.max(1, run.hp - 8);
      const relic = randomRelic(run); gainRelic(run, relic); sfx.power();
      return done(relic ? `The gold burns sweetly. You gain ${RELICS[relic].glyph} ${RELICS[relic].name} — and lose 8 HP.` : 'The basin is empty. Only the burn remains (−8 HP).');
    }
    case 'statueGold': run.gold += 85; run.stats.goldEarned += 85; sfx.coin(); return done('Your purse grows heavy with wept gold (+85). The statue sighs.');
    case 'ghostGamble': {
      const idx = run.rng.int(0, run.deck.length - 1);
      const card = run.deck[idx];
      if (run.rng.chance(0.5) && !card.up) { card.up = true; sfx.power(); return done(`He flicks ${cardName(card)} and it rings like a bell. Upgraded!`); }
      run.deck.splice(idx, 1); sfx.death();
      return done(`He grins with too many teeth and eats your ${cardName(card)}. Gone from the deck.`);
    }
    case 'ghostRemove':
      if (run.gold < 40) return done('You cannot afford his silence. He shuffles, disappointed.');
      return pickCardToRemove('The ghost will eat one card (40 gold)', (gone) => {
        run.gold -= 40; done(`He devours ${cardName(gone)} with theatrical relish. (−40 gold)`);
      });
    case 'shrineHeal': run.hp = Math.min(run.maxHp, run.hp + 18); sfx.heal(); return done('Warmth seeps into old wounds (+18 HP).');
    case 'shrineRemove':
      return pickCardToRemove('Offer a card to the fire', (gone) => done(`The coals accept ${cardName(gone)} and glow brighter.`));
    case 'shrineRare': {
      const rare = rollCardChoices(run, 200)[0];
      run.deck.push(rare); sfx.power();
      return done(`The flames leap and forge ${cardName(rare)} into your deck!`);
    }
    case 'merchantPotion': {
      if (run.gold < 35) return done('“Come back with coin, climber.”');
      const potion = randomPotion(run.rng);
      if (!gainPotion(run, potion)) return done('Your potion belt is full. He shrugs and keeps the phial.');
      run.gold -= 35; sfx.coin();
      return done(`You gain ${POTIONS[potion].glyph} ${POTIONS[potion].name} (−35 gold). It glows suspiciously.`);
    }
    case 'merchantStory':
      run.hp = Math.min(run.maxHp, run.hp + 10); run.gold += 30; run.stats.goldEarned += 30; sfx.heal();
      return done('He laughs, feeds you ember stew, and pays for the tale (+10 HP, +30 gold).');
    default: return done('You climb on. Some doors are better left shut.');
  }
}

/* ---------------- endings ---------------- */
function showEnd(won) {
  screen = 'end'; scene = won ? 'title' : 'boss'; creatures = [];
  const mins = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  app.innerHTML = `<div class="screen">
    <div style="font-size:80px;filter:drop-shadow(0 0 32px rgba(255,170,70,.8))">${won ? '👑' : '🕯️'}</div>
    <h1 class="title" style="font-size:clamp(44px,7vw,84px)">${won ? 'THE SPIRE IS LIT' : 'THE LANTERN FALLS'}</h1>
    <div class="subtitle">${won
      ? 'the Ashen Warden crumbles · dawn reaches the crown · you did it, Keeper'
      : `your light gutters out on floor ${Math.min(run.floor + 1, 13)} · the spire keeps another lantern`}</div>
    <div class="endstats">
      <div><b>${scoreRun(run, won)}</b><span>Score</span></div>
      <div><b>${Math.min(run.floor + 1, 13)}</b><span>Floors</span></div>
      <div><b>${run.stats.kills}</b><span>Slain</span></div>
      <div><b>${run.deck.length}</b><span>Cards</span></div>
      <div><b>${run.relics.length}</b><span>Relics</span></div>
      <div><b>${mins}m</b><span>Time</span></div>
    </div>
    <div class="btnrow">
      <button class="bigbtn" id="againbtn">↻ &nbsp;Climb Again</button>
      <button class="ghostbtn" id="titlebtn">Title Screen</button>
    </div>
    <p class="seedline">Run seed ${run.seed} · deck: ${run.deck.map(cardName).join(', ')}</p>
  </div>`;
  document.getElementById('againbtn').onclick = () => { sfx.power(); beginRun(); };
  document.getElementById('titlebtn').onclick = () => { sfx.click(); showTitle(); };
}

/* ---------------- keyboard ---------------- */
function onKey(e) {
  if (e.key === 'm' || e.key === 'M') { toggleMute(); return; }
  if (e.key === 'Escape') { hideModal(); if (selected >= 0) { selected = -1; renderBattle(); } return; }
  if (!modal.hidden) return;
  if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { initAudio(); beginRun(); return; }
  if (screen !== 'battle' || busy || !battle || battle.over) return;
  if (e.key === 'd' || e.key === 'D') { showDeck(); return; }
  if (e.key === ' ' || e.key === 'e' || e.key === 'E') { e.preventDefault(); endTurn(); return; }
  const num = Number(e.key);
  if (num >= 1 && num <= battle.hand.length) {
    const el = app.querySelector(`[data-hand="${num - 1}"]`);
    onCardClick(num - 1, el);
  }
}

/* ---------------- screenshot staging (?shot=battle|map|reward|title) ---------------- */
export function stageShot(name) {
  if (name === 'title') { showTitle(); return; }
  run = newRun(20261213);
  run.hp = 54; run.gold = 186; run.floor = 6;
  run.deck.push(cardInst('cleave'), cardInst('brand', true), cardInst('innerflame'),
    cardInst('whirlwind'), cardInst('sidestep'), cardInst('execution'), cardInst('fortify', true));
  for (const id of ['lantern', 'whetstone', 'boots']) gainRelic(run, id);
  run.potions = ['blast', 'heal'];
  if (name === 'map') {
    // a believable mid-run trail up the spire
    let node = run.map[0][1];
    run.visited = [node.id];
    for (let i = 0; i < 6; i++) {
      const nextId = [...node.children].sort((a, b) =>
        Math.abs(findNode(run, a).x - node.x) - Math.abs(findNode(run, b).x - node.x))[0];
      node = findNode(run, nextId);
      run.visited.push(node.id);
    }
    run.pos = node.id; run.floor = node.row;
    showMap('Floor 7 of 13 — the Warden stirs above. Choose the next room.');
    return;
  }
  if (name === 'reward') {
    reward = {
      gold: 47, picked: false, relic: 'phoenixegg', potion: 'might',
      choices: [cardInst('cinderstorm'), cardInst('adrenaline'), cardInst('colossus')],
    };
    gainRelic(run, 'phoenixegg');
    showReward();
    return;
  }
  // battle: mid-fight against a witch and her imp, statuses flying
  battle = startBattle(run, 'battle');
  battle.enemies = [];
  const mk = (key, hp, maxHp, extra) => Object.assign({
    key, name: key === 'witch' ? 'Ember Witch' : 'Cinder Imp', kind: key, elite: false, boss: false,
    hp, maxHp, block: 0, str: 0, dex: 0, vuln: 0, weak: 0, burn: 0, thorns: 0,
    intent: { type: 'atk', amount: 9, hits: 1 }, counted: false,
  }, extra);
  battle.enemies = [
    mk('witch', 31, 44, { burn: 3, vuln: 2, intent: { type: 'atk', amount: 6, hits: 2 } }),
    mk('imp', 18, 29, { weak: 1, intent: { type: 'burn', amount: 2, hits: 1 } }),
  ];
  battle.turn = 3; battle.energy = 2;
  battle.player = { block: 11, str: 2, dex: 1, vuln: 0, weak: 0, burn: 0, thorns: 0, aura: 0 };
  battle.hand = [cardInst('cleave'), cardInst('brand', true), cardInst('guard'),
    cardInst('whirlwind'), cardInst('trance')];
  battle.draw = run.deck.slice(0, 8); battle.discard = run.deck.slice(8, 12);
  battle.log = 'Turn 3 — the Witch winds up a double strike. Block, burn, or burst her down?';
  scene = 'battle';
  renderBattle();
}
