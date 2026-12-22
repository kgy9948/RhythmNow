// 포인트와 상점: 음 모양(노트 팩)과 색(테마 팩). 판정과 점수에는 아무 영향이 없다.
const P = Math.PI * 2, poly = (g, x, y, r, n, a = -P / 4) => { for (let i = 0; i < n; i++) g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a + i * P / n) * r, y + Math.sin(a + i * P / n) * r); g.closePath(); };
const star = (g, x, y, r, n, k = .5, a = -P / 4) => { for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r * k : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a + i * P / n / 2) * q, y + Math.sin(a + i * P / n / 2) * q); } g.closePath(); };
const pts = (g, x, y, r, L) => { L.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * r, y + b * r)); g.closePath(); }, rot = (L, k) => L.map(([a, b]) => k === 0 ? [a, b] : k === 1 ? [-b, a] : k === 2 ? [-a, -b] : [b, -a]);
const ARROW = [[-1.15, 0], [-.05, -1.05], [-.05, -.45], [1.05, -.45], [1.05, .45], [-.05, .45], [-.05, 1.05]];   // 왼쪽
const cells = (g, x, y, r, rows) => { const n = rows.length, s = r * 2.1 / n; rows.forEach((R, j) => [...R].forEach((c, i) => { if (c !== ' ') g.rect(x - s * n / 2 + i * s, y - s * n / 2 + j * s, s + .4, s + .4); })); };
const PIXELS = [['  #  ', ' ### ', '#####', ' ### ', '  #  '], [' ### ', '#####', '#####', '#####', ' ### '], ['#####', '#####', '#####', '#####', '#####'], ['  #  ', '  #  ', ' ### ', ' ### ', '#####']];
/** 음 모양. 레인마다 모양이 달라야 색을 구분하기 어려워도 읽힌다. */
export const SKINS = {
  basic: { ko: '기본 도형', en: 'Shapes', price: 0 },
  arrow: { ko: '화살표', en: 'Arrows', price: 600, draw: (g, l, x, y, r) => pts(g, x, y, r * .98, rot(ARROW, [0, 3, 1, 2][l])) },
  poly: { ko: '다각형', en: 'Polygons', price: 600, draw: (g, l, x, y, r) => poly(g, x, y, r * [1.25, 1.12, 1.08, 1.06][l], [3, 4, 5, 6][l], l === 1 ? -P / 8 : undefined) },
  star: { ko: '별', en: 'Stars', price: 900, draw: (g, l, x, y, r) => star(g, x, y, r * 1.22, [4, 5, 6, 8][l], [.45, .5, .58, .7][l]) },
  pixel: { ko: '픽셀', en: 'Pixels', price: 900, draw: (g, l, x, y, r) => cells(g, x, y, r, PIXELS[l]) },
  bar: { ko: '막대', en: 'Bars', price: 700, draw: (g, l, x, y, r) => { const w = r * 1.18, h = r * .6; if (l === 0) pts(g, x, y, 1, [[-w, 0], [-w + h, -h], [w, -h], [w, h], [-w + h, h]]); else if (l === 1) g.roundRect(x - w, y - h, w * 2, h * 2, h); else if (l === 2) g.rect(x - w, y - h, w * 2, h * 2); else pts(g, x, y, 1, [[-w, -h], [w - h, -h], [w, 0], [w - h, h], [-w, h]]); } },
  card: { ko: '카드 무늬', en: 'Card suits', price: 1200, draw: (g, l, x, y, r) => { const q = r * 1.12; if (l === 0) poly(g, x, y, q * 1.05, 4);
    else if (l === 1) { g.moveTo(x, y + q); g.bezierCurveTo(x - q * 1.7, y - q * .1, x - q * .8, y - q * 1.35, x, y - q * .4); g.bezierCurveTo(x + q * .8, y - q * 1.35, x + q * 1.7, y - q * .1, x, y + q); g.closePath(); }
    else if (l === 2) { for (const [a, b] of [[0, -.45], [-.5, .25], [.5, .25]]) { g.moveTo(x + a * q + q * .5, y + b * q); g.arc(x + a * q, y + b * q, q * .5, 0, 7); g.closePath(); } pts(g, x, y, q, [[-.1, .1], [.1, .1], [.32, 1], [-.32, 1]]); }
    else { g.moveTo(x, y - q); g.bezierCurveTo(x - q * 1.7, y + q * .25, x - q * .7, y + q * 1.05, x - q * .1, y + q * .4); g.lineTo(x - q * .32, y + q); g.lineTo(x + q * .32, y + q); g.lineTo(x + q * .1, y + q * .4); g.bezierCurveTo(x + q * .7, y + q * 1.05, x + q * 1.7, y + q * .25, x, y - q); g.closePath(); } } },
  flower: { ko: '꽃', en: 'Flowers', price: 1200, draw: (g, l, x, y, r) => { const n = [3, 4, 5, 7][l], q = r * [.62, .56, .5, .4][l], d = r * .66; for (let i = 0; i < n; i++) { const a = -P / 4 + i * P / n, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; g.moveTo(X + q, Y); g.arc(X, Y, q, 0, 7); g.closePath(); } g.moveTo(x + r * .45, y); g.arc(x, y, r * .45, 0, 7); g.closePath(); } },
  weather: { ko: '날씨', en: 'Weather', price: 1500, draw: (g, l, x, y, r) => { if (l === 0) star(g, x, y, r * 1.25, 12, .74); else if (l === 1) { g.arc(x, y, r * 1.08, .9, P - .9); g.arc(x + r * .62, y, r * .86, P - 1.45, 1.45, true); g.closePath(); }
    else if (l === 2) { for (const [a, b, q] of [[-.6, .25, .5], [0, -.2, .66], [.62, .22, .52]]) { g.moveTo(x + (a + q) * r, y + b * r); g.arc(x + a * r, y + b * r, q * r, 0, 7); g.closePath(); } g.rect(x - r * .62, y + r * .1, r * 1.25, r * .64); } else { g.moveTo(x, y - r * 1.3); g.bezierCurveTo(x + r * .3, y - r * .6, x + r * .95, y - r * .1, x + r * .9, y + r * .35); g.arc(x, y + r * .3, r * .9, 0, P / 2); g.bezierCurveTo(x - r * .95, y - r * .1, x - r * .3, y - r * .6, x, y - r * 1.3); g.closePath(); } } },
  gear: { ko: '톱니', en: 'Gears', price: 1500, draw: (g, l, x, y, r) => { const n = [5, 7, 9, 12][l], a0 = -P / 4; for (let i = 0; i < n; i++) for (const [k, q] of [[-.3, .82], [-.2, 1.15], [.2, 1.15], [.3, .82]]) { const a = a0 + (i + k) * P / n; g[i || k > -.3 ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * q, y + Math.sin(a) * r * q); } g.closePath(); } },
};
// [배경, 패널, 선, 글자, 흐린 글자, 레인 넷]
const pk = (ko, en, price, d, l) => ({ ko, en, price, dark: d.split(' '), light: l.split(' ') });
export const PACKS = {
  simple: { ko: '심플', en: 'Simple', price: 0 },
  neon: pk('네온 거리', 'Neon street', 800, '#0b0714 #160e26 #33214f #f6efff #a895c7 #ff4fa3 #ffe14f #35f0ff #a77bff', '#fbf6ff #ffffff #e2d3f3 #1e1030 #6a5684 #c9166f #8f6a00 #007a8a #6a35d6'),
  ocean: pk('깊은 바다', 'Deep sea', 800, '#04141c #0a222d #1c4250 #e8f8fb #8db3bd #ff8f7a #ffd36b #38e0c8 #5fb4ff', '#f1fafb #ffffff #c9e2e7 #06262f #4b6b73 #c43d25 #8a6500 #007a6b #0a66b8'),
  forest: pk('숲', 'Forest', 800, '#0d140c #172115 #324430 #f0f5ea #a0b097 #ff8a5c #f0cf4d #7fdc6a #6fc7d8', '#f6f9f2 #ffffff #d6e0cd #182113 #58664f #b84213 #856600 #2f7d1c #146f82'),
  sakura: pk('벚꽃', 'Cherry blossom', 1000, '#1a0f14 #281820 #4d2f3c #fff0f5 #c79fae #ff86ae #ffcf7a #86dcb6 #a9b4ff', '#fff6f9 #ffffff #f3d5e0 #33151f #7c5563 #c62a62 #946000 #1a7c58 #4a55c4'),
  sunset: pk('노을', 'Sunset', 1000, '#1b0f0e #2a1917 #54322c #fff2e8 #cba495 #ff6d5a #ffb545 #ffe38a #c98bff', '#fff8f2 #ffffff #f0d8c9 #331712 #7d584c #c5301c #9a5b00 #756800 #7a3cc0'),
  arcade: pk('옛 오락실', 'Old arcade', 1200, '#0a0f0a #121b12 #2b422b #dcffd2 #8fb688 #ff7b5a #e9ff6a #5dff8a #6fe3ff', '#f3f7ea #ffffff #d3ddbf #1a2410 #5a6647 #b53a17 #6d7100 #1a7a34 #0b7086'),
  candy: pk('사탕', 'Candy', 1200, '#150f1c #21182b #43325a #fdf4ff #b8a3cc #ff7ac8 #ffd85e #6af0d0 #7fb2ff', '#fffaf4 #ffffff #f0dfcb #2b1a2f #73607a #c81f86 #8f6800 #007d63 #2762cc'),
  aurora: pk('오로라', 'Aurora', 1500, '#060d17 #0e1926 #22384e #eafff8 #8fb0b5 #ff8fd0 #d6ff7a #46f5b0 #7ca4ff', '#f3fbfa #ffffff #cae3e0 #0a2230 #4c6972 #b8307f #5c7200 #007c55 #2c57cc'),
  ink: pk('먹과 종이', 'Ink and paper', 1500, '#141311 #1f1d1a #3d3a35 #f5f0e6 #aca595 #ff7961 #e8c06a #9fcf9a #8fb8e8', '#faf6ec #fffdf7 #ddd5c3 #1f1b14 #665f50 #b3351d #80600f #35713a #2a5f9e'),
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
/** 팩을 캔버스 색(THEMES)과 CSS 변수로 옮긴다 */
export function packTheme(id, mode, base) { const p = PACKS[id]?.[mode]; if (!p) return { theme: base, css: null }; const [bg, panel, line, fg, dim, ...lanes] = p, dark = mode === 'dark', acc = dark ? lanes[1] : fg; return { theme: { ...base, bg, fg, dim, rail: line, lanes, ink: bg, now: fg, near: dim }, css: { bg, panel, line, fg, dim, acc, on: bg, c0: lanes[0], c1: lanes[1], c2: lanes[2], c3: lanes[3], ink: dark ? bg : '#ffffff' } }; }
export const ITEMS = [...Object.entries(SKINS).map(([k, x]) => ({ id: 'note:' + k, kind: 'note', key: k, ...x })), ...Object.entries(PACKS).map(([k, x]) => ({ id: 'theme:' + k, kind: 'theme', key: k, ko: x.ko, en: x.en, price: x.price }))];
export const owns = (S, id) => ITEMS.find(x => x.id === id)?.price === 0 || !!S.own[id];
/** 한 판으로 버는 포인트. 끝까지 쳐야 다 받고, 난이도와 등급이 높을수록 많다 */
export const earn = r => Math.max(1, Math.round(r.score / 5000 * (1 + r.level * .25) * (r.clear ? 1 : .3)) + (r.clear ? { 'P!': 100, S: 40, A: 20 }[r.grade] || 0 : 0) + (r.full && r.clear ? 30 : 0));
/** 사기: 성공하면 true. 이미 있거나 모자라면 아무것도 바꾸지 않는다 */
export function buy(S, id) { const x = ITEMS.find(x => x.id === id); if (!x || owns(S, id) || S.pts < x.price) return false; S.pts -= x.price; S.own = { ...S.own, [id]: 1 }; return true; }
