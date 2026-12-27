// The rack becomes the pot as the steps scroll by. Without JavaScript the finished pot is already in the page.
(() => {
  const svg = document.getElementById('moka');
  if (!svg) return;
  const parts = [...svg.querySelectorAll('.parts path')], light = svg.querySelector('.light'), screws = svg.querySelector('.screws');
  const mix = (a, b, p) => a + (b - a) * p, clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
  // The pot's four parts, point by point.
  const pot = [
    [[26, 2], [36, 2], [36, 10], [26, 10]],
    [[5, 13], [61, 13], [61, 41], [53.5, 41], [53.5, 20.5], [47.1, 20.5], [43.5, 35], [18.5, 35], [16, 24]],
    [[18, 38], [44, 38], [44, 44], [18, 44]],
    [[19, 47], [43, 47], [49, 62], [13, 62]],
  ];
  // The same points on four rack units, stacked.
  const L = 0, R = 64, top = (i) => 2 + i * 15.6, H = 13.2;
  const box = (i) => [[L, top(i)], [R, top(i)], [R, top(i) + H], [L, top(i) + H]];
  const rack = [box(0), [[L, top(1)], [R, top(1)], [R, top(1) + H], [57, top(1) + H], [51, top(1) + H], [46, top(1) + H], [38, top(1) + H], [14, top(1) + H], [L, top(1) + H]], box(2), box(3)];
  const dots = rack.flatMap((_, i) => [L + 3, R - 3].map((x) => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', top(i) + H / 2); screws.append(c); return { c, i }; }));
  // s: 0 the rack, 1 one unit pulled out, 2 the pot with its light on
  function draw(s) {
    const out = ease(clamp(s)) * 12, p = ease(clamp(s - 1));
    parts.forEach((el, k) => {
      const dx = k === 2 ? out * (1 - p) : 0;
      el.setAttribute('d', 'M' + pot[k].map((q, j) => (mix(rack[k][j][0], q[0], p) + dx).toFixed(2) + ' ' + mix(rack[k][j][1], q[1], p).toFixed(2)).join('L') + 'Z');
    });
    dots.forEach(({ c, i }) => { c.setAttribute('r', (0.9 * clamp(1 - p * 4)).toFixed(2)); c.setAttribute('transform', `translate(${i === 2 ? out : 0} 0)`); });
    light.setAttribute('cx', mix(54, 31, p)); light.setAttribute('cy', mix(top(3) + H / 2, 54.5, p)); light.setAttribute('r', mix(1.8, 4.5, p));
    light.classList.toggle('on', p > 0.96);
  }
  const items = [...document.querySelectorAll('.brew li')].slice(1), still = matchMedia('(prefers-reduced-motion: reduce)');
  let queued = false;
  function update() {
    queued = false;
    const eye = innerHeight * (innerWidth <= 760 ? 0.94 : 0.7);
    let s = 0;
    items.forEach((li) => { const b = li.getBoundingClientRect(); const mid = innerWidth <= 760 ? b.bottom - 60 : b.top + b.height / 2; s += clamp((eye - mid) / (b.height * 0.55) + 1); });
    draw(still.matches ? Math.round(s) : s);
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); update();
})();
