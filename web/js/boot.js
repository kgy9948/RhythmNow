// 부팅 애니메이션 (웹 화면용). 문법과 움직임은 NowKit/Kit/NowBoot.cs 와 같음. 만든 파일: NowKit/Boot/gen_boot.py js
// 누르거나 키를 치면 건너뜀. 설정에서 껐거나 움직임을 줄인 경우 · 시험용 #demo 에서는 나오지 않음
(() => {
  const B = {"store": "rhythmnow", "light": "#C6E83A", "dark": "#5C8F0C", "ms": 980, "parts": ["S|M38,33v18|y 80 420 -34 0 i;y 700 760 0 3;y 760 900 0 -3 io", "S|M54,33v6|y 160 500 -34 0 i", "S|M70,33v18|y 240 580 -34 0 i;y 700 760 0 3;y 760 900 0 -3 io", "S|M32,70H76|p 54 70;sx 70 340 0 1;y 640 690 0 3;y 690 820 0 -3 b", "F|M46,55a8,8 0 1,0 16,0a8,8 0 1,0 -16,0z|p 54 55;y 360 640 -46 6 i;y 640 840 0 -6 b;a 360 420 0 1", "W|640"]}; let S = {}; try { S = JSON.parse(localStorage[B.store] || '{}'); } catch { }
  const less = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (S.boot === false || (S.calm ?? less) || location.hash.startsWith('#demo')) return;
  const dark = S.theme === 'dark' || S.theme !== 'light' && !matchMedia('(prefers-color-scheme:light)').matches;
  const OPEN = 420, C = Math.max, seg = (m, a, b) => Math.min(1, C(0, (m - a) / (b - a))), out = t => 1 - (1 - t) ** 3, io = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, back = t => { t -= 1; return t * t * (2.5 * t + 1.5) + 1; };
  const E = { l: t => t, i: t => t ** 3, io, b: back, o: out }, NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
  const box = document.createElement('div'); box.id = 'nowboot'; box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;touch-action:none;background:' + (dark ? '#0f1013' : '#f4f5f9');
  const ring = document.createElement('div'); ring.style.cssText = 'position:fixed;left:50%;top:50%;border-radius:50%;border:solid ' + B.light + ';z-index:2147483647;pointer-events:none;display:none;box-sizing:border-box;transform:translate(-50%,-50%)';
  const s = el('svg', { viewBox: '-26 -26 160 160', width: 169, height: 169 }); s.style.cssText = 'position:absolute;left:50%;top:50%;margin:-84.5px 0 0 -84.5px'; box.append(s);
  const d = el('defs', {}, s), g = el('linearGradient', { id: 'nbg', gradientUnits: 'userSpaceOnUse', x1: 18, y1: 18, x2: 90, y2: 90 }, d); el('stop', { offset: 0, 'stop-color': B.light }, g); el('stop', { offset: 1, 'stop-color': B.dark }, g); el('rect', { x: 18, y: 18, width: 72, height: 72 }, el('clipPath', { id: 'nbc' }, d));
  const root = el('g', {}, s), waves = el('g', {}, root); el('rect', { x: 18, y: 18, width: 72, height: 72, rx: 16, fill: 'url(#nbg)' }, root); const ink = el('g', { transform: 'translate(54 54) scale(.88) translate(-54 -54)' }, el('g', { 'clip-path': 'url(#nbc)' }, root));
  const parts = B.parts.map(l => { const [k, p, a] = l.split('|'); if (k === 'W') return { k, at: +p, e: el('rect', { fill: 'none', stroke: B.light }, waves) };
    const o = { k, x: 54, y: 54, an: [], e: el('path', k === 'F' ? { d: p, fill: '#fff' } : { d: p, fill: 'none', stroke: '#fff', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1 }, ink) };
    for (const q of a.split(';')) { const w = q.trim().split(' '); if (w[0] === 'p') { o.x = +w[1]; o.y = +w[2]; } else if (w[0]) o.an.push([w[0], +w[1], +w[2], +w[3], +(w[4] || 0), E[w[5] || 'o']]); } return o; });
  function draw(ms) {
    for (const p of parts) {
      if (p.k === 'W') { const k = seg(ms, p.at, p.at + 330), r = 36 + 30 * out(k), c = 16 + (r - 36) * .9; for (const [n, v] of Object.entries({ x: 54 - r, y: 54 - r, width: r * 2, height: r * 2, rx: c, 'stroke-width': 4.5 * (1 - k * .6), opacity: k > 0 && k < 1 ? .7 * (1 - k) : 0 })) p.e.setAttribute(n, v); continue; }
      let x = 0, y = 0, r = 0, sx = 1, sy = 1, a = 1, tr = 1;
      for (const [k, t0, t1, f, to, e] of p.an) { const t = seg(ms, t0, t1), v = f + (to - f) * e(t); if (k === 'x') x += v; else if (k === 'y') y += v; else if (k === 'r') r += v; else if (k === 's') { sx *= v; sy *= v; } else if (k === 'sx') sx *= v; else if (k === 'sy') sy *= v; else if (k === 'a') a *= v; else if (k === 'tr') tr *= v; else if (k === 'sh' && t > 0 && t < 1) r += Math.sin((ms - t0) / 1000 * Math.PI * 22) * f * (1 - t); }
      p.e.setAttribute('transform', `translate(${p.x + x} ${p.y + y}) rotate(${r}) scale(${sx} ${sy}) translate(${-p.x} ${-p.y})`); p.e.setAttribute('opacity', tr > .002 ? C(0, Math.min(1, a)) : 0); if (tr < 1) p.e.setAttribute('stroke-dasharray', tr + ' 2'); else p.e.removeAttribute('stroke-dasharray');
    }
    const lv = seg(ms, B.ms, B.ms + OPEN * .42), sc = (.7 + .3 * back(seg(ms, 0, 280))) * (1 + .25 * out(lv)); root.setAttribute('transform', `translate(54 54) scale(${sc}) translate(-54 -54)`); root.setAttribute('opacity', seg(ms, 0, 130) * (1 - lv));
    const o = io(seg(ms, B.ms, B.ms + OPEN)); if (o > 0) { const r = 23 + o * (Math.hypot(innerWidth, innerHeight) / 2 + 15), m = `radial-gradient(circle at 50% 50%,transparent ${r - .5}px,#000 ${r + .5}px)`; box.style.webkitMaskImage = box.style.maskImage = m; ring.style.display = 'block'; ring.style.width = ring.style.height = r * 2 + 'px'; ring.style.borderWidth = C(1, 5 * (1 - o)) + 'px'; ring.style.opacity = .95 * (1 - o); }
  }
  let ms = 0, last = 0, on = true; const end = () => { on = false; box.remove(); ring.remove(); removeEventListener('keydown', end, true); };
  // 켜는 중 바빠서 늦어져도 건너뛰지 않게 한 번에 최대 1/30초만 진행
  const step = n => { if (!on) return; if (last) ms += Math.min(n - last, 33); last = n; if (ms >= B.ms + OPEN) return end(); draw(ms); requestAnimationFrame(step); };
  window.__nowboot = { draw, stop() { on = false; }, end }; draw(0); document.body.append(box, ring); box.addEventListener('pointerdown', end); addEventListener('keydown', end, true); requestAnimationFrame(step);
})();
