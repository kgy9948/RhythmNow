// 장면 = 투영. 모든 음은 (남은 시간, 레인)뿐이고, 장면이 그것을 화면 위 (x, y, 크기, 투명도)로 바꾼다.
// 장면 전환은 두 투영의 보간이라, 낙하 레인이 그대로 휘어 링이 된다.
export const SCENES = {
  fall:    { ko: '낙하', en: 'FALL',    hintKo: '선에 닿을 때', hintEn: 'when it meets the line', rail: 1 },
  highway: { ko: '도로', en: 'HIGHWAY', hintKo: '눈앞에 왔을 때', hintEn: 'when it reaches you', rail: 1 },
  ring:    { ko: '링',   en: 'RING',    hintKo: '바깥 원에 닿을 때', hintEn: 'when it reaches the outer circle', rail: 1 },
  drum:    { ko: '북',   en: 'DRUM',    hintKo: '왼쪽 문에 닿을 때', hintEn: 'when it meets the left gate', rail: .7 },
  scan:    { ko: '스캔', en: 'SCAN',    hintKo: '음은 멈춰 있고, 선이 지나갈 때', hintEn: 'notes stay still, the line comes to them', rail: .5 },
  target:  { ko: '과녁', en: 'TARGET',  hintKo: '바깥 고리가 겹칠 때', hintEn: 'when the outer ring closes in', rail: 0 },
  path:    { ko: '길',   en: 'PATH',    hintKo: '길 위에서 만날 때', hintEn: 'when you meet it on the road', rail: .8 },
  sweep:   { ko: '왕복', en: 'SWEEP',   hintKo: '위는 오른쪽으로, 아래는 왼쪽으로. 선이 지나갈 때', hintEn: 'top goes right, bottom goes left, when the line passes', rail: 0 },
  panel:   { ko: '패널', en: 'PANEL',   hintKo: '칸이 가득 찰 때', hintEn: 'when the panel fills up', rail: 0 },
  line:    { ko: '기운 선', en: 'TILT LINE', hintKo: '움직이는 선에 닿을 때', hintEn: 'when it meets the moving line', rail: 1 },
  fan:     { ko: '부채', en: 'FAN',     hintKo: '아래 호에 닿을 때', hintEn: 'when it reaches the arc', rail: 1 },
  echo:    { ko: '메아리', en: 'ECHO',  hintKo: '한 마디 듣고, 그대로 따라 치기', hintEn: 'listen for a bar, then play it back', rail: 0 },
};
export const ANG = [135, 225, 315, 405].map(d => d * Math.PI / 180);   // 링: 왼쪽 아래 · 왼쪽 위 · 오른쪽 위 · 오른쪽 아래, 네 조각
const ang = l => (135 + 90 * l) * Math.PI / 180;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;

