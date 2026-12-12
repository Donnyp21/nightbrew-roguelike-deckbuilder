// NIGHTBREW: you are the night barista of a flooded kopitiam. Climb 3 floors
// of restless spirits; every card is an ingredient, and 3 of a flavour brews.
// Screens: title -> map -> combat -> draft/rest/shop/event -> boss -> dawn.
import { makeRng, pick, randInt } from './rng.js';
import { STARTER_DECK, cardInstance, draftPool, FLAVOURS } from './cards.js';
import { encounterFor } from './enemies.js';
import { RELIC_BY_ID, randomRelic, hasRelic } from './relics.js';
import { newRun, startCombat, playCard, endTurn, incomingDamage, canPlay } from './combat.js';
import { generateActMap, reachableFrom, ACT_NAMES, EVENTS } from './map-gen.js';
import { topBar, cardHtml, enemyHtml, brewBar, mapHtml, esc } from './render.js';
import { sfx, toggleMute } from './audio.js';
import { startParticles, burst } from './particles.js';
import { bindKeys } from './input.js';

const app = document.getElementById('app');
startParticles(document.getElementById('steam'));
const params = new URLSearchParams(location.search);
let S = null; // { run, rng, map, currentId, done:[], screen, combat, target, log, reward... }

function freshRun(seed) {
  const rng = makeRng(seed);
  const run = newRun(seed);
  run.deck = STARTER_DECK.map((id) => cardInstance(id));
  S = { run, rng, map: generateActMap(rng, 1), currentId: null, done: [],
    screen: 'map', combat: null, target: 0, log: '', pendingNode: null };
}
function gainRelic() {
  const id = randomRelic(S.rng, S.run);
  if (!id) return null;
  S.run.relics.push(id);
  if (id === 'big-pot') { S.run.maxHp += 12; S.run.hp += 12; }
  return `Gained charm: ${RELIC_BY_ID[id].icon} ${RELIC_BY_ID[id].name} — ${RELIC_BY_ID[id].text}`;
}

