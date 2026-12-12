// Keyboard: 1-9 play a card, arrows/Tab pick a target, E/Space end turn,
// D deck, M mute, R new run. Mouse clicks are bound in main.js.
export function bindKeys(handler) {
  addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (/^[1-9]$/.test(k)) handler({ type: 'card', idx: Number(k) - 1 });
    else if (k === 'e' || k === ' ' || k === 'enter') { ev.preventDefault(); handler({ type: 'endTurn' }); }
    else if (k === 'arrowleft' || k === 'a') handler({ type: 'target', dir: -1 });
    else if (k === 'arrowright' || k === 'd') handler({ type: ev.key === 'D' ? 'deck' : 'target', dir: 1 });
    else if (k === 'm') handler({ type: 'mute' });
    else if (k === 'r') handler({ type: 'restart' });
  });
}
