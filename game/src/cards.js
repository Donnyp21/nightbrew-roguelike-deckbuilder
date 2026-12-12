// The 36 ingredient cards. Every card has a flavour; playing 3 cards of one
// flavour in a turn BREWS it: Bitter +6 damage to all, Sweet heal 5,
// Smoke +10 Block, Spice +1 Energy and draw 1. Upgraded cards (+) hit harder.
export const FLAVOURS = {
  bitter: { label: 'Bitter', icon: '☕', color: '#b5763a', brew: 'Brew: 6 damage to ALL spirits' },
  sweet: { label: 'Sweet', icon: '🍯', color: '#e0a83c', brew: 'Brew: heal 5 HP' },
  smoke: { label: 'Smoke', icon: '🌫', color: '#7fa6a3', brew: 'Brew: gain 10 Block' },
  spice: { label: 'Spice', icon: '🌶', color: '#d95f43', brew: 'Brew: +1 Energy, draw 1' },
};

// f=flavour, c=cost, dmg/block/draw/energy/heal, vuln/weak/sour(status), str=strength, all=hits everyone
const C = (id, name, f, c, o = {}) => ({ id, name, flavour: f, cost: c, type: o.dmg ? 'attack' : 'skill', rarity: o.rarity || 'common', ...o });
export const CARDS = [
  C('espresso-shot', 'Espresso Shot', 'bitter', 1, { dmg: 7 }),
  C('double-shot', 'Double Shot', 'bitter', 1, { dmg: 4, hits: 2, rarity: 'uncommon' }),
  C('cold-brew', 'Cold Brew', 'bitter', 1, { dmg: 5, draw: 1 }),
  C('kopi-tubruk', 'Kopi Tubruk', 'bitter', 2, { dmg: 13 }),
  C('bitter-grounds', 'Bitter Grounds', 'bitter', 1, { dmg: 4, vuln: 2 }),
  C('robusta-roar', 'Robusta Roar', 'bitter', 2, { dmg: 8, all: true, rarity: 'uncommon' }),
  C('midnight-roast', 'Midnight Roast', 'bitter', 0, { dmg: 3 }),
  C('crema-cannon', 'Crema Cannon', 'bitter', 3, { dmg: 22, rarity: 'rare' }),
  C('second-extraction', 'Second Extraction', 'bitter', 1, { dmg: 6, energy: 1, rarity: 'uncommon' }),
  C('honey-drizzle', 'Honey Drizzle', 'sweet', 1, { block: 6, heal: 2 }),
  C('palm-sugar', 'Palm Sugar', 'sweet', 0, { block: 4 }),
  C('condensed-milk', 'Condensed Milk', 'sweet', 1, { block: 9 }),
  C('caramel-wall', 'Caramel Wall', 'sweet', 2, { block: 15 }),
  C('sugar-rush', 'Sugar Rush', 'sweet', 1, { energy: 2, rarity: 'uncommon' }),
  C('aren-latte', 'Aren Latte', 'sweet', 1, { block: 5, draw: 1 }),
  C('golden-syrup', 'Golden Syrup', 'sweet', 2, { heal: 7, rarity: 'rare' }),
  C('sweet-talk', 'Sweet Talk', 'sweet', 1, { weak: 2, draw: 1, rarity: 'uncommon' }),
  C('milk-foam', 'Milk Foam', 'sweet', 1, { block: 7 }),
  C('smoked-clove', 'Smoked Clove', 'smoke', 1, { dmg: 5, weak: 1 }),
  C('charcoal-filter', 'Charcoal Filter', 'smoke', 1, { block: 8 }),
  C('ash-veil', 'Ash Veil', 'smoke', 1, { block: 5, draw: 1 }),
  C('ember-spark', 'Ember Spark', 'smoke', 0, { dmg: 4 }),
  C('smoke-screen', 'Smoke Screen', 'smoke', 2, { block: 12, weak: 1, all: true, rarity: 'uncommon' }),
  C('burnt-sugar', 'Burnt Sugar', 'smoke', 1, { dmg: 8 }),
  C('kettle-steam', 'Kettle Steam', 'smoke', 1, { dmg: 3, all: true }),
  C('slow-smoke', 'Slow Smoke', 'smoke', 2, { sour: 5, rarity: 'uncommon' }),
  C('cinder-heart', 'Cinder Heart', 'smoke', 2, { str: 2, rarity: 'rare' }),
  C('chili-kick', 'Chili Kick', 'spice', 1, { dmg: 9 }),
  C('ginger-snap', 'Ginger Snap', 'spice', 1, { dmg: 6, draw: 1 }),
  C('cardamom-dash', 'Cardamom Dash', 'spice', 0, { draw: 1 }),
  C('wedang-fire', 'Wedang Fire', 'spice', 2, { dmg: 10, sour: 3, rarity: 'uncommon' }),
  C('sambal-surge', 'Sambal Surge', 'spice', 1, { dmg: 5, hits: 2, rarity: 'uncommon' }),
  C('pepper-storm', 'Pepper Storm', 'spice', 2, { dmg: 7, all: true, rarity: 'rare' }),
  C('turmeric-guard', 'Turmeric Guard', 'spice', 1, { block: 6, str: 1, rarity: 'uncommon' }),
  C('star-anise', 'Star Anise', 'spice', 1, { vuln: 2, draw: 1 }),
  C('volcano-brew', 'Volcano Brew', 'spice', 3, { dmg: 16, all: true, rarity: 'rare' }),
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const STARTER_DECK = ['espresso-shot', 'espresso-shot', 'espresso-shot', 'espresso-shot',
  'condensed-milk', 'condensed-milk', 'condensed-milk', 'condensed-milk', 'palm-sugar', 'cardamom-dash'];

export function cardInstance(id, upgraded = false) { return { id, upgraded }; }
export function cardDef(inst) {
  const base = CARD_BY_ID[inst.id];
  if (!inst.upgraded) return base;
  const up = { ...base, name: base.name + '+' };
  if (up.dmg) up.dmg += 3;
  if (up.block) up.block += 3;
  if (up.heal) up.heal += 2;
  if (up.sour) up.sour += 2;
  if (!up.dmg && !up.block && !up.heal && !up.sour) up.draw = (up.draw || 0) + 1;
  return up;
}
export function cardText(def) {
  const p = [];
  if (def.dmg) p.push(`Deal ${def.dmg}${def.hits ? '×' + def.hits : ''}${def.all ? ' to ALL' : ''}`);
  if (def.block) p.push(`Gain ${def.block} Block`);
  if (def.heal) p.push(`Heal ${def.heal}`);
  if (def.vuln) p.push(`Apply ${def.vuln} Vulnerable`);
  if (def.weak) p.push(`Apply ${def.weak} Weak`);
  if (def.sour) p.push(`Apply ${def.sour} Sour`);
  if (def.str) p.push(`Gain ${def.str} Strength`);
  if (def.energy) p.push(`+${def.energy} Energy`);
  if (def.draw) p.push(`Draw ${def.draw}`);
  return p.join('. ') + '.';
}
export function draftPool(rng, n = 3) {
  const weights = { common: 60, uncommon: 32, rare: 8 };
  const out = [];
  while (out.length < n) {
    let roll = rng() * 100, rarity = 'common';
    for (const [r, w] of Object.entries(weights)) { if (roll < w) { rarity = r; break; } roll -= w; }
    const pool = CARDS.filter((c) => c.rarity === rarity && !out.includes(c.id));
    if (pool.length) out.push(pool[Math.floor(rng() * pool.length)].id);
  }
  return out;
}
