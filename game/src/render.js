// HTML builders: cards, spirits with intents, brew meter, map, top bar.
import { FLAVOURS, cardDef, cardText } from './cards.js';
import { intentText, intentOf } from './enemies.js';
import { RELIC_BY_ID } from './relics.js';
import { NODE_ICON } from './map-gen.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function topBar(run, extra = '') {
  return `<div class="topbar"><b>☕ NIGHTBREW</b>
    <span class="pill">❤ ${Math.max(0, run.hp)}/${run.maxHp}</span>
    <span class="pill">🪙 ${run.gold} gold</span>
    <span class="pill">🂠 Deck ${run.deck.length}</span>
    <span class="pill relics" title="${esc(run.relics.map((r) => RELIC_BY_ID[r].name + ': ' + RELIC_BY_ID[r].text).join(' · ') || 'No charms yet')}">${run.relics.map((r) => RELIC_BY_ID[r].icon).join(' ') || '— no charms —'}</span>
    <span class="spacer"></span>${extra}
    <button class="btn small ghost" data-act="deck">View deck (D)</button>
    <button class="btn small ghost" data-act="mute">🔊 M</button></div>`;
}
export function cardHtml(inst, opts = {}) {
  const def = cardDef(inst), f = FLAVOURS[def.flavour];
  return `<div class="card ${opts.unplayable ? 'unplayable' : ''}" style="--fc:${f.color}"
    ${opts.idx !== undefined ? `data-card="${opts.idx}"` : ''} ${opts.pick !== undefined ? `data-pick="${opts.pick}"` : ''}>
    <div class="cost">${def.cost}</div><div class="icon">${f.icon}</div>
    <div class="cname">${esc(def.name)}</div>
    <div class="flavour">${f.label} · ${def.type}</div>
    <div class="ctext">${esc(cardText(def))}</div>
    ${opts.key ? `<div class="key">${opts.key}</div>` : ''}</div>`;
}
export function enemyHtml(e, idx, targeted) {
  const intent = intentText(e), calm = intentOf(e).t !== 'atk';
  const status = [e.block ? `🛡 ${e.block}` : '', e.str ? `💪 ${e.str}` : '',
    e.vuln ? `🎯 Vuln ${e.vuln}` : '', e.weak ? `🌀 Weak ${e.weak}` : '', e.sour ? `🍋 Sour ${e.sour}` : '']
    .filter(Boolean).join(' · ');
  return `<div class="enemy ${targeted ? 'targeted' : ''}" data-enemy="${idx}">
    <div class="intent ${calm ? 'calm' : ''}" title="Intent: what this spirit will do when you end your turn">${intent}</div>
    <div class="face">${e.icon}</div><div class="name">${esc(e.name)}</div>
    <div class="hpbar"><i style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></i><span>${Math.max(0, e.hp)} / ${e.maxHp} HP</span></div>
    <div class="status">${status}</div><div class="flavor">${esc(e.flavor)}</div></div>`;
}
export function brewBar(c) {
  return `<div class="brewbar">${Object.entries(FLAVOURS).map(([k, f]) =>
    `<span class="brewchip" style="--fc:${f.color}" title="${f.brew}">${f.icon} ${f.label} <b>${'●'.repeat(c.brewed[k] % 3)}${'○'.repeat(3 - (c.brewed[k] % 3))}</b> brew at 3</span>`).join('')}</div>`;
}
export function mapHtml(map, currentId, openIds, doneIds) {
  const pos = (n) => ({ x: 18 + n.col * 32, y: 92 - n.row * 16.5 });
  const lines = map.all.flatMap((n) => n.next.map((id) => {
    const t = map.all.find((m) => m.id === id), a = pos(n), b = pos(t);
    const hot = openIds.includes(id) && (n.id === currentId || !currentId);
    return `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${hot ? '#ffb347' : '#7fa6a355'}" stroke-width="${hot ? 4 : 2}" stroke-dasharray="7 6"/>`;
  })).join('');
  const label = { fight: 'Fight', elite: 'Elite', rest: 'Rest', shop: 'Shop', event: 'Event', boss: 'THE KOPI KING' };
  const nodes = map.all.map((n) => {
    const p = pos(n);
    const cls = ['node', openIds.includes(n.id) ? 'open' : '', doneIds.includes(n.id) ? 'done' : '',
      n.id === currentId ? 'here' : ''].join(' ');
    return `<div class="${cls}" style="left:${p.x}%;top:${p.y}%" ${openIds.includes(n.id) ? `data-node="${n.id}"` : ''}>
      ${NODE_ICON[n.kind]}<small>${label[n.kind]}</small></div>`;
  }).join('');
  return `<div class="map"><svg>${lines}</svg>${nodes}</div>`;
}
