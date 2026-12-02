// Confettis aux couleurs FR / UK, dessinés sur un canvas temporaire (aucune dépendance).
const COLORS = ['#1d4ea2', '#ffffff', '#c8102e', '#f2c94c', '#6ea3ff'];

export function confetti({ x = 0.5, y = 0.35, count = 140 } = {}) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.className = 'confetti-canvas';
  c.setAttribute('aria-hidden', 'true');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  document.body.appendChild(c);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const ox = innerWidth * x, oy = innerHeight * y;
  const parts = Array.from({ length: count }, () => {
    const a = Math.random() * Math.PI * 2, v = 5 + Math.random() * 9;
    return {
      x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6,
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      c: COLORS[Math.floor(Math.random() * COLORS.length)], life: 0,
    };
  });
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(2, (now - last) / 16.7); last = now;
    g.clearRect(0, 0, innerWidth, innerHeight);
    let alive = 0;
    for (const p of parts) {
      p.life += dt;
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.32 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      const alpha = Math.max(0, 1 - p.life / 150);
      if (alpha <= 0 || p.y > innerHeight + 30) continue;
      alive++;
      g.save(); g.globalAlpha = alpha; g.translate(p.x, p.y); g.rotate(p.r);
      g.scale(1, Math.abs(Math.cos(p.life * 0.15 + p.r))); // effet de rotation 3D
      g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      g.restore();
    }
    if (alive) requestAnimationFrame(frame); else c.remove();
  };
  requestAnimationFrame(frame);
}
