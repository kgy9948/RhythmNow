// 타이틀과 메뉴 배경의 모션그래픽. 전부 코드로 그린다 (그림 파일 없음). 음악의 박(beat)에 맞춰 움직인다.
import { shape, THEMES } from './stage.js';
const E3 = x => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3, FONT = '"Segoe UI Black","Arial Black","Malgun Gothic",system-ui,sans-serif';
export class Motion {
  constructor(c) { this.c = c; this.g = c.getContext('2d'); this.th = THEMES.dark; this.born = performance.now(); this.pops = []; this.notes = Array.from({ length: 16 }, (_, i) => ({ u: (i % 8 + .5) / 8, low: i > 7, lane: (i * 7 + (i >> 2)) % 4, dy: ((i * 5) % 3 - 1) * .035 })); }
  setTheme(n) { this.th = THEMES[n]; }
  draw(beat, mode, calm) {
    const { c, g, th } = this, d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    const a = calm ? 9 : (performance.now() - this.born) / 1000, b = calm ? 0 : beat, pulse = calm ? 0 : (1 - (b % 1 + 1) % 1) ** 3, U = Math.min(W, H * 1.7), title = mode === 'title', cx = W / 2, cy = H * .47, dim = title ? 1 : .45;
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1; g.fillStyle = th.bg; g.fillRect(0, 0, W, H); g.lineCap = 'butt';
    // 비스듬한 색면이 네 박마다 한 번씩 가로지른다
    for (let i = 0; i < 4; i++) { const k = ((b / 16 + i * .25) % 1 + 1) % 1, x = -W * .5 + k * W * 2, w = U * (.05 + i * .035), s = H * .36; g.globalAlpha = .13 * dim * Math.sin(k * Math.PI); g.fillStyle = th.lanes[i]; g.beginPath(); g.moveTo(x + s, 0); g.lineTo(x + s + w, 0); g.lineTo(x + w - s, H); g.lineTo(x - s, H); g.fill(); }
    // 파형 띠
    for (let i = 0; i < 4; i++) { g.globalAlpha = .5 * dim * E3(a - .1 * i); g.strokeStyle = th.lanes[i]; g.lineWidth = 1.6; g.beginPath(); for (let x = 0; x <= W; x += 10) { const u = x / W, y = cy + Math.sin(u * 7 + b * .7 + i * .8) * Math.sin(u * Math.PI) * H * (.1 + .05 * i) * (1 + pulse * .35) + Math.sin(u * 23 - b * 1.3 + i) * 5; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    // 도는 눈금 고리
    const R = U * .27; g.save(); g.translate(title ? cx : W * .84, title ? cy : H * .5);
    for (let k = 0; k < 4; k++) { const r = R * (.72 + k * .19) * (1 + pulse * .02) * E3(a * 1.3 - k * .15), n = [48, 8, 96, 4][k], dir = k & 1 ? -1 : 1; g.globalAlpha = [.35, .8, .25, .6][k] * dim; g.strokeStyle = k === 1 || k === 3 ? th.fg : th.dim; g.lineWidth = [10, 2.5, 5, 2][k]; g.beginPath(); for (let i = 0; i < n; i++) { const q = i / n * 6.2832 + dir * b * [.05, .11, .03, .16][k], w = 6.2832 / n * [.35, .72, .3, .55][k]; g.moveTo(Math.cos(q) * r, Math.sin(q) * r); g.arc(0, 0, r, q, q + w); } g.stroke(); }
    g.restore(); if (!title) { g.globalAlpha = 1; return; }
    // 두 단을 훑는 빛: 위는 오른쪽으로, 아래는 왼쪽으로
    const sw = (b / 4 % 2 + 2) % 2, low = sw >= 1, k = sw % 1, bx = W * (low ? 1 - k : k), rows = [H * .14, H * .82];
    for (const y of rows) { g.globalAlpha = .7 * E3(a); g.strokeStyle = th.rail; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - cx * E3(a), y); g.lineTo(cx + cx * E3(a), y); g.stroke(); }
    const half = low ? H * .68 : 0, hh = low ? H * .32 : H * .3, G = g.createLinearGradient(bx - (low ? -160 : 160), 0, bx, 0); G.addColorStop(0, th.fg + '00'); G.addColorStop(1, th.fg + '55'); g.globalAlpha = calm ? 0 : 1; g.fillStyle = G; g.fillRect(low ? bx : bx - 160, half, 160, hh); g.fillStyle = th.fg; g.fillRect(bx - 1.5, half, 3, hh);
    for (const n of this.notes) {
      const x = n.u * W, y = rows[+n.low] + n.dy * H, r = U * .017, on = n.low === low, passed = on && (low ? bx < x : bx > x), ap = E3(a * 1.6 - n.u);
      if (passed && !n.was && !calm) this.pops.push({ x, y, lane: n.lane, a: 1 }); n.was = passed; shape(g, n.lane, x, y, r * ap); g.globalAlpha = passed ? .28 : .95; g.fillStyle = th.lanes[n.lane]; g.fill();
    }
    this.pops = this.pops.filter(p => (p.a -= .035) > 0); for (const p of this.pops) { g.globalAlpha = p.a; g.strokeStyle = th.lanes[p.lane]; g.lineWidth = 3; shape(g, p.lane, p.x, p.y, U * .017 * (1 + (1 - p.a) * 2.6)); g.stroke(); }
    this.logo(cx, cy, U, a, b, pulse, bx); g.globalAlpha = 1;
  }
  /** 로고: 가로로 썬 조각들이 양쪽에서 날아와 맞물린다 */
  logo(cx, cy, U, a, b, pulse, bx) {
    const { g, th } = this, fs = U * .125, n = 14, top = cy - fs * 1.12, h = fs * 2.3; g.textBaseline = 'middle'; g.textAlign = 'center';
    const word = (dx, dy, col) => { g.fillStyle = col; g.font = `900 italic ${fs}px ${FONT}`; g.fillText('RHYTHM', cx - fs * .28 + dx, cy - fs * .46 + dy); const w = g.measureText('NOW').width; g.fillText('NOW', cx + fs * 1.15 + dx, cy + fs * .5 + dy); return w; };
    for (let i = 0; i < n; i++) {
      const k = E3((a - .25 - i * .035) * 1.7), off = (1 - k) * (i & 1 ? 1 : -1) * U * .9, jit = (1 - k) * 0 + (Math.sin(b * Math.PI / 8) > .985 ? Math.sin(i * 9 + b * 40) * fs * .06 : 0); if (k <= 0) continue;
      g.save(); g.beginPath(); g.rect(0, top + h * i / n, 1e5, h / n + .7); g.clip(); g.globalAlpha = .75 * k; word(off + jit + fs * .045 * (1 + pulse), fs * .035, th.lanes[0]); word(off + jit - fs * .045 * (1 + pulse), -fs * .02, th.lanes[3]); g.globalAlpha = k; word(off + jit, 0, th.fg); g.restore();
    }
    // NOW 앞의 네 음표: 지금 박에 해당하는 것이 커진다
    const q = E3((a - 1) * 2), now = ((Math.floor(b) % 4) + 4) % 4; for (let l = 0; l < 4; l++) { const on = l === now; g.globalAlpha = q; shape(g, l, cx - fs * 2.05 + l * fs * .52, cy + fs * .53, fs * (.15 + (on ? .06 * pulse : 0)) * q); g.fillStyle = on ? th.lanes[l] : th.bg; g.fill(); g.strokeStyle = th.lanes[l]; g.lineWidth = Math.max(2, fs * .025); g.stroke(); }
  }
}
/** 곡마다 다른 표지. 곡 id 에서 정해지는 도형 구성이라 그림 파일이 없다. */
export function jacket(id, size, theme) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), L = THEMES[theme].lanes; c.width = c.height = size * 2; g.scale(size * 2 / 100, size * 2 / 100); let h = 2166136261; for (const x of id) h = Math.imul(h ^ x.charCodeAt(0), 16777619); const r = () => { h = Math.imul(h ^ h >>> 15, 2246822507) ^ Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  const KNOWN = { first: 0, windows: 1, lasttrain: 2, overheat: 3, outside: 4, neon: 5, plane: 6, dawn: 7, hourglass: 8, junction: 9, tea: 20, harbor: 21, monsoon: 22, toybox: 23, mirror: 24, gravity: 25, blackout: 26, desktop: 27, carnival: 28, finale: 29 }, k = KNOWN[id.split(':')[0]] ?? 10 + Math.floor(r() * 3), a = L[(k + 3) % 4], b = L[(k + 1) % 4], w = '#f2f3f5', n = '#15171c', rect = (x, y, W, H, f) => { g.fillStyle = f; g.fillRect(x, y, W, H); }, circ = (x, y, R, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }, poly = (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); }, line = (s, W, ...p) => { g.strokeStyle = s; g.lineWidth = W; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  rect(0, 0, 100, 100, a);
  if (k === 0) { circ(50, 50, 34, n); circ(50, 50, 22, w); circ(50, 50, 9, a); rect(48, 0, 4, 28, n); }
  else if (k === 1) for (let i = 0; i < 8; i++) { const x = 8 + i % 4 * 22, y = 26 + (i >> 2) * 26; rect(x, y, 18, 22, i === 5 ? w : n); rect(x, y, 18, 5, L[i % 4]); }
  else if (k === 2) { rect(0, 0, 100, 100, n); circ(74, 26, 11, w); rect(0, 62, 100, 26, a); for (let i = 0; i < 4; i++) rect(8 + i * 24, 67, 15, 11, i === 2 ? b : w); rect(0, 92, 100, 2, w); }
  else if (k === 3) { rect(0, 0, 100, 100, n); poly(a, [18, 100], [50, 8], [82, 100]); poly(b, [33, 100], [52, 42], [70, 100]); poly(w, [43, 100], [51, 68], [60, 100]); }
  else if (k === 4) { rect(20, 24, 46, 52, n); rect(20, 24, 46, 8, w); poly(b, [66, 24], [90, 38], [90, 90], [66, 76]); rect(28, 42, 12, 26, a); }
  else if (k === 5) { rect(0, 0, 100, 100, n); circ(50, 46, 26, a); for (let i = 0; i < 5; i++) rect(20, 46 + i * 6, 60, 1.5 + i * .7, n); for (let i = -4; i <= 4; i++) line(b, 1, [50 + i * 6, 74], [50 + i * 22, 100]); line(b, 1.5, [0, 74], [100, 74]); }
  else if (k === 6) { poly(w, [10, 56], [90, 18], [54, 84], [44, 62]); poly(n, [44, 62], [90, 18], [48, 74]); line(n, 1.5, [6, 80], [20, 74], [32, 80]); }
  else if (k === 7) { rect(0, 0, 100, 56, n); rect(0, 56, 100, 44, a); g.save(); g.beginPath(); g.rect(0, 0, 100, 56); g.clip(); circ(50, 56, 22, b); g.restore(); for (let i = 0; i < 4; i++) rect(30 + i * 4, 62 + i * 8, 40 - i * 8, 3, w); }
  else if (k === 8) { poly(n, [22, 12], [78, 12], [50, 50]); poly(n, [50, 50], [78, 88], [22, 88]); poly(w, [36, 30], [64, 30], [50, 50]); poly(w, [50, 70], [70, 88], [30, 88]); rect(18, 8, 64, 5, w); rect(18, 87, 64, 5, w); }
  else if (k === 9) { rect(0, 0, 100, 100, n); line(w, 7, [50, 100], [50, 60], [22, 32], [22, 0]); line(a, 7, [50, 60], [78, 32], [78, 0]); circ(50, 60, 8, b); }
  else if (k === 20) { rect(0, 0, 100, 100, w); poly(n, [24, 40], [70, 40], [64, 74], [30, 74]); circ(73, 52, 10, n); circ(73, 52, 5, w); rect(18, 78, 58, 5, a); for (const x of [36, 47, 58]) line(b, 3, [x, 32], [x + 4, 25], [x, 18]); }
  else if (k === 21) { rect(0, 0, 100, 60, n); rect(0, 60, 100, 40, a); for (const [x, h] of [[10, 26], [28, 40], [46, 20], [62, 34], [80, 24]]) { rect(x, 60 - h, 12, h, b); rect(x + 3, 60 - h + 6, 6, 4, w); rect(x + 4, 66, 4, h * .7, w); } }
  else if (k === 22) { rect(0, 0, 100, 100, n); for (let i = 0; i < 9; i++) line(i % 3 ? a : w, 3, [8 + i * 12, 34 + i % 3 * 8], [0 + i * 12, 70 + i % 3 * 8]); for (const [x, q] of [[28, 15], [50, 20], [72, 14]]) circ(x, 26, q, b); rect(24, 26, 52, 14, b); }
  else if (k === 23) { poly(b, [12, 44], [50, 30], [88, 44], [50, 58]); poly(n, [12, 44], [50, 58], [50, 94], [12, 78]); poly(w, [88, 44], [50, 58], [50, 94], [88, 78]); circ(50, 22, 11, w); rect(48, 32, 4, 14, w); }
  else if (k === 24) { for (let i = 0; i < 5; i++) { rect(8 + i * 9, 8 + i * 9, 84 - i * 18, 84 - i * 18, i % 2 ? w : n); } rect(49, 0, 2, 100, a); }
  else if (k === 25) { rect(0, 0, 100, 100, n); circ(50, 50, 20, a); g.save(); g.translate(50, 50); g.rotate(-.4); g.scale(1, .32); g.strokeStyle = w; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke(); g.restore(); circ(84, 24, 6, b); circ(16, 74, 4, w); }
  else if (k === 26) { rect(0, 0, 100, 100, n); for (let i = 0; i < 5; i++) { const H = [46, 64, 38, 72, 50][i]; rect(6 + i * 18, 100 - H, 15, H, '#2a2d34'); } rect(64, 40, 5, 6, a); rect(12, 66, 5, 6, b); circ(78, 18, 9, w); circ(74, 16, 9, n); }
  else if (k === 27) { for (let i = 0; i < 4; i++) { const x = [8, 30, 18, 46][i], y = [10, 26, 48, 58][i]; rect(x, y, 46, 32, i % 2 ? w : n); rect(x, y, 46, 7, i % 2 ? n : b); } poly(a, [70, 40], [70, 62], [76, 57], [82, 66], [86, 63], [80, 55], [88, 55]); }
  else if (k === 28) { for (let i = 0; i < 8; i++) poly(i % 2 ? w : n, [50, 14], [i * 12.5, 62], [(i + 1) * 12.5, 62]); rect(6, 62, 88, 38, b); rect(40, 72, 20, 28, n); rect(49, 2, 2, 14, n); poly(b, [51, 2], [66, 7], [51, 12]); rect(20, 80, 62, 4, w); }
  else if (k === 29) { rect(0, 0, 100, 100, n); L.forEach((c2, i) => { const A = Math.PI / 2 * i; poly(c2, [50, 50], [50 + Math.cos(A) * 90, 50 + Math.sin(A) * 90], [50 + Math.cos(A + .8) * 90, 50 + Math.sin(A + .8) * 90]); }); circ(50, 50, 17, n); circ(50, 50, 9, w); }
  else if (k === 10) for (let i = 0; i < 9; i++) { const H = 14 + r() * 66; rect(8 + i * 9.6, 50 - H / 2, 6, H, i % 3 ? n : w); }
  else if (k === 11) for (let i = 5; i > 0; i--) circ(30 + r() * 40, 30 + r() * 40, i * 8, [n, w, b][i % 3]);
  else for (let i = 0; i < 6; i++) poly([n, w, b][i % 3], [r() * 100, 0], [r() * 100, 100], [r() * 100, r() * 100]);
  c.className = 'jk'; return c;
}
