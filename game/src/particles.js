// Steam-and-ember particle layer on a full-screen canvas behind the cards.
export function startParticles(canvas) {
  const ctx = canvas.getContext('2d');
  let w, h; const motes = [];
  function resize() { w = canvas.width = innerWidth; h = canvas.height = innerHeight; }
  resize(); addEventListener('resize', resize);
  for (let i = 0; i < 70; i++) motes.push(spawn(true));
  function spawn(anywhere) {
    return { x: Math.random() * (w || 1280), y: anywhere ? Math.random() * (h || 720) : (h || 720) + 10,
      r: 1 + Math.random() * 3.2, vy: -0.25 - Math.random() * 0.7, vx: (Math.random() - 0.5) * 0.3,
      ember: Math.random() < 0.35, a: 0.15 + Math.random() * 0.5 };
  }
  (function frame() {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.x += m.vx + Math.sin(m.y * 0.02) * 0.2; m.y += m.vy;
      if (m.y < -12) motes[i] = spawn(false);
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7);
      ctx.fillStyle = m.ember ? `rgba(255,166,66,${m.a})` : `rgba(190,220,215,${m.a * 0.6})`;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })();
}
export function burst(x, y, color = '#ffb347') {
  for (let i = 0; i < 14; i++) {
    const el = document.createElement('div');
    el.className = 'burst-dot'; el.style.background = color;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    document.body.appendChild(el);
    const ang = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 90;
    el.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist - 30}px) scale(0)`, opacity: 0 }],
      { duration: 550 + Math.random() * 350, easing: 'ease-out' }).onfinish = () => el.remove();
  }
}
