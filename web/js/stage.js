// 캔버스 그리기. 게임 화면과 첫 화면의 미리보기가 같은 코드를 쓴다.
import { View, blendAt } from './scenes.js'; import { SKINS, packTheme } from './shop.js'; import { shown, power, warp, seat, textAt } from './gimmicks.js';
export const THEMES = {
  dark:  { bg: '#0f1013', fg: '#f2f3f5', dim: '#8b9099', rail: '#2a2d34', lanes: ['#ff6b81', '#ffb833', '#2fd0b0', '#6d9bff'], ink: '#0f1013', now: '#f2f3f5', near: '#8b9099' },
  light: { bg: '#f7f8fa', fg: '#17181b', dim: '#666b75', rail: '#d9dce2', lanes: ['#e0344f', '#c67a00', '#00907a', '#2f66e0'], ink: '#ffffff', now: '#17181b', near: '#666b75' },
};
const BASE = structuredClone(THEMES); let skin = null;
/** 상점의 팩: 음 모양과 색 */
export const setSkin = k => { skin = SKINS[k]?.draw || null; };
export function setPack(k) { let css; for (const m of ['dark', 'light']) { const p = packTheme(k, m, BASE[m]); Object.assign(THEMES[m], p.theme); (css ||= {})[m] = p.css; } return css; }
const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k))})`; };

export function shape(g, lane, x, y, r) {   // 레인마다 모양도 달라 색을 구분하기 어려워도 읽힌다
  g.beginPath(); if (skin) return skin(g, lane, x, y, r);
  if (lane === 0) { const q = r * 1.16; g.moveTo(x, y - q); g.lineTo(x + q, y); g.lineTo(x, y + q); g.lineTo(x - q, y); g.closePath(); }
  else if (lane === 1) g.arc(x, y, r, 0, 7);
  else if (lane === 2) { const q = r * .88; g.roundRect(x - q, y - q, q * 2, q * 2, q * .3); }
  else { const q = r * 1.2; g.moveTo(x, y - q); g.lineTo(x + q, y + q * .78); g.lineTo(x - q, y + q * .78); g.closePath(); }
}

const HALF = 39 * Math.PI / 180;   // 링 한 조각의 반각
const sector = (g, v, l, r0, r1, h = HALF) => { const a = (135 + 90 * l) * Math.PI / 180; g.beginPath(); g.arc(v.cx, v.cy, r1, a - h, a + h); g.arc(v.cx, v.cy, Math.max(0, r0), a + h, a - h, true); g.closePath(); };
const cell = (g, x, y, h) => { g.beginPath(); g.roundRect(x - h, y - h, h * 2, h * 2, Math.min(h, 14)); };

export class Stage {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.v = new View(); this.fx = []; this.flash = [0, 0, 0, 0]; this.setTheme('dark'); this.fit(); }
  setTheme(n) { this.th = THEMES[n]; this.soft = this.th.lanes.map(c => mix(c, this.th.bg, .55)); }
  fit() {
    const d = Math.min(2, devicePixelRatio || 1), w = this.c.clientWidth, h = this.c.clientHeight;
    if (!w || !h || (this.w === w && this.h === h && this.d === d)) return;
    this.w = w; this.h = h; this.d = d; this.c.width = w * d; this.c.height = h * d; this.v.resize(w, h);
  }
  load(chart, speed) { this.chart = chart; this.v.song(chart.spb, chart.dur, speed); this.fx = []; this.last = null; this.mod ||= {}; }
  at(lane0, dt0, t, B) {
    const dt = warp(this.chart, dt0, t), lane = seat(this.chart, lane0, t), p = this.v.proj(B.a.scene, lane, dt, t, B.a); if (!B.k) return p;
    const q = this.v.proj(B.b.scene, lane, dt, t, B.b); return p.map((x, i) => x + (q[i] - x) * B.k);
  }
  hit(lane, j) { this.flash[lane] = 1; if (this.last) { const [x, y, s] = this.at(lane, 0, this.last.t, this.last.B); this.fx.push({ lane, x, y, s, j, a: 1 }); } }
  /** o: { t, notes, held[], keys[4]|null, calm, combo, judge:{text,sub,color,age}, showCalls } */
  draw(o, dt = 1 / 60) {
    this.fit(); const { g, v, th, chart } = this; if (!chart || !this.w) return;
    const t = o.t, spb = chart.spb, B = blendAt(chart.sections, t, spb, o.calm), w = (n) => (B.a.scene === n ? 1 - B.k : 0) + (B.k && B.b.scene === n ? B.k : 0);
    this.last = { t, B }; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.globalAlpha = 1; g.fillStyle = th.bg; g.fillRect(0, 0, v.W, v.H); g.lineCap = g.lineJoin = 'round';
    const tilt = o.calm ? 0 : power(chart, 'spin', t) * .2 * Math.sin(t / spb * Math.PI / 4), PN = w('panel'), SW = w('sweep'), seats = [0, 1, 2, 3].map(l => seat(chart, l, t));
    const beat = 1 - ((t / spb) % 1 + 1) % 1, pulse = o.calm ? 0 : beat ** 3, R = v.r;
    // 콤보 (음 뒤에 옅게)
    const hy = w('echo') > .5 ? v.H * .13 : w('ring') + SW > .5 ? v.cy - v.lw * .3 : w('fan') > .5 ? v.cy - v.lw * .5 : v.tall ? v.H * .3 : v.H * (w('path') + w('drum') + PN + w('line') > .5 ? .16 : .34);
    const say = textAt(chart, t), night = power(chart, 'dark', t) > .01; if (say && !night) this.words(say, o, pulse, hy);
    if (o.combo > 4 && !say) { g.globalAlpha = .2; g.fillStyle = th.fg; g.font = `700 ${Math.round(v.lw * .95)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.combo, v.cx, hy); }
    if (tilt) { g.save(); g.translate(v.cx, v.cy); g.rotate(tilt); g.translate(-v.cx, -v.cy); }
    if (SW > .02) { g.globalAlpha = SW; g.strokeStyle = th.rail; g.lineWidth = 1.5; for (const h of [.29, .71]) for (let l = 0; l < 4; l++) { const y = v.H * h + (l - 1.5) * v.H * .092; g.beginPath(); g.moveTo(v.W * .05, y); g.lineTo(v.W * .95, y); g.stroke(); } }
    const vis4 = [0, 1, 2, 3].map(l => shown(chart, l, t)), RG = w('ring');
    if (RG > .02) for (let l = 0; l < 4; l++) {   // 링: 누른 조각이 켜진다
      const f = Math.max(this.flash[l], o.held?.[l] ? .5 : 0); g.fillStyle = this.soft[l]; g.globalAlpha = RG * vis4[l] * (.1 + .35 * f); sector(g, v, seats[l], v.R * .38, v.R); g.fill();
    }
    // 레인 줄
    const S = this.rails; const ra = (1 - B.k) * S[B.a.scene] + B.k * S[B.b.scene], far = v.lead(B.a.scene) * (1 - B.k) + v.lead(B.b.scene) * B.k;
    if (ra > .02) for (let l = 0; l < 4; l++) {
      g.globalAlpha = ra; g.strokeStyle = this.flash[l] > .05 || o.held?.[l] ? this.soft[l] : th.rail; g.lineWidth = 2; g.beginPath();   // 지워지는 레인은 먼 쪽부터 사라진다
      for (let i = 0; i <= 40 * vis4[l]; i++) { const p = this.at(l, far * i / 40, t, B); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
    }
    // 지금 선
    g.globalAlpha = 1 - .75 * w('target') - .6 * w('echo'); g.strokeStyle = th.now; g.lineWidth = 3 + pulse * 2.5; g.beginPath();
    for (let i = 0; i <= 64; i++) { const a = v.nowLine(B.a.scene, i / 64, t, B.a), b = B.k ? v.nowLine(B.b.scene, i / 64, t, B.b) : a, x = a[0] + (b[0] - a[0]) * B.k, y = a[1] + (b[1] - a[1]) * B.k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    // 받는 자리
    const E = w('echo'), T = w('target');
    for (let l = 0; l < 4; l++) {
      const [x, y, s] = this.at(l, 0, t, B), f = this.flash[l] = Math.max(0, this.flash[l] - dt * 5), r = R * s * (1 + f * .12);
      if (T > .5 || vis4[l] < .02) continue; const va = Math.min(1, vis4[l] * 1.6);
      if (RG > .02) { g.globalAlpha = RG * va; g.strokeStyle = th.lanes[l]; g.lineWidth = 5 + f * 6; g.beginPath(); const a = (135 + 90 * seats[l]) * Math.PI / 180; g.arc(v.cx, v.cy, v.R, a - HALF, a + HALF); g.stroke(); }
      if (PN > .02) { cell(g, x, y, v.ph); g.globalAlpha = PN * va; g.fillStyle = f > 0 || o.held?.[l] ? mix(th.lanes[l], th.bg, .7) : mix(th.lanes[l], th.bg, .92); g.fill(); g.strokeStyle = this.soft[l]; g.lineWidth = 3; g.stroke(); }
      g.globalAlpha = va * (1 - PN); shape(g, l, x, y, r); g.fillStyle = f > 0 || o.held?.[l] ? mix(th.lanes[l], th.bg, .75 - .55 * Math.max(f, o.held?.[l] ? .4 : 0)) : th.bg; g.fill(); g.strokeStyle = th.lanes[l]; g.lineWidth = 2.5; g.stroke();
      if (o.keys) { g.fillStyle = th.fg; g.globalAlpha = .85 * va * (1 - PN); g.font = `600 ${Math.round(R * s * .8)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.keys[l], x, y + (l === 3 ? r * .16 : 0)); }
    }
    if (T > .5 && o.keys) for (let l = 0; l < 4; l++) { const x = v.proj('target', l, 0, t, B.b)[0]; g.globalAlpha = .7 * vis4[l]; g.fillStyle = th.lanes[l]; g.font = `600 ${Math.round(R * .8)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.keys[l], x, v.H * .89); }
    if (PN > .5 && o.keys) for (let l = 0; l < 4; l++) { const x = this.at(l, 0, t, B)[0]; g.globalAlpha = .8 * vis4[l]; g.fillStyle = th.lanes[l]; g.font = `600 ${Math.round(R * .8)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.keys[l], x, v.cy + v.ph * 1.62); }
    if (E > .02) this.echo(o, t, B, E);
    // 음 (먼 것부터)
    const N = o.notes, vis = []; const max = Math.max(v.lead(B.a.scene), B.k ? v.lead(B.b.scene) : 0) * 1.05 + .1;
    for (let i = 0; i < N.length; i++) { const n = N[i]; if (n.t > t + max) break; if (n.state === 2 && n.j !== 'm' || (n.end || n.t) < t - .35) continue; vis.push(n); }
    const C = T + w('scan') + SW; if (C > .3) { let p = null;   // 이어지는 음을 순서대로 묶는 선
      g.strokeStyle = th.rail; g.lineWidth = 2; for (const n of vis) { if (n.t < t) continue; const q = this.at(n.lane, n.t - t, t, B); if (p && (SW < .5 || (p.q[1] < v.cy) === (q[1] < v.cy)) && n.t - p.t < spb * 1.1 && n.t > p.t) { g.globalAlpha = C * q[3]; g.beginPath(); g.moveTo(p.q[0], p.q[1]); g.lineTo(q[0], q[1]); g.stroke(); } p = { t: n.t, q }; } }
    for (let i = vis.length - 1; i >= 0; i--) {
      const n = vis[i], miss = n.j === 'm' || n.broke, d = n.t - t, [x, y, s, a] = this.at(n.lane, n.state === 1 ? 0 : d, t, B), dd = warp(chart, d, t), lead = w('scan') + SW > .5 ? v.scanLead : v.L, hq = d / lead, md = d > 0 && n.state === 0 ? (this.mod.hidden ? Math.max(0, Math.min(1, (hq - .26) / .18)) : 1) * (this.mod.sudden ? Math.max(0, Math.min(1, (.5 - hq) / .12)) : 1) : 1, al = md * a * (d < 0 && n.state !== 1 && !n.end ? Math.max(0, 1 + d / .3) : 1) * (miss ? .35 : 1);
      if (n.end) {
        const from = Math.max(n.t, n.state === 1 ? t : n.t), k = Math.max(2, Math.ceil((n.end - from) / .035)); let pr = this.at(n.lane, from - t, t, B); g.strokeStyle = miss ? th.rail : this.soft[n.lane];
        for (let q = 1; q <= k; q++) { const c = this.at(n.lane, from + (n.end - from) * q / k - t, t, B); g.globalAlpha = md * (1 - PN) * Math.min(1, Math.max(pr[3], T > .5 ? a : c[3])); if (SW > .5 && (pr[1] < v.cy) !== (c[1] < v.cy)) g.globalAlpha = 0; if (g.globalAlpha > .03) { g.lineWidth = R * .95 * Math.min(pr[2], c[2] * 1.05); g.beginPath(); g.moveTo(pr[0], pr[1]); g.lineTo(c[0], c[1]); g.stroke(); } pr = c; }
      }
      if (al < .02) continue;
      if (RG > .02) {   // 링: 조각 폭만 한 호. 멀리 있어도 어느 조각인지 폭과 색으로 읽힌다
        const ls = seats[n.lane], rr = v.ringR(n.state === 1 ? 0 : dd), th2 = R * .34 * (.45 + .55 * rr / v.R);
        if (n.end) { g.globalAlpha = al * RG * .55; g.fillStyle = miss ? th.rail : this.soft[n.lane]; sector(g, v, ls, v.ringR(warp(chart, n.end - t, t)), rr); g.fill(); }
        const twin = (vis[i - 1] && n.t - vis[i - 1].t < .005) || (vis[i + 1] && vis[i + 1].t - n.t < .005);
        sector(g, v, ls, rr - th2, rr + th2); g.globalAlpha = al * RG; g.fillStyle = miss ? th.dim : th.lanes[n.lane]; g.fill(); if (twin) { g.strokeStyle = th.fg; g.lineWidth = 3; g.stroke(); }   // 동시에 누를 음은 테두리로 표시
      }
      if (PN > .02) {   // 패널: 가운데에서 자라 칸을 채운다
        const sz = q => v.ph * Math.max(0, Math.min(1, 1 - q / v.L)), h = sz(n.state === 1 ? 0 : dd); g.globalAlpha = al * PN; cell(g, x, y, h); g.fillStyle = miss ? th.rail : this.soft[n.lane]; g.fill(); g.strokeStyle = miss ? th.dim : th.lanes[n.lane]; g.lineWidth = 5; g.stroke();
        if (n.end) { const k = v.ph * Math.max(0, Math.min(1, (n.end - Math.max(t, n.t)) / (n.end - n.t))) * .8; cell(g, x, y, Math.min(h, k)); g.fillStyle = miss ? th.dim : th.lanes[n.lane]; g.globalAlpha *= .5; g.fill(); }
      }
      g.globalAlpha = al; shape(g, n.lane, x, y, R * s * .92); g.fillStyle = miss ? th.dim : th.lanes[n.lane]; g.fill(); g.lineWidth = 2; g.strokeStyle = th.bg; g.stroke();
      if (T > .05 && d > 0 && n.state === 0) { g.globalAlpha = al * T; g.strokeStyle = th.lanes[n.lane]; g.lineWidth = 3; shape(g, n.lane, x, y, R * s * (.92 + 2 * d / v.L)); g.stroke(); }
    }
    // 지뢰: 누르면 안 되는 음
    for (const m of chart.mines || []) { if (m.t < t - .15) continue; if (m.t > t + max) break; const [x, y, s, a] = this.at(m.lane, m.t - t, t, B), r = R * s * .72; if (a < .02) continue; g.globalAlpha = a * (m.t < t ? 1 + (m.t - t) / .15 : 1); g.fillStyle = th.bg; g.strokeStyle = th.fg; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 16; i++) { const q = i / 16 * Math.PI * 2 + t * 2, z = i % 2 ? r : r * 1.35; i ? g.lineTo(x + Math.cos(q) * z, y + Math.sin(q) * z) : g.moveTo(x + Math.cos(q) * z, y + Math.sin(q) * z); } g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - r * .4, y - r * .4); g.lineTo(x + r * .4, y + r * .4); g.moveTo(x + r * .4, y - r * .4); g.lineTo(x - r * .4, y + r * .4); g.stroke(); }
    // 암전: 치는 자리 둘레만 밝다
    const dk = power(chart, 'dark', t); if (dk > .01) { const P = [0, 1, 2, 3].map(l => this.at(l, 0, t, B)), mx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, my = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4, r = Math.max(...P.map(p => Math.hypot(p[0] - mx, p[1] - my))) + v.lw * (1.1 + pulse * .12), G = g.createRadialGradient(mx, my, r * .72, mx, my, r); G.addColorStop(0, th.bg + '00'); G.addColorStop(1, th.bg); g.globalAlpha = dk * .97; g.fillStyle = G; g.fillRect(-v.W, -v.H, v.W * 3, v.H * 3); }
    if (say && night) this.words(say, o, pulse, hy);   // 암전에서는 글만 떠오른다
    // 맞은 자리에서 퍼지는 고리
    this.fx = this.fx.filter(f => (f.a -= dt * 3.2) > 0);
    for (const f of this.fx) { g.globalAlpha = f.a; g.strokeStyle = th.lanes[f.lane]; g.lineWidth = f.j === 'pp' ? 4 : 2; shape(g, f.lane, f.x, f.y, R * f.s * (o.calm ? 1.25 : 1 + (1 - f.a) * (f.j === 'pp' ? 1.5 : .8))); g.stroke(); }
    if (tilt) g.restore();
    if (o.judge && o.judge.age < .6) { const J = o.judge; g.globalAlpha = Math.min(1, (0.6 - J.age) * 4); g.fillStyle = J.color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(v.lw * .3)}px system-ui`; const y = hy + v.lw * (w('ring') + SW > .5 ? .66 : .72); if (J.tag) { const a = g.measureText(J.text + ' ').width; g.font = `700 ${Math.round(v.lw * .24)}px system-ui`; const b = g.measureText(J.tag).width, x = v.cx - (a + b) / 2; g.textAlign = 'left'; g.fillStyle = J.tag === '[E]' ? th.lanes[3] : th.lanes[1]; g.fillText(J.tag, x + a, y); g.fillStyle = J.color; g.font = `700 ${Math.round(v.lw * .3)}px system-ui`; g.fillText(J.text, x, y); g.textAlign = 'center'; } else g.fillText(J.text, v.cx, y);
      if (J.sub) { g.fillStyle = th.fg; g.font = `600 ${Math.round(v.lw * .19)}px system-ui`; g.fillText(J.sub, v.cx, y + v.lw * .3); } }
    g.globalAlpha = 1;
  }
  /** 글자 기믹: 음보다 뒤, 음보다 옅게. 화면 폭에 맞춰 크기를 줄인다. */
  words(x, o, pulse, hy) {
    const { g, v, th } = this, C = Array.from(x.line), F = z => `900 ${z}px "Segoe UI Black","Malgun Gothic",system-ui,sans-serif`; let z = Math.min(v.H * .2, v.lw * 1.5); g.font = F(z); const w0 = g.measureText(x.line).width; if (w0 > v.W * .88 && x.style !== 'slide') { z *= v.W * .88 / w0; g.font = F(z); }
    const W = g.measureText(x.line).width, y = Math.max(z * .75, Math.min(v.H - z * .75, hy)), calm = o.calm; g.save(); g.fillStyle = th.fg; g.textBaseline = 'middle'; g.textAlign = 'left'; g.globalAlpha = .38 * x.a;
    if (x.style === 'slide' && !calm) g.fillText(x.line, v.W - (v.W + W) * x.k, y);
    else if (x.style === 'type' && !calm) { const n = Math.min(C.length, Math.ceil(x.k / .6 * C.length + .001)), s = C.slice(0, n).join(''); g.fillText(s, v.cx - W / 2, y); if (x.k < .6 || Math.floor(o.t / this.chart.spb * 2) % 2) g.fillRect(v.cx - W / 2 + g.measureText(s).width + z * .06, y - z * .42, z * .07, z * .84); }
    else if (x.style === 'wave' && !calm) C.forEach((c, i) => g.fillText(c, v.cx - W / 2 + g.measureText(C.slice(0, i).join('')).width, y + Math.sin(o.t / this.chart.spb * Math.PI - i * .7) * z * .16));
    else { const k = calm ? 1 : 1 + .4 * (1 - Math.min(1, x.at / (this.chart.spb * .3))) ** 2 + pulse * .06; g.translate(v.cx, y); g.scale(k, k); g.fillText(x.line, -W / 2, 0); }
    g.restore();
  }
  /** 부르고 답하기: 한 마디짜리 악보 위로 '지금' 이 지나간다 */
  echo(o, t, B, a) {
    const { g, v, th, chart } = this, spb = chart.spb, bar = spb * 4, sec = B.b.scene === 'echo' ? B.b : B.a, q = (t - sec.t) / bar, i = Math.max(0, Math.floor(q)), call = i % 2 === 0, base = sec.t + (i - i % 2) * bar;
    const w = Math.min(v.W * .84, v.lw * 7), x0 = v.cx - w / 2, y = v.H * .44, X = T => x0 + (T - base - (call ? 0 : bar)) / bar * w;
    g.globalAlpha = a; g.strokeStyle = th.rail; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke();
    for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(x0 + w * k / 4, y - 7); g.lineTo(x0 + w * k / 4, y + 7); g.stroke(); }
    for (const c of chart.calls) {
      if (c.t < base - .01 || c.t >= base + bar - .01 || (call && c.t > t)) continue;
      const age = t - c.t; if (call && age < .2) this.flash[c.lane] = Math.max(this.flash[c.lane], 1 - age * 5);
      if (!call && !o.showCalls) continue;
      const xx = x0 + (c.t - base) / bar * w; shape(g, c.lane, xx, y, v.r * .62); g.fillStyle = call ? th.lanes[c.lane] : this.soft[c.lane]; g.fill();
    }
    g.strokeStyle = th.now; g.lineWidth = 4; const nx = Math.max(x0, X(t)); g.beginPath(); g.moveTo(nx, y - v.r); g.lineTo(nx, y + v.r); g.stroke();
    g.fillStyle = call ? th.dim : th.fg; g.font = `700 ${Math.round(v.lw * .26)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(call ? o.words[0] : o.words[1], v.cx, y - v.r * 2.1);
  }
}
Stage.prototype.rails = { fall: 1, highway: 1, ring: 1, drum: .8, scan: .45, target: 0, path: 1, echo: 0, sweep: 0, panel: 0, line: 1, fan: 1 };
