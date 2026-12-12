// 12 restless spirits of the flooded kopitiam. Each telegraphs its intent:
// attack (with the exact number), multi-hit, block, buff, or a debuff —
// so every turn is a decision: race it, block it, or weaken it.
const E = (id, name, icon, hp, act, pattern, flavor) => ({ id, name, icon, hp, act, pattern, flavor });
export const ENEMIES = [
  E('sour-cup', 'Sour Cup', '🍵', 24, 1, [{ t: 'atk', v: 6 }, { t: 'atk', v: 7 }, { t: 'block', v: 6 }], 'Left overnight. Bitter about it.'),
  E('stale-bun', 'Stale Bun', '🥐', 30, 1, [{ t: 'atk', v: 5, hits: 2 }, { t: 'block', v: 8 }, { t: 'atk', v: 9 }], 'Hard as a doorstop, twice as rude.'),
  E('drip-ghost', 'Drip Ghost', '💧', 22, 1, [{ t: 'debuff', kind: 'weak', v: 1 }, { t: 'atk', v: 8 }, { t: 'atk', v: 6 }], 'It drips. It judges. It drips.'),
  E('sugar-ant', 'Sugar Ant Swarm', '🐜', 20, 1, [{ t: 'atk', v: 4, hits: 3 }, { t: 'atk', v: 7 }, { t: 'buff', v: 2 }], 'They found the syrup. All of it.'),
  E('cracked-pot', 'Cracked Teapot', '🫖', 38, 1, [{ t: 'atk', v: 10 }, { t: 'block', v: 10 }, { t: 'atk', v: 7, hits: 2 }], 'Still pours. Mostly on you.'),
  E('moldy-bean', 'Moldy Bean', '🫘', 34, 2, [{ t: 'debuff', kind: 'vuln', v: 1 }, { t: 'atk', v: 11 }, { t: 'atk', v: 8 }], 'Do not brew. Do not even look.'),
  E('steam-wraith', 'Steam Wraith', '👻', 36, 2, [{ t: 'atk', v: 9 }, { t: 'atk', v: 5, hits: 3 }, { t: 'block', v: 12 }], 'The kettle screamed once. It stayed.'),
  E('bitter-monk', 'Bitter Monk', '🧘', 46, 2, [{ t: 'buff', v: 3 }, { t: 'atk', v: 12 }, { t: 'block', v: 14 }], 'Meditated on decaf. Chose violence.'),
  E('flood-rat', 'Flood Rat', '🐀', 32, 2, [{ t: 'atk', v: 8, hits: 2 }, { t: 'debuff', kind: 'weak', v: 2 }, { t: 'atk', v: 13 }], 'Swims the flooded floor like it owns it.'),
  E('burnt-toast', 'Burnt Toast Titan', '🍞', 58, 3, [{ t: 'atk', v: 15 }, { t: 'block', v: 16 }, { t: 'atk', v: 9, hits: 2 }], 'Scraping it only made it angrier.'),
  E('sour-milk', 'Sour Milk Serpent', '🐍', 52, 3, [{ t: 'debuff', kind: 'vuln', v: 2 }, { t: 'atk', v: 16 }, { t: 'atk', v: 10, hits: 2 }], 'Expired in 2019. Still curdling.'),
  E('kopi-king', 'THE KOPI KING', '👑', 100, 3, [{ t: 'atk', v: 14 }, { t: 'buff', v: 3 }, { t: 'atk', v: 8, hits: 3 }, { t: 'block', v: 18 }, { t: 'atk', v: 20 }], 'First barista. Last customer. Never paid.'),
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));
export const BOSS_ID = 'kopi-king';

export function spawnEnemy(rng, id, actScale = 1) {
  const def = ENEMY_BY_ID[id];
  const hp = Math.round(def.hp * actScale * (0.92 + rng() * 0.16));
  return { id, name: def.name, icon: def.icon, flavor: def.flavor, hp, maxHp: hp,
    block: 0, str: 0, vuln: 0, weak: 0, sour: 0, pattern: def.pattern,
    turn: Math.floor(rng() * def.pattern.length) };
}
export function intentOf(enemy) { return enemy.pattern[enemy.turn % enemy.pattern.length]; }
export function intentText(enemy) {
  const i = intentOf(enemy);
  if (i.t === 'atk') {
    const per = Math.max(0, Math.floor((i.v + enemy.str) * (enemy.weak > 0 ? 0.75 : 1)));
    return `⚔ ${per}${i.hits ? '×' + i.hits : ''}`;
  }
  if (i.t === 'block') return `🛡 ${i.v}`;
  if (i.t === 'buff') return `💪 +${i.v} Str`;
  return i.kind === 'weak' ? `🌀 Weak ${i.v}` : `🎯 Vuln ${i.v}`;
}
export function encounterFor(rng, act, kind) {
  const pool = ENEMIES.filter((e) => e.act <= act && e.id !== BOSS_ID);
  const tough = ENEMIES.filter((e) => e.act === act && e.id !== BOSS_ID);
  if (kind === 'boss') return [BOSS_ID];
  if (kind === 'elite') {
    const a = tough[Math.floor(rng() * tough.length)];
    return rng() < 0.5 ? [a.id, pool[Math.floor(rng() * pool.length)].id] : [a.id];
  }
  const n = act === 1 ? (rng() < 0.45 ? 2 : 1) : (rng() < 0.7 ? 2 : 1);
  return Array.from({ length: n }, () => pool[Math.floor(rng() * pool.length)].id);
}
