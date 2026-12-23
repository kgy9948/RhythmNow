// 순수 JS 신스: 샘플 파일 없이 곡을 두 트랙(반주 / 플레이어 파트)으로 렌더링한다.
import { layout } from './songs.js';
const TAU = Math.PI * 2, hz = n => 440 * 2 ** ((n - 69) / 12);

export function render(song, sr = 44100, progress = () => {}) {
  const L = layout(song), N = Math.ceil(L.dur * sr), buf = () => [new Float32Array(N), new Float32Array(N)];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
  const back = buf(), lead = buf(), music = buf(), send = buf(), lsend = buf();
  const blep = (p, d) => p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0;

  // 한 음: 파형 + 상태변수 저역 필터 + 엔벌로프
  function tone(bus, fx, t, dur, n, o) {
    const s0 = Math.floor(t * sr), rel = o.rel ?? .08, len = Math.min(N - s0, Math.floor((dur + rel) * sr));
    const vs = o.det ? [-o.det, 0, o.det] : [0];
    vs.forEach((dt, vi) => {
      const f = hz(n + dt), d = f / sr; let p = (vi * .37) % 1, lp = 0, bp = 0;
      const pan = vs.length > 1 ? (vi - 1) * .6 : (o.pan || 0), gl = o.g * Math.min(1, 1 - pan) / vs.length ** .6, gr = o.g * Math.min(1, 1 + pan) / vs.length ** .6;
      // 지수 감쇠는 곱셈으로, 필터 계수는 32샘플마다 (매 샘플 exp / sin 을 부르면 몇 배 느리다)
      const m6 = Math.exp(-6 / sr), m9 = Math.exp(-9 / sr), md = Math.exp(-(o.dec || 0) / sr), q = o.q || .9, att = o.att || .003, sd = o.send || 0;
      let e6 = o.idx || 2, e9 = .25, ed = 1, k = 0;
      const w = o.w === 'fm' ? 0 : o.w === 'sin' ? 1 : o.w === 'sq' ? 2 : 3, ratio = o.ratio || 1, cut = o.cut || 0, env = o.env || 0, fd = o.fd || 8, b0 = bus[0], b1 = bus[1], f0 = fx[0], f1 = fx[1], sl = gl * sd, sr1 = gr * sd, kc = 2 * Math.PI / sr, kmax = 2 * Math.sin(Math.PI * .22);
      for (let i = 0; i < len; i++) {
        const x = i / sr; p += d; if (p >= 1) p -= 1;
        let v;
        if (w === 0) { v = Math.sin(TAU * p + Math.sin(TAU * p * ratio) * e6) + Math.sin(TAU * p * 2) * e9; e6 *= m6; e9 *= m9; }
        else if (w === 1) v = Math.sin(TAU * p) + .18 * Math.sin(TAU * p * 2);
        else if (w === 2) { let q = p + .5; if (q >= 1) q -= 1; v = (p < .5 ? 1 : -1) + blep(p, d) - blep(q, d); v *= .7; }
        else v = 2 * p - 1 - blep(p, d);
        if (cut) {
          if (!(i & 31)) { const fc = cut + env * Math.exp(-x * fd); k = fc > .22 * sr ? kmax : 2 * Math.sin(kc * fc * .5); }
          lp += k * bp; const hp = v - lp - q * bp; bp += k * hp; v = lp;
        }
        const a = (x < att ? x / att : 1) * ed * (x > dur ? Math.max(0, 1 - (x - dur) / rel) : 1);
        v *= a; ed *= md; const j = s0 + i;
        b0[j] += v * gl; b1[j] += v * gr;
        if (sd) { f0[j] += v * sl; f1[j] += v * sr1; }
      }
    });
  }
  // 화음: 1 kHz 아래만 남기는 소리라 절반 샘플레이트로 만들고, 필터는 좌우 하나씩만 쓴다
  function pad(c, cut) {
    const h = sr / 2, s0 = Math.floor(c.t * sr), dur = c.dur * .96, rel = .3, n = Math.min((N - s0) >> 1, Math.floor((dur + rel) * h)); if (n < 2) return;
    const l = new Float32Array(n), r = new Float32Array(n), g = .062 * c.gain / 3 ** .6;
    c.tones.forEach((tn, i) => { for (let v = 0; v < 3; v++) {
      const d = hz(tn + (v - 1) * .09) / h, pan = (i - 1) * .3 + (v - 1) * .5, gl = g * Math.min(1, 1 - pan), gr = g * Math.min(1, 1 + pan); let p = (v * .37 + i * .21) % 1;
      for (let k = 0; k < n; k++) { p += d; if (p >= 1) p -= 1; const x = 2 * p - 1 - blep(p, d); l[k] += x * gl; r[k] += x * gr; }
    } });
    const k = 2 * Math.sin(Math.PI * cut / h), ka = 1 / (.09 * h), kd = dur * h, kr = 1 / (rel * h);
    for (let c2 = 0; c2 < 2; c2++) {
      const a = c2 ? r : l, o = music[c2], f = send[c2]; let lp = 0, bp = 0, pv = 0;
      for (let i = 0; i < n; i++) {
        lp += k * bp; bp += k * (a[i] - lp - .9 * bp); const v = lp * Math.min(1, i * ka) * (i > kd ? Math.max(0, 1 - (i - kd) * kr) : 1), m = (v + pv) * .5, j = s0 + i * 2;
        o[j] += m; o[j + 1] += v; f[j] += m * .4; f[j + 1] += v * .4; pv = v;
      }
    }
  }
  // 드럼은 소리마다 한 번만 만들어 두고 섞는다
  const shots = {};
  function drum(bus, t, k, g = 1) {
    const q = shots[k] ||= shot(k), s0 = Math.floor(t * sr), n = Math.min(q.o.length, N - s0), [a, b] = bus, w = q.w * g;
    for (let i = 0, j = s0; i < n; i++, j++) { const v = q.o[i] * g; a[j] += v; b[j] += v; }
    if (w) { const [c, d] = send; for (let i = 0, j = s0; i < n; i++, j++) { const v = q.o[i] * w; c[j] += v; d[j] += v; } }
  }
  function shot(k) {
    const len = (sr * (k === 'k' || k === 'T' || k === 'R' ? .32 : k === 'h' ? .05 : .2)) | 0, o = new Float32Array(len), w = k === 'c' ? .25 : k === 's' ? .12 : 0;
    let ph = 0, lp = 0, bp = 0, hpz = 0;
    for (let i = 0; i < len; i++) {
      const x = i / sr, ns = rnd(); let v = 0;
      if (k === 'k') { ph += (46 + 150 * Math.exp(-x * 38)) / sr; v = Math.sin(TAU * ph) * Math.exp(-x * 9) * .95 + ns * Math.exp(-x * 400) * .25; }
      else if (k === 'T') { ph += (82 + 90 * Math.exp(-x * 30)) / sr; v = Math.sin(TAU * ph) * Math.exp(-x * 10) + ns * Math.exp(-x * 160) * .3; }
      else if (k === 'R') { ph += (330 + 220 * Math.exp(-x * 60)) / sr; v = Math.sin(TAU * ph) * Math.exp(-x * 26) * .6 + ns * Math.exp(-x * 70) * .45; }
      else {
        const f = k === 'c' ? .17 : .2; lp += f * bp; bp += f * (ns - lp - .7 * bp); const hp = ns - hpz; hpz = ns;
        if (k === 'h') v = hp * Math.exp(-x * 75) * .16;
        else if (k === 'c') { v = bp * (x < .022 ? Math.exp(-(x % .011) * 260) : Math.exp(-(x - .022) * 22)) * .75; }
        else { ph += 185 / sr; v = bp * Math.exp(-x * 20) * .75 + Math.sin(TAU * ph) * Math.exp(-x * 28) * .4; }
      }
      o[i] = v * Math.min(1, (len - i) / 200);
    }
    return { o, w };
  }
  const LEAD = {
    pluck: { w: 'saw', det: .07, cut: 900, env: 4200, fd: 9, dec: 2.4, g: .44, send: .3, rel: .15 },
    saw: { w: 'saw', det: .11, cut: 1800, env: 3600, fd: 5, dec: 1.5, g: .27, send: .35, rel: .14 },
    ep: { w: 'fm', ratio: 1, idx: 1.5, dec: 2.2, g: .27, send: .3, rel: .25, att: .004 },
    bell: { w: 'fm', ratio: 3, idx: .9, dec: 1.9, g: .3, send: .45, rel: .4, att: .002 },
    square: { w: 'sq', det: .06, cut: 1500, env: 4200, fd: 8, dec: 1.8, g: .25, send: .28, rel: .1 },
    organ: { w: 'sin', det: .05, dec: .5, g: .29, send: .28, rel: .08, att: .006 },
    brass: { w: 'saw', det: .08, cut: 700, env: 3000, fd: 4, dec: 1.3, g: .32, send: .32, rel: .12, att: .018 },
    chip: { w: 'sq', cut: 5200, dec: 2.2, g: .2, send: .22, rel: .05, att: .002 },
  }[song.lead];
  const BASS = {
    round: { w: 'sin', dec: 1.2, g: .4 },
    pulse: { w: 'saw', cut: 260, env: 1100, fd: 14, dec: 2, g: .42 },
    growl: { w: 'sq', cut: 300, env: 900, fd: 6, dec: .8, q: .5, g: .36 },
  }[song.bass];

  for (const c of L.chords) pad(c, song.lead === 'ep' || song.lead === 'bell' ? 700 : 1100);
  progress(.35);
  for (const b of L.bass) tone(music, send, b.t, b.dur, b.n, { ...BASS, rel: .05 });
  progress(.5);
  for (const n of L.lead) tone(n.call ? back : lead, n.call ? send : lsend, n.t, Math.min(n.dur * .92, 2.5), n.n + 12, LEAD);
  progress(.75);
  for (const h of L.hits) drum(lead, h.t, h.in ? 'T' : 'R', h.big ? 1 : .75);
  for (const d of L.drums) drum(back, d.t, d.k, d.soft ? .5 : d.k === 'h' && d.st % 4 ? .7 : .9);
  // 킥에 맞춘 사이드체인
  const duck = new Float32Array(N).fill(1), dl = .2 * sr | 0;
  for (const d of L.drums) if (d.k === 'k') { const s = d.t * sr | 0; for (let i = 0; i < dl && s + i < N; i++) duck[s + i] = Math.min(duck[s + i], .35 + .65 * i / dl); }
  for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) back[c][i] += music[c][i] * duck[i];
  // 점 8분 딜레이 + 짧은 잔향
  for (const [bus, fx] of [[back, send], [lead, lsend]]) for (let c = 0; c < 2; c++) {
    const x = fx[c], y = bus[c], dly = Math.round(L.spb * .75 * sr) + c * 211, e = new Float32Array(N);
    for (let i = 0; i < N; i++) { e[i] = x[i] + (i >= dly ? e[i - dly] * .38 : 0); if (i >= dly) y[i] += e[i - dly] * .45; }
    for (const d0 of [1557, 1617, 1491, 1422]) {   // 빗살 하나씩 처음부터 끝까지 (메모리를 차례로 읽어 빠르다)
      const d = d0 + c * 23, b = new Float32Array(d); let p = 0, z = 0;
      for (let i = 0; i < N; i++) { const o = b[p]; z += (o - z) * .6; b[p] = x[i] + z * .8 + 1e-18; if (++p === d) p = 0; y[i] += o * .1; }
    }
  }
  for (const b of [back, lead]) for (let c = 0; c < 2; c++) { const a = b[c]; for (let i = 0; i < N; i++) { const f = i > N - sr ? (N - i) / sr : 1; const v = Math.max(-3, Math.min(3, a[i] * 1.05)), q = v * v; a[i] = v * (27 + q) / (27 + 9 * q) * .72 * f; } }
  progress(1);
  return { back, lead, dur: L.dur, sr };
}