export class View {
  constructor() { this.resize(800, 600); }
  resize(W, H) {
    this.W = W; this.H = H; this.tall = H > W; this.cx = W / 2; this.cy = H * .5;
    this.lw = Math.min(W * .21, H * .135); this.r = this.lw * .3; const fit = m => Math.min(this.lw * m, (W / 2 - this.r * 1.75) / 1.5); this.wide = fit(1.45); this.pad = fit(1.35); this.spread = fit(1.65); this.hitY = H * .82; this.top = -this.r * 2;
    this.R = Math.min(W * .43, H * .4); this.road = null; this.pw = Math.min(this.lw * 1.75, (W / 2 - 10) / 2); this.ph = this.pw * .46; this.Rf = Math.min(W * .44, H * .66); this.fy = H * .17;
  }
  /** speed: 배속, spb: 한 박(초), dur: 곡 길이 */
  song(spb, dur, speed) { this.spb = spb; this.dur = dur; this.L = 1.5 / speed; this.page = spb * (spb * 4 >= 1.7 ? 4 : 8); this.speed = speed; this.scanLead = clamp(this.page * .55 / speed, .7, this.page * .9); this.road = null; }
  lead(scene) { return scene === 'scan' || scene === 'sweep' ? this.page * 1.6 : scene === 'path' ? this.L * 2 : scene === 'drum' ? this.L * 1.25 : this.L; }
  roadAt(T) {
    if (!this.road) {   // 방향을 적분해 구불구불한 길을 만든다
      const n = Math.ceil((this.dur + 12) * 50), p = this.road = new Float32Array(n * 3), base = this.tall ? -Math.PI / 2 : 0; let x = 0, y = 0;
      for (let i = 0; i < n; i++) { const b = (i / 50 - 4) / this.spb, a = base + (this.tall ? .5 : .85) * Math.sin(b * Math.PI / 4) + (this.tall ? .2 : .35) * Math.sin(b * Math.PI / 2.5); p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = a; x += Math.cos(a) / 50; y += Math.sin(a) / 50; }
    }
    const f = clamp((T + 4) * 50, 0, this.road.length / 3 - 2), i = f | 0, k = f - i, p = this.road, o = i * 3;
    return [lerp(p[o], p[o + 3], k), lerp(p[o + 1], p[o + 4], k), lerp(p[o + 2], p[o + 5], k)];
  }
  /** 기운 선: 지금 선의 높이와 기울기 */
  tilt(t) { const b = t / this.spb * Math.PI; return [this.H * (.68 + .08 * Math.sin(b / 8)), .24 * Math.sin(b / 4) * (this.tall ? .6 : 1)]; }
  /** 링: 안쪽 작은 원에서 제자리로 커진 뒤, 바깥 원까지 같은 빠르기로 나간다 */
  ringR(dt) { return this.R * (.38 + .62 * Math.max(0, 1 - dt / (this.L * .82))); }
  waveY(T) { return this.cy + this.H * .24 * Math.sin(T / this.spb * Math.PI / 4); }
  proj(scene, lane, dt, t, sec) {
    const { cx, cy, lw, H, W } = this, c = lane - 1.5, p = dt / this.L, fade = clamp((1 - p) * 6);
    switch (scene) {
      case 'fall': return [cx + c * lw, this.hitY - p * (this.hitY - this.top), 1, 1];
      case 'highway': { const s = 1 / (1 + Math.max(p, -.12) * 5), h = H * .2; return [cx + c * this.wide * s, h + (H * .86 - h) * s, 1.25 * s, fade]; }
      case 'ring': { const r = this.ringR(dt), a = ang(lane); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, .3 + .7 * clamp(r / this.R) * clamp((1 - p) * 5), clamp((1 - p) * 8)]; }
      case 'drum': { const x = this.tall ? W * .2 : W * .22; return [x + dt / (this.L * 1.25) * (W * 1.06 - x), cy + c * lw * .66, 1.08, 1]; }
      case 'scan': {
        const at = T => { const f = (T - sec.t) / this.page, i = Math.floor(f), q = f - i; return [i, i & 1 ? 1 - q : q]; }, y = at(t + dt)[1], q = 1 - Math.max(0, dt) / this.scanLead;   // 페이지를 통째로 펼치지 않고, 선이 다가오는 차례대로 나타나 커진다
        return [cx + c * this.spread, H * .17 + y * H * .66, .55 + .45 * clamp(q / .6), clamp(q * 5) * (.3 + .7 * clamp(q / .6))];
      }
      case 'sweep': {   // 두 단: 위는 왼쪽에서 오른쪽, 아래는 오른쪽에서 왼쪽으로 훑는다
        const f = (t + dt - sec.t) / this.page, i = Math.floor(f + 1e-9), k = f - i, low = i & 1, q = 1 - Math.max(0, dt) / this.scanLead;
        return [W * .07 + W * .86 * (low ? 1 - k : k), H * (low ? .71 : .29) + c * H * .092, (.55 + .45 * clamp(q / .6)) * .95, clamp(q * 5) * (.3 + .7 * clamp(q / .6))];
      }
      case 'panel': { const q = clamp(1 - p); return [cx + c * this.pw, cy, .3 + .75 * q, clamp(q * 6)]; }
      case 'line': { const [y0, a] = this.tilt(t), x = c * lw * 1.1, y = -p * H * .82; return [cx + x * Math.cos(a) - y * Math.sin(a), y0 + x * Math.sin(a) + y * Math.cos(a), 1, fade]; }
      case 'fan': { const r = this.Rf * (.1 + .9 * (1 - p)), a = (150 - 40 * lane) * Math.PI / 180; return [cx + Math.cos(a) * r, this.fy + Math.sin(a) * r, .25 + .8 * clamp(1 - p), fade]; }
      case 'target': return [cx + c * this.spread, this.waveY(t + dt), 1.1, clamp((1 - p) * 3)];
      case 'path': {
        const o = this.roadAt(t), q = this.roadAt(t + dt), k = Math.max(W, H) * .42 * this.speed ** .7, ax = this.tall ? cx : W * .24, ay = this.tall ? H * .72 : cy, n = c * lw * .6;
        return [ax + (q[0] - o[0]) * k - Math.sin(q[2]) * n, ay + (q[1] - o[1]) * k + Math.cos(q[2]) * n, .92, clamp((2 - p) * 3)];
      }
      default: return [cx + c * this.pad, H * .68, 1.3, 0];
    }
  }
  /** '지금' 선: 장면마다 직선이었다가 원이 되기도 하는 하나의 곡선 */
  nowLine(scene, u, t, sec) {
    const { cx, cy, lw, W, H } = this, x = (u - .5) * 4.4;
    switch (scene) {
      case 'fall': return [cx + x * lw, this.hitY];
      case 'highway': return [cx + x * this.wide, H * .86];
      case 'ring': { const a = Math.PI / 2 + u * Math.PI * 2; return [cx + Math.cos(a) * this.R, cy + Math.sin(a) * this.R]; }
      case 'drum': return [this.tall ? W * .2 : W * .22, cy + x * lw * .8];
      case 'scan': return [cx + (u - .5) * Math.min(W * .96, lw * 8), this.proj('scan', 0, 0, t, sec)[1]];
      case 'sweep': { const a = this.proj('sweep', 0, 0, t, sec), b = this.proj('sweep', 3, 0, t, sec); return [a[0], lerp(a[1], b[1], u * 1.4 - .2)]; }
      case 'panel': return [cx + (u - .5) * this.pw * 4, cy + this.ph * 1.35];
      case 'line': { const [y0, a] = this.tilt(t), w = (u - .5) * Math.max(W, H) * 1.6; return [cx + w * Math.cos(a), y0 + w * Math.sin(a)]; }
      case 'fan': { const a = (168 - 156 * u) * Math.PI / 180; return [cx + Math.cos(a) * this.Rf, this.fy + Math.sin(a) * this.Rf]; }
      case 'target': return [cx + (u - .5) * Math.min(W * .9, lw * 7), H * .93];
      case 'path': { const a = this.proj('path', 0, 0, t, sec), b = this.proj('path', 3, 0, t, sec); return [lerp(a[0], b[0], u * 1.8 - .4), lerp(a[1], b[1], u * 1.8 - .4)]; }
      default: return [cx + x * this.pad, H * .84];
    }
  }
}

/** 시각 t 에 어떤 장면을 얼마나 섞을지. 경계 앞뒤 0.8박 동안 부드럽게 넘어간다. */
export function blendAt(secs, t, spb, instant) {
  let i = 0; while (i < secs.length - 1 && secs[i + 1].t <= t) i++;
  const h = spb * .8, a = secs[i], n = secs[i + 1], p = secs[i - 1], sm = x => x * x * (3 - 2 * x);
  if (!instant && n && n.scene !== a.scene && t > n.t - h) return { a, b: n, k: sm((t - n.t + h) / (2 * h)), i };
  if (!instant && p && p.scene !== a.scene && t < a.t + h) return { a: p, b: a, k: sm((t - a.t + h) / (2 * h)), i };
  return { a, b: a, k: 0, i };
}