// ---------- screens ----------
function showTitle() {
  S = null;
  app.innerHTML = `<div class="center">
    <div style="font-size:64px">☕🌊👑</div><h1 class="logo">NIGHTBREW</h1>
    <p class="tagline">The kopitiam flooded at midnight and its spirits woke thirsty.
    You are the night barista: climb <em>3 flooded floors</em>, draft a deck of
    <em>36 ingredient cards</em>, and <em>brew 3 of a flavour</em> to make the pot boil over —
    then face <em>THE KOPI KING</em>, who never paid his tab.</p>
    <p class="tagline" style="font-size:18px">☕ Bitter brew: 6 dmg to all · 🍯 Sweet: heal 5 ·
    🌫 Smoke: +10 Block · 🌶 Spice: +1 Energy, draw 1<br>
    12 spirits telegraph every intent · 12 charms · rest, shop &amp; event rooms · death ends the run</p>
    <button class="btn" data-act="start">▶ Start the night shift</button>
    <p>Mouse or keys: <kbd>1</kbd>–<kbd>9</kbd> play card · <kbd>←</kbd><kbd>→</kbd> target ·
    <kbd>E</kbd> end turn · <kbd>D</kbd> deck · <kbd>M</kbd> mute · seed in the URL (?seed=42)</p></div>`;
}
function showMap() {
  S.screen = 'map';
  const open = reachableFrom(S.map, S.currentId);
  app.innerHTML = `${topBar(S.run, `<span class="pill">${ACT_NAMES[S.run.act - 1]}</span>`)}
    <div class="mapwrap"><h2 style="font-size:30px;color:#ffb347">Choose your next room — the road ends at the crown 👑</h2>
    <p style="font-size:16px;opacity:.9">⚔ fight · 💀 elite (charm) · 🔥 rest (heal/upgrade) · 🛒 shop · ❓ event — glowing rooms are reachable</p>
    ${mapHtml(S.map, S.currentId, open, S.done)}</div>`;
}
function enterNode(id) {
  const node = S.map.all.find((n) => n.id === id);
  S.currentId = id; S.done.push(id); S.run.floor++;
  sfx.click();
  if (node.kind === 'fight' || node.kind === 'elite' || node.kind === 'boss') startFight(node);
  else if (node.kind === 'rest') showRest();
  else if (node.kind === 'shop') showShop();
  else showEvent();
}
function startFight(node) {
  S.pendingNode = node;
  const ids = encounterFor(S.rng, S.run.act, node.kind);
  S.combat = startCombat(S.run, S.rng, ids, 1 + (S.run.act - 1) * 0.15);
  S.target = 0; S.screen = 'combat';
  S.log = node.kind === 'boss' ? '👑 THE KOPI KING rises from his booth. “One last cup, barista.”'
    : `Spirits stir… they will hit for ${incomingDamage(S.combat)} — plan around the intents!`;
  showCombat();
}
function showCombat() {
  const c = S.combat, run = S.run;
  const alive = c.enemies.filter((e) => !e.dead);
  app.innerHTML = `${topBar(run, `<span class="pill">${ACT_NAMES[run.act - 1]} · Turn ${c.turn}</span>`)}
  <div class="arena">
    <div class="hero"><div class="face">🧑‍🍳</div><div class="name">You, Night Barista</div>
      <div class="hpbar"><i style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></i><span>${Math.max(0, run.hp)} / ${run.maxHp} HP</span></div>
      <div class="status">${c.block ? `🛡 Block ${c.block}` : ''} ${c.str ? `· 💪 Str ${c.str}` : ''} ${c.weak ? `· 🌀 Weak ${c.weak}` : ''} ${c.vuln ? `· 🎯 Vuln ${c.vuln}` : ''}</div>
      <div class="flavor">Incoming: ${incomingDamage(c)} damage</div></div>
    <div class="enemies">${alive.map((e, i) => enemyHtml(e, i, i === S.target)).join('')}</div>
  </div>
  <div class="log">${esc(S.log)}</div>${brewBar(c)}
  <div class="handbar">
    <div class="pile"><div class="stack">🂠</div><label>DRAW ${c.drawPile.length}</label></div>
    <div class="energy"><div class="orb">${c.energy}/${c.maxEnergy}</div><label>ENERGY ⚡</label></div>
    <div class="hand">${c.hand.map((inst, i) => cardHtml(inst, { idx: i, key: i + 1, unplayable: !canPlay(c, i) })).join('')}</div>
    <div class="pile"><div class="stack">♻</div><label>DISCARD ${c.discard.length}</label></div>
    <button class="btn" data-act="end">End turn ⏭<br><small style="font-size:13px">spirits act (E)</small></button>
  </div>`;
}
function floatText(text, x, y, color = '#ffdf8a') {
  const el = document.createElement('div');
  el.className = 'floatnum'; el.textContent = text; el.style.color = color;
  el.style.left = x + 'px'; el.style.top = y + 'px'; document.body.appendChild(el);
  el.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-74px)', opacity: 0 }],
    { duration: 950, easing: 'ease-out' }).onfinish = () => el.remove();
}
function narrate(events) {
  const bits = [];
  for (const e of events) {
    if (e.kind === 'hit' && e.dmg) bits.push(`${e.enemy.name} −${e.dmg} HP`);
    if (e.kind === 'kill') bits.push(`💨 ${e.enemy.name} dissolves!`);
    if (e.kind === 'hurt' && e.dmg) bits.push(`You take ${e.dmg}`);
    if (e.kind === 'brew') bits.push(`${FLAVOURS[e.flavour].icon} ${FLAVOURS[e.flavour].label.toUpperCase()} BREWED!`);
    if (e.kind === 'heal') bits.push(`+${e.v} HP`);
  }
  return bits.join(' · ');
}
function afterCombatEvents(events) {
  const c = S.combat;
  if (events.some((e) => e.kind === 'brew')) { sfx.brew(); burst(innerWidth / 2, innerHeight - 240); }
  else if (events.some((e) => e.kind === 'hurt' && e.dmg)) sfx.hurt();
  else if (events.some((e) => e.kind === 'hit')) sfx.hit();
  const alive = c.enemies.filter((e) => !e.dead);
  if (S.target >= alive.length) S.target = Math.max(0, alive.length - 1);
  S.log = narrate(events) || S.log;
  if (c.over && !c.won) return showDeath();
  if (c.over && c.won) return showReward();
  showCombat();
  document.querySelectorAll('.enemy').forEach((el, i) => {
    const hit = events.find((e) => e.kind === 'hit' && e.enemy === alive[i] && e.dmg);
    if (hit) { const r = el.getBoundingClientRect(); floatText('−' + hit.dmg, r.left + r.width / 2 - 18, r.top + 40);
      el.classList.add('shake'); }
  });
  const brewEv = events.find((e) => e.kind === 'brew');
  if (brewEv) {
    const b = document.createElement('div'); b.className = 'brewbanner';
    b.textContent = `${FLAVOURS[brewEv.flavour].icon} ${FLAVOURS[brewEv.flavour].label.toUpperCase()} BREWED!`;
    document.body.appendChild(b);
    b.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1.08)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%,-64%) scale(1)', opacity: 0 }], { duration: 1150, easing: 'ease-out' })
      .onfinish = () => b.remove();
  }
}
function showReward() {
  const node = S.pendingNode, run = S.run;
  if (hasRelic(run, 'warm-mug')) run.hp = Math.min(run.maxHp, run.hp + 3);
  if (node.kind === 'elite') run.hp = Math.min(run.maxHp, run.hp + 6); // floor guardian drops a restorative brew
  let gold = node.kind === 'boss' ? 0 : randInt(S.rng, 14, 26) + (node.kind === 'elite' ? 30 : 0);
  if (hasRelic(run, 'tip-jar')) gold = Math.round(gold * 1.25);
  run.gold += gold;
  const relicMsg = (node.kind === 'elite' || node.kind === 'boss') ? gainRelic() : null;
  if (node.kind === 'boss') return showWin();
  S.screen = 'reward';
  const choices = draftPool(S.rng, hasRelic(run, 'lucky-spoon') ? 4 : 3);
  S.rewardChoices = choices;
  app.innerHTML = `${topBar(run)}<div class="center">
    <div class="panel"><h2>☕ Spirits served!</h2>
    <p>+${gold} gold${relicMsg ? '<br>' + esc(relicMsg) : ''}<br>Draft <b>1 ingredient</b> into your deck (${run.deck.length} cards) — or skip to keep it lean.</p></div>
    <div class="choices">${choices.map((id, i) => cardHtml(cardInstance(id), { pick: i })).join('')}</div>
    <button class="btn ghost" data-act="skip">Skip draft →</button></div>`;
  sfx.coin();
}
function advanceAfterRoom() {
  const node = S.map.all.find((n) => n.id === S.currentId);
  if (node && node.row === 5 && S.run.act < 3) {
    S.run.act++; S.map = generateActMap(S.rng, S.run.act); S.currentId = null; S.done = [];
    S.run.hp = Math.min(S.run.maxHp, S.run.hp + 16);
  }
  showMap();
}
function showRest() {
  S.screen = 'rest';
  app.innerHTML = `${topBar(S.run)}<div class="center"><div class="panel">
    <h2>🔥 The Dry Corner</h2><p>A brazier, a stool, five dry minutes. Choose one:</p></div>
    <div class="choices">
      <button class="btn" data-act="rest-heal">😴 Rest — heal ${Math.round(S.run.maxHp * 0.35)} HP</button>
      <button class="btn" data-act="rest-upgrade">🔨 Upgrade a card (+)</button>
    </div></div>`;
}
function showUpgrade(pickMode, back) {
  S.screen = 'upgrade'; S.upgradeBack = back;
  app.innerHTML = `${topBar(S.run)}<div class="center">
    <h2 style="font-size:32px;color:#ffb347">${pickMode === 'remove' ? 'Remove a card from your deck' : 'Upgrade a card (stronger forever)'}</h2>
    <div class="deckgrid">${S.run.deck.map((inst, i) =>
      cardHtml(inst, { pick: inst.upgraded && pickMode !== 'remove' ? undefined : i })).join('')}</div>
    <button class="btn ghost" data-act="back">← Back</button></div>`;
  S.pickMode = pickMode;
}
function showShop() {
  S.screen = 'shop';
  if (!S.shop) S.shop = { cards: draftPool(S.rng, 3).map((id) => ({ id, price: randInt(S.rng, 45, 85), sold: false })),
    relic: randomRelic(S.rng, S.run), relicPrice: 150, removePrice: 75 };
  const sh = S.shop;
  app.innerHTML = `${topBar(S.run)}<div class="center">
    <div class="panel"><h2>🛒 Mama Lim's Night Stall</h2><p>“Cash only, darling. The flood took the card reader.” You have 🪙 ${S.run.gold}.</p></div>
    <div class="choices">${sh.cards.map((c, i) => `<div class="shopitem">${cardHtml(cardInstance(c.id))}
      <span class="price">🪙 ${c.price}</span>
      <button class="btn small" data-buy="${i}" ${c.sold || S.run.gold < c.price ? 'disabled style="opacity:.4"' : ''}>${c.sold ? 'Sold' : 'Buy'}</button></div>`).join('')}
      ${sh.relic ? `<div class="shopitem"><div class="panel" style="padding:16px"><div style="font-size:52px">${RELIC_BY_ID[sh.relic].icon}</div>
        <b>${RELIC_BY_ID[sh.relic].name}</b><p style="font-size:15px">${RELIC_BY_ID[sh.relic].text}</p></div>
        <span class="price">🪙 ${sh.relicPrice}</span>
        <button class="btn small" data-act="buy-relic" ${S.run.gold < sh.relicPrice ? 'disabled style="opacity:.4"' : ''}>Buy charm</button></div>` : ''}
    </div>
    <div class="choices">
      <button class="btn small ghost" data-act="shop-remove" ${S.run.gold < sh.removePrice ? 'disabled style="opacity:.4"' : ''}>✂ Remove a card — 🪙 ${sh.removePrice}</button>
      <button class="btn" data-act="leave">Leave stall →</button></div></div>`;
}
function showEvent() {
  S.screen = 'event';
  S.event = pick(S.rng, EVENTS);
  app.innerHTML = `${topBar(S.run)}<div class="center"><div class="panel">
    <h2>❓ ${esc(S.event.title)}</h2><p>${esc(S.event.text)}</p></div>
    <div class="choices">${S.event.choices.map((c, i) =>
      `<button class="btn" data-event="${i}">${esc(c.label)}</button>`).join('')}</div></div>`;
}
function statsLine() {
  const r = S.run;
  return `Seed ${r.seed} · Floors climbed ${r.act} · Rooms ${r.floor} · Spirits served ${r.kills} · Brews ${r.brews} · Cards played ${r.cardsPlayed} · Deck ${r.deck.length} · Charms ${r.relics.length}`;
}
function showWin() {
  S.screen = 'win'; sfx.win();
  app.innerHTML = `<div class="center"><div style="font-size:84px">🌅☕👑</div>
    <h1 class="logo" style="font-size:64px">DAWN BREAKS</h1>
    <p class="tagline">The Kopi King pays his tab at last — in exact change and one sincere apology.
    The flood drains, the kettle cools, and your shift ends.</p>
    <p class="pill" style="font-size:17px">${statsLine()}</p>
    <button class="btn" data-act="again">▶ New run (new seed)</button></div>`;
}
function showDeath() {
  S.screen = 'death'; sfx.lose();
  app.innerHTML = `<div class="center"><div style="font-size:84px">🫗💀</div>
    <h1 class="logo" style="font-size:64px;color:#c73e2e">LAST ORDERS</h1>
    <p class="tagline">The pot goes cold on ${ACT_NAMES[S.run.act - 1]}. The spirits keep your apron as a souvenir.</p>
    <p class="pill" style="font-size:17px">${statsLine()}</p>
    <button class="btn" data-act="again">▶ New run (new seed)</button>
    <button class="btn ghost" data-act="retry">↻ Retry seed ${S.run.seed}</button></div>`;
}
function showDeck() {
  if (!S) return;
  S.prevScreen = S.screen; S.screen = 'deck';
  const counts = {};
  for (const d of S.run.deck) counts[d.id + (d.upgraded ? '+' : '')] = (counts[d.id + (d.upgraded ? '+' : '')] || 0) + 1;
  app.innerHTML = `${topBar(S.run)}<div class="center">
    <h2 style="font-size:32px;color:#ffb347">Your deck — ${S.run.deck.length} ingredient cards</h2>
    <div class="deckgrid">${S.run.deck.map((inst) => cardHtml(inst)).join('')}</div>
    <button class="btn" data-act="back">← Back</button></div>`;
}

