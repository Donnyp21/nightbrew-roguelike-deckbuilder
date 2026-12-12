// Branching room map: 3 flooded floors, 6 rows each, boss crowns floor 3.
// Node kinds: fight ⚔, elite 💀, rest 🔥, shop 🛒, event ❓, boss 👑.
import { pick } from './rng.js';

export const NODE_ICON = { fight: '⚔', elite: '💀', rest: '🔥', shop: '🛒', event: '❓', boss: '👑', start: '☕' };
export const ACT_NAMES = ['Floor 1 · The Flooded Counter', 'Floor 2 · Steam & Stale Buns', 'Floor 3 · The King\u2019s Booth'];
const ROW_KINDS = [
  ['fight', 'fight', 'event'],
  ['fight', 'shop', 'fight'],
  ['elite', 'fight', 'rest'],
  ['fight', 'event', 'elite'],
  ['rest', 'shop', 'fight'],
];

export function generateActMap(rng, act) {
  const rows = [];
  for (let r = 0; r < 5; r++) {
    const kinds = [...ROW_KINDS[r]];
    // shuffle kinds across the row so paths differ per seed
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    rows.push(kinds.map((kind, col) => ({ id: `${act}-${r}-${col}`, act, row: r, col, kind, next: [] })));
  }
  const boss = { id: `${act}-boss`, act, row: 5, col: 1, kind: act === 3 ? 'boss' : 'elite', next: [] };
  if (act < 3) boss.kind = 'elite'; // floor guardian; the true King waits on floor 3
  for (let r = 0; r < 5; r++) for (const node of rows[r]) {
    const targets = r === 4 ? [boss] : rows[r + 1].filter((n) => Math.abs(n.col - node.col) <= 1);
    node.next = targets.filter(() => rng() < 0.85).map((n) => n.id);
    if (!node.next.length) node.next = [pick(rng, targets).id];
  }
  // guarantee every node is reachable from below
  for (let r = 1; r < 5; r++) for (const node of rows[r])
    if (!rows[r - 1].some((p) => p.next.includes(node.id)))
      rows[r - 1][node.col].next.push(node.id);
  return { rows, boss, all: [...rows.flat(), boss] };
}
export function reachableFrom(map, currentId) {
  if (!currentId) return map.rows[0].map((n) => n.id);
  const cur = map.all.find((n) => n.id === currentId);
  return cur ? cur.next : [];
}
export const EVENTS = [
  { title: 'The Singing Kettle', text: 'A kettle hums your grandmother\u2019s song. Steam curls into a question mark.',
    choices: [
      { label: 'Drink deep (+10 HP)', apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 10); return 'Warmth spreads. +10 HP.'; } },
      { label: 'Bottle the steam (+45 gold)', apply: (run) => { run.gold += 45; return 'A collector pays well for haunted steam. +45 gold.'; } },
    ] },
  { title: 'A Regular\u2019s Ghost', text: '“Same as always,” sighs the ghost, sliding an empty cup across the flooded counter.',
    choices: [
      { label: 'Serve him (−6 HP, gain a charm)', apply: (run, ctx) => { run.hp -= 6; return ctx.gainRelic() || 'He nods, satisfied, and fades.'; } },
      { label: '“We\u2019re closed.” (+30 gold tip anyway)', apply: (run) => { run.gold += 30; return 'He tips out of habit. +30 gold.'; } },
    ] },
  { title: 'The Locked Pantry', text: 'Something sweet rattles behind the pantry door. The lock is rusted; your shoulder is not.',
    choices: [
      { label: 'Shoulder it open (−8 HP, +70 gold)', apply: (run) => { run.hp -= 8; run.gold += 70; return 'Jars of palm sugar! +70 gold, sore shoulder.'; } },
      { label: 'Knock politely (heal 6)', apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 6); return 'It knocks back, gently. Heal 6.'; } },
    ] },
];
