// 12 charms (relics): passive rules that bend a run around them.
export const RELICS = [
  { id: 'brass-filter', name: 'Brass Filter', icon: '🧲', text: 'Start each fight with 6 Block.' },
  { id: 'first-pour', name: 'First Pour', icon: '🫗', text: '+1 Energy on turn 1 of each fight.' },
  { id: 'warm-mug', name: 'Warm Mug', icon: '☕', text: 'Heal 3 HP after every fight.' },
  { id: 'tip-jar', name: 'Tip Jar', icon: '🫙', text: 'Gain 25% more gold.' },
  { id: 'extra-scoop', name: 'Extra Scoop', icon: '🥄', text: 'Draw +1 card on turn 1.' },
  { id: 'iron-kettle', name: 'Iron Kettle', icon: '🫖', text: 'Start each fight with 1 Strength.' },
  { id: 'sugar-cube', name: 'Endless Sugar Cube', icon: '🧊', text: 'Brewing Sweet heals +3 more.' },
  { id: 'ember-charm', name: 'Ember Charm', icon: '🔥', text: 'Brewing Bitter deals +3 more.' },
  { id: 'thick-foam', name: 'Thick Foam', icon: '🫧', text: 'Brewing Smoke gives +5 more Block.' },
  { id: 'chili-string', name: 'Chili String', icon: '🌶', text: 'Brewing Spice draws +1 more.' },
  { id: 'big-pot', name: 'Big Pot', icon: '🍲', text: '+12 Max HP. Heal 12 now.' },
  { id: 'lucky-spoon', name: 'Lucky Spoon', icon: '🍀', text: 'Card rewards offer 4 choices.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
export function hasRelic(run, id) { return run.relics.includes(id); }
export function randomRelic(rng, run) {
  const left = RELICS.filter((r) => !run.relics.includes(r.id));
  return left.length ? left[Math.floor(rng() * left.length)].id : null;
}
