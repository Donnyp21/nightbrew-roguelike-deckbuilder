// Pure combat rules — no DOM, so a headless bot can playtest whole runs.
// Turn flow: draw 5, 3 Energy, play cards (3 of a flavour BREWS a bonus),
// end turn -> spirits act on their telegraphed intents -> repeat.
import { cardDef } from './cards.js';
import { spawnEnemy, intentOf } from './enemies.js';
import { shuffle } from './rng.js';
import { hasRelic } from './relics.js';

export function newRun(seed) {
  return { seed, hp: 80, maxHp: 80, gold: 60, deck: [], relics: [], act: 1,
    floor: 0, kills: 0, brews: 0, cardsPlayed: 0 };
}
export function startCombat(run, rng, enemyIds, actScale = 1) {
  const c = { run, rng, enemies: enemyIds.map((id) => spawnEnemy(rng, id, actScale)),
    drawPile: shuffle(rng, run.deck.map((d) => ({ ...d }))), hand: [], discard: [],
    energy: 3, maxEnergy: 3, block: 0, str: 0, weak: 0, vuln: 0, turn: 0,
    brewed: { bitter: 0, sweet: 0, smoke: 0, spice: 0 }, log: [], over: false, won: false };
  if (hasRelic(run, 'brass-filter')) c.block += 6;
  if (hasRelic(run, 'iron-kettle')) c.str += 1;
  beginPlayerTurn(c, true);
  return c;
}
export function drawCards(c, n) {
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffle(c.rng, c.discard); c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}
function beginPlayerTurn(c, first = false) {
  c.turn++;
  c.block = first ? c.block : 0;
  c.energy = c.maxEnergy + (first && hasRelic(c.run, 'first-pour') ? 1 : 0);
  c.brewed = { bitter: 0, sweet: 0, smoke: 0, spice: 0 };
  drawCards(c, 5 + (first && hasRelic(c.run, 'extra-scoop') ? 1 : 0));
}
export function damageEnemy(c, enemy, raw, events) {
  let dmg = raw;
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked; dmg -= blocked;
  enemy.hp -= dmg;
  events.push({ kind: 'hit', enemy, dmg, blocked });
  if (enemy.hp <= 0 && !enemy.dead) { enemy.dead = true; c.run.kills++; events.push({ kind: 'kill', enemy }); }
}
export function damagePlayer(c, raw, events) {
  let dmg = raw;
  if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked; dmg -= blocked;
  c.run.hp -= dmg;
  events.push({ kind: 'hurt', dmg, blocked });
}
function brew(c, flavour, events) {
  c.run.brews++;
  events.push({ kind: 'brew', flavour });
  if (flavour === 'bitter') {
    const d = 6 + (hasRelic(c.run, 'ember-charm') ? 3 : 0);
    for (const e of c.enemies.filter((x) => !x.dead)) damageEnemy(c, e, d, events);
  } else if (flavour === 'sweet') {
    const h = 5 + (hasRelic(c.run, 'sugar-cube') ? 3 : 0);
    c.run.hp = Math.min(c.run.maxHp, c.run.hp + h); events.push({ kind: 'heal', v: h });
  } else if (flavour === 'smoke') {
    c.block += 10 + (hasRelic(c.run, 'thick-foam') ? 5 : 0);
  } else {
    c.energy += 1; drawCards(c, 1 + (hasRelic(c.run, 'chili-string') ? 1 : 0));
  }
}
export function canPlay(c, handIdx) {
  const inst = c.hand[handIdx];
  return !!inst && !c.over && cardDef(inst).cost <= c.energy;
}
export function playCard(c, handIdx, targetIdx = 0) {
  const events = [];
  if (!canPlay(c, handIdx)) return events;
  const [inst] = c.hand.splice(handIdx, 1);
  const def = cardDef(inst);
  c.energy -= def.cost; c.run.cardsPlayed++;
  const alive = c.enemies.filter((e) => !e.dead);
  const targets = def.all ? alive : [alive[Math.min(targetIdx, alive.length - 1)]].filter(Boolean);
  if (def.dmg) for (const t of targets) for (let h = 0; h < (def.hits || 1); h++)
    damageEnemy(c, t, def.dmg + c.str, events);
  if (def.block) { c.block += def.block; events.push({ kind: 'block', v: def.block }); }
  if (def.heal) { c.run.hp = Math.min(c.run.maxHp, c.run.hp + def.heal); events.push({ kind: 'heal', v: def.heal }); }
  for (const t of targets) {
    if (def.vuln) t.vuln += def.vuln;
    if (def.weak) t.weak += def.weak;
    if (def.sour) t.sour += def.sour;
  }
  if (def.str) c.str += def.str;
  if (def.energy) c.energy += def.energy;
  if (def.draw) drawCards(c, def.draw);
  c.discard.push(inst);
  events.push({ kind: 'play', def });
  c.brewed[def.flavour]++;
  if (c.brewed[def.flavour] % 3 === 0) brew(c, def.flavour, events);
  checkOver(c, events);
  return events;
}
export function endTurn(c) {
  const events = [];
  if (c.over) return events;
  c.discard.push(...c.hand); c.hand = [];
  for (const e of c.enemies) {
    if (e.dead) continue;
    if (e.sour > 0) { e.hp -= e.sour; events.push({ kind: 'sour', enemy: e, dmg: e.sour }); e.sour--; }
    if (e.hp <= 0) { e.dead = true; c.run.kills++; events.push({ kind: 'kill', enemy: e }); continue; }
    e.block = 0;
    const i = intentOf(e);
    if (i.t === 'atk') for (let h = 0; h < (i.hits || 1); h++)
      damagePlayer(c, Math.max(0, Math.floor((i.v + e.str) * (e.weak > 0 ? 0.75 : 1))), events);
    else if (i.t === 'block') e.block += i.v;
    else if (i.t === 'buff') e.str += i.v;
    else if (i.kind === 'weak') c.weak += i.v;
    else c.vuln += i.v;
    e.turn++;
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
    events.push({ kind: 'enemyAct', enemy: e });
  }
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
  checkOver(c, events);
  if (!c.over) beginPlayerTurn(c);
  return events;
}
function checkOver(c, events) {
  if (c.run.hp <= 0) { c.over = true; c.won = false; events.push({ kind: 'defeat' }); }
  else if (c.enemies.every((e) => e.dead)) { c.over = true; c.won = true; events.push({ kind: 'victory' }); }
}
export function incomingDamage(c) {
  return c.enemies.filter((e) => !e.dead).reduce((sum, e) => {
    const i = intentOf(e);
    return i.t === 'atk' ? sum + Math.max(0, Math.floor((i.v + e.str) * (e.weak > 0 ? 0.75 : 1))) * (i.hits || 1) : sum;
  }, 0);
}
