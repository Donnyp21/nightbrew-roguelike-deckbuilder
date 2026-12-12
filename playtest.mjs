// Headless greedy-bot playtest: full runs across seeds. Proves the game is
// beatable but not trivial, and no combat soft-locks (turn cap).
import { makeRng, pick } from './game/src/rng.js';
import { STARTER_DECK, cardInstance, cardDef, draftPool } from './game/src/cards.js';
import { encounterFor } from './game/src/enemies.js';
import { newRun, startCombat, playCard, endTurn, incomingDamage, canPlay } from './game/src/combat.js';
import { generateActMap, reachableFrom, EVENTS } from './game/src/map-gen.js';
import { randomRelic, hasRelic } from './game/src/relics.js';

function botCombat(c) {
  let turns = 0;
  while (!c.over && turns++ < 60) {
    let acted = true;
    while (acted && !c.over) {
      acted = false;
      const incoming = incomingDamage(c) - c.block;
      let best = -1, bestScore = -1;
      c.hand.forEach((inst, i) => {
        if (!canPlay(c, i)) return;
        const d = cardDef(inst);
        let score = (d.dmg || 0) * (d.hits || 1) * (d.all ? 1.6 : 1) + (d.draw || 0) * 3
          + (d.energy || 0) * 4 + (d.str || 0) * 6 + (d.sour || 0) * 1.5
          + (d.vuln || 0) * 3 + (d.weak || 0) * 3 + (d.heal || 0);
        if (incoming > 4) score += (d.block || 0) * 1.4; else score += (d.block || 0) * 0.3;
        if (c.brewed[d.flavour] % 3 === 2) score += 9; // finish the brew
        score -= d.cost * 0.5;
        if (score > bestScore) { bestScore = score; best = i; }
      });
      if (best >= 0 && bestScore > 0) {
        const alive = c.enemies.filter((e) => !e.dead);
        const target = alive.indexOf(alive.reduce((a, b) => (a.hp < b.hp ? a : b)));
        playCard(c, best, target); acted = true;
      }
    }
    if (!c.over) endTurn(c);
  }
  return turns;
}
function botRun(seed) {
  const rng = makeRng(seed);
  const run = newRun(seed);
  run.deck = STARTER_DECK.map((id) => cardInstance(id));
  for (let act = 1; act <= 3; act++) {
    run.act = act;
    const map = generateActMap(rng, act);
    let current = null;
    for (let step = 0; step < 8; step++) {
      const open = reachableFrom(map, current).map((id) => map.all.find((n) => n.id === id));
      if (!open.length) break;
      // greedy path: rest when hurt, elite when healthy, else first
      let node = open[0];
      if (run.hp < run.maxHp * 0.45) node = open.find((n) => n.kind === 'rest') || open.find((n) => n.kind === 'shop') || node;
      else if (run.hp > run.maxHp * 0.75) node = open.find((n) => n.kind === 'elite') || node;
      current = node.id; run.floor++;
      if (node.kind === 'fight' || node.kind === 'elite' || node.kind === 'boss') {
        const c = startCombat(run, rng, encounterFor(rng, act, node.kind), 1 + (act - 1) * 0.15);
        botCombat(c);
        if (!c.won) return { seed, result: 'dead', act, floor: run.floor, hp: run.hp };
        if (hasRelic(run, 'warm-mug')) run.hp = Math.min(run.maxHp, run.hp + 3);
        if (node.kind === 'elite') run.hp = Math.min(run.maxHp, run.hp + 6);
        run.gold += 20 + (node.kind === 'elite' ? 30 : 0);
        if (node.kind === 'elite' || node.kind === 'boss') {
          const r = randomRelic(rng, run);
          if (r) { run.relics.push(r); if (r === 'big-pot') { run.maxHp += 12; run.hp += 12; } }
        }
        if (node.kind === 'boss') return { seed, result: 'WIN', act, floor: run.floor, hp: run.hp, deck: run.deck.length, brews: run.brews };
        const choices = draftPool(rng, hasRelic(run, 'lucky-spoon') ? 4 : 3);
        const bestCard = choices.sort((a, b) => (cardDef(cardInstance(b)).dmg || 0) - (cardDef(cardInstance(a)).dmg || 0))[0];
        if (run.deck.length < 22) run.deck.push(cardInstance(bestCard));
      } else if (node.kind === 'rest') {
        if (run.hp < run.maxHp * 0.65) run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.35));
        else { const up = run.deck.find((d) => !d.upgraded); if (up) up.upgraded = true; }
      } else if (node.kind === 'shop') {
        const choices = draftPool(rng, 3);
        if (run.gold >= 60) { run.gold -= 60; run.deck.push(cardInstance(choices[0])); }
      } else {
        pick(rng, EVENTS).choices[0].apply(run, { gainRelic: () => null });
        if (run.hp <= 0) return { seed, result: 'dead-event', act, floor: run.floor };
      }
    }
    run.hp = Math.min(run.maxHp, run.hp + 16);
  }
  return { seed, result: 'unfinished', hp: run.hp };
}
let wins = 0; const N = 60; const rows = [];
for (let s = 1; s <= N; s++) { const r = botRun(s * 7919); rows.push(r); if (r.result === 'WIN') wins++; }
console.log(rows.map((r) => `seed ${r.seed}: ${r.result} act${r.act || '-'} floor${r.floor || '-'} hp${r.hp}`).join('\n'));
console.log(`BOT: ${wins}/${N} wins (${Math.round((wins / N) * 100)}%)`);
