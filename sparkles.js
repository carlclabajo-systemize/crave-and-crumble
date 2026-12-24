// Pink sparkle trail that follows the mouse.
// Only on devices with a mouse (phones have no cursor), and never when the visitor has asked for less motion.

export const SPARKLE_COLOURS = ['#FF8FB1', '#F7A1B5', '#E86A8A', '#FFC2D1', '#C96A73'];
export const MAX_SPARKLES = 28;
const GAP = 14; // px the cursor must travel before the next sparkle

export const farEnough = (last, now) => !last || Math.hypot(now.x - last.x, now.y - last.y) >= GAP;

// What one sparkle looks like. `rand` returns 0 to 1 (Math.random in the page; fixed in tests).
export function sparkleSpec(rand = Math.random) {
  return {
    colour: SPARKLE_COLOURS[Math.floor(rand() * SPARKLE_COLOURS.length) % SPARKLE_COLOURS.length],
    shape: rand() < 0.7 ? 'star' : 'dot',
    size: Math.round(10 + rand() * 12),
    dx: Math.round((rand() - 0.5) * 40),
    dy: Math.round(10 + rand() * 22),
    spin: Math.round((rand() - 0.5) * 180),
    ms: Math.round(800 + rand() * 500),
  };
}

export function startSparkles(win = window) {
  const doc = win.document;
  if (!win.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const layer = doc.createElement('div');
  layer.className = 'sparkle-layer';
  layer.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(layer);

  let last = null, live = 0;
  win.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const now = { x: e.clientX, y: e.clientY };
    if (!farEnough(last, now) || live >= MAX_SPARKLES) return;
    last = now;
    const s = sparkleSpec();
    const el = doc.createElement('span');
    el.className = `sparkle ${s.shape}`;
    el.style.cssText = `left:${now.x}px;top:${now.y}px;width:${s.size}px;height:${s.size}px;--c:${s.colour}`;
    layer.appendChild(el);
    live++;
    el.animate([
      { transform: 'translate(-50%, -50%) scale(0) rotate(0deg)', opacity: 1 },
      { transform: 'translate(-50%, -50%) scale(1.15) rotate(0deg)', opacity: 1, offset: 0.25 },
      { transform: `translate(calc(-50% + ${s.dx}px), calc(-50% + ${s.dy}px)) scale(0.2) rotate(${s.spin}deg)`, opacity: 0 },
    ], { duration: s.ms, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => { el.remove(); live--; };
  }, { passive: true });
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.body) startSparkles(); else addEventListener('DOMContentLoaded', () => startSparkles());
}