// ---------- actions ----------
function doPlay(idx) {
  if (!S || S.screen !== 'combat') return;
  const events = playCard(S.combat, idx, S.target);
  if (events.length) { sfx.play(); afterCombatEvents(events); }
}
function doEndTurn() {
  if (!S || S.screen !== 'combat') return;
  sfx.click(); afterCombatEvents(endTurn(S.combat));
}
app.addEventListener('click', (ev) => {
  const card = ev.target.closest('[data-card]');
  const enemy = ev.target.closest('[data-enemy]');
  const node = ev.target.closest('[data-node]');
  const pickEl = ev.target.closest('[data-pick]');
  const buy = ev.target.closest('[data-buy]');
  const evt = ev.target.closest('[data-event]');
  const act = ev.target.closest('[data-act]')?.dataset.act;
  if (card) return doPlay(Number(card.dataset.card));
  if (enemy) { S.target = Number(enemy.dataset.enemy); sfx.click(); return showCombat(); }
  if (node) return enterNode(node.dataset.node);
  if (buy) {
    const c = S.shop.cards[Number(buy.dataset.buy)];
    if (!c.sold && S.run.gold >= c.price) { S.run.gold -= c.price; c.sold = true;
      S.run.deck.push(cardInstance(c.id)); sfx.coin(); showShop(); }
    return;
  }
  if (evt) {
    const msg = S.event.choices[Number(evt.dataset.event)].apply(S.run, { gainRelic });
    if (S.run.hp <= 0) return showDeath();
    app.innerHTML = `${topBar(S.run)}<div class="center"><div class="panel">
      <h2>❓ ${esc(S.event.title)}</h2><p>${esc(msg)}</p></div>
      <button class="btn" data-act="leave">Continue →</button></div>`;
    S.screen = 'event-done'; return;
  }
  if (pickEl) {
    const i = Number(pickEl.dataset.pick);
    if (S.screen === 'reward') { S.run.deck.push(cardInstance(S.rewardChoices[i])); sfx.coin(); return advanceAfterRoom(); }
    if (S.screen === 'upgrade') {
      if (S.pickMode === 'remove') { S.run.deck.splice(i, 1); S.run.gold -= S.shop.removePrice; S.shop = null; }
      else S.run.deck[i].upgraded = true;
      sfx.brew(); return S.upgradeBack === 'shop' ? showShop() : advanceAfterRoom();
    }
    return;
  }
  if (!act) return;
  if (act === 'start') { freshRun(Number(params.get('seed')) || Math.floor(Math.random() * 1e9)); showMap(); }
  else if (act === 'again') { freshRun(Math.floor(Math.random() * 1e9)); showMap(); }
  else if (act === 'retry') { const seed = S.run.seed; freshRun(seed); showMap(); }
  else if (act === 'end') doEndTurn();
  else if (act === 'skip') advanceAfterRoom();
  else if (act === 'rest-heal') { S.run.hp = Math.min(S.run.maxHp, S.run.hp + Math.round(S.run.maxHp * 0.35)); sfx.brew(); advanceAfterRoom(); }
  else if (act === 'rest-upgrade') showUpgrade('upgrade', 'rest');
  else if (act === 'shop-remove') showUpgrade('remove', 'shop');
  else if (act === 'buy-relic') { S.run.gold -= S.shop.relicPrice; S.run.relics.push(S.shop.relic);
    if (S.shop.relic === 'big-pot') { S.run.maxHp += 12; S.run.hp += 12; } S.shop.relic = null; sfx.coin(); showShop(); }
  else if (act === 'leave') { S.shop = null; advanceAfterRoom(); }
  else if (act === 'deck') showDeck();
  else if (act === 'mute') toggleMute();
  else if (act === 'back') {
    if (S.screen === 'upgrade' && S.upgradeBack === 'shop') showShop();
    else if (S.screen === 'upgrade') showRest();
    else if (S.prevScreen === 'combat') { S.screen = 'combat'; showCombat(); }
    else showMap();
  }
});
bindKeys((k) => {
  if (k.type === 'card') doPlay(k.idx);
  else if (k.type === 'endTurn') { if (S?.screen === 'combat') doEndTurn(); }
  else if (k.type === 'target' && S?.screen === 'combat') {
    const n = S.combat.enemies.filter((e) => !e.dead).length;
    S.target = (S.target + k.dir + n) % n; showCombat();
  }
  else if (k.type === 'deck') showDeck();
  else if (k.type === 'mute') toggleMute();
  else if (k.type === 'restart' && S) { freshRun(Math.floor(Math.random() * 1e9)); showMap(); }
});

// ---------- deterministic screenshot states (real renders of the game) ----------
const shot = params.get('shot');
if (shot) {
  freshRun(20261212);
  if (shot === 'title') showTitle();
  else if (shot === 'map') { S.run.act = 3; S.map = generateActMap(S.rng, 3); S.run.relics = ['brass-filter', 'warm-mug']; S.run.deck.push(cardInstance('kopi-tubruk'), cardInstance('chili-kick', true)); showMap(); }
  else if (shot === 'cover' || shot === 'boss') {
    S.run.act = shot === 'boss' ? 3 : 2;
    S.run.relics = ['brass-filter', 'ember-charm', 'warm-mug'];
    S.run.deck.push(cardInstance('kopi-tubruk'), cardInstance('robusta-roar'), cardInstance('honey-drizzle'), cardInstance('chili-kick', true), cardInstance('smoke-screen'));
    S.run.hp = shot === 'boss' ? 54 : 61; S.run.gold = 137;
    const node = { kind: shot === 'boss' ? 'boss' : 'elite', row: 5 };
    S.pendingNode = node;
    S.combat = startCombat(S.run, S.rng, shot === 'boss' ? ['kopi-king'] : ['steam-wraith', 'bitter-monk'], 1.18);
    S.combat.hand = ['kopi-tubruk', 'espresso-shot', 'condensed-milk', 'chili-kick', 'honey-drizzle']
      .map((id, i) => cardInstance(id, i === 3));
    S.combat.energy = 3; S.combat.block = 9; S.combat.brewed = { bitter: 2, sweet: 1, smoke: 0, spice: 2 };
    S.combat.enemies[0].hp = Math.round(S.combat.enemies[0].maxHp * 0.62);
    S.combat.enemies.forEach((e) => { const atk = e.pattern.findIndex((p) => p.t === 'atk' && !p.hits); e.turn = atk >= 0 ? atk : 0; });
    S.screen = 'combat';
    S.log = shot === 'boss' ? '👑 THE KOPI KING: “One last cup, barista.” Brew 3 Bitter to boil him over!'
      : '⚔ Elite spirits! Intents show exact damage — block the 12, race the wraith. One more Bitter card BREWS!';
    showCombat();
  } else if (shot === 'draft') {
    S.run.relics = ['lucky-spoon', 'tip-jar']; S.run.gold = 164;
    S.pendingNode = { kind: 'fight', row: 2 };
    S.screen = 'reward'; S.rewardChoices = ['crema-cannon', 'pepper-storm', 'golden-syrup', 'sambal-surge'];
    app.innerHTML = `${topBar(S.run)}<div class="center">
      <div class="panel"><h2>☕ Spirits served!</h2><p>+24 gold · Draft <b>1 ingredient</b> into your deck (${S.run.deck.length} cards) — Lucky Spoon offers 4. Keep flavours brewing!</p></div>
      <div class="choices">${S.rewardChoices.map((id, i) => cardHtml(cardInstance(id), { pick: i })).join('')}</div>
      <button class="btn ghost" data-act="skip">Skip draft →</button></div>`;
  } else showTitle();
} else showTitle();
