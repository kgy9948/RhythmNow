// 사용자 음악 분석: 스펙트럼 변화량 → 박자(BPM · 첫 박) → 1/4박 격자 위의 음.
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, h = len >> 1;
    for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += len) { const x = re[i + h] * c - im[i + h] * s, y = re[i + h] * s + im[i + h] * c; re[i + h] = re[i] - x; im[i + h] = im[i] - y; re[i] += x; im[i] += y; } }
  }
}
export function analyze(pcm, sr, progress = () => {}) {
  const W = 1024, hop = Math.round(sr / 100), fps = sr / hop, F = Math.max(0, Math.floor((pcm.length - W) / hop));
  if (F < 1000) throw new Error('short');
  const flux = new Float32Array(F), low = new Float32Array(F), cent = new Float32Array(F), win = new Float32Array(W).map((_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / W));
  const H = 512; let prev = new Float32Array(H), cur = new Float32Array(H); const re = new Float32Array(W), im = new Float32Array(W), lowBin = Math.ceil(160 * W / sr);
  for (let f = 0; f < F; f++) {
    for (let i = 0; i < W; i++) { re[i] = pcm[f * hop + i] * win[i]; im[i] = 0; }
    fft(re, im); let s = 0, l = 0, c = 0;
    for (let k = 1; k < H; k++) { cur[k] = Math.log1p(20 * Math.sqrt(re[k] * re[k] + im[k] * im[k])); const d = cur[k] - prev[k]; if (d > 0) { s += d; if (k <= lowBin) l += d; c += d * Math.log2(k); } }
    flux[f] = s; low[f] = l * H / lowBin; cent[f] = s ? c / s : 0; [prev, cur] = [cur, prev]; if (f % 2000 === 0) progress(f / F * .8);
  }
  // 주변 평균을 빼고 크기를 고르게
  const norm = x => { const o = new Float32Array(F), R = Math.round(fps * .4); let sum = 0, c = 0; for (let i = 0; i < Math.min(R, F); i++) { sum += x[i]; c++; } for (let i = 0; i < F; i++) { if (i + R < F) { sum += x[i + R]; c++; } if (i - R > 0) { sum -= x[i - R - 1]; c--; } o[i] = Math.max(0, x[i] - sum / c); } let v = 0; for (const e of o) v += e * e; v = Math.sqrt(v / F) || 1; return o.map(e => e / v); };
  const on = norm(flux), lo = norm(low), mix = on.map((v, i) => v + lo[i] * .7);
  // 자기상관으로 대략의 BPM → 빗살로 정밀화
  let best = 0, bpm0 = 120;
  const ac = lag => { let s = 0; const a = Math.floor(lag), fr = lag - a; for (let i = 0; i + a + 1 < F; i++) s += mix[i] * (mix[i + a] * (1 - fr) + mix[i + a + 1] * fr); return s / (F - a); };
  for (let b = 68; b <= 184; b += .5) { const g = 60 / b * fps, w = Math.exp(-.5 * (Math.log2(b / 122) / .75) ** 2), v = (ac(g) + .6 * ac(g * 2) + .5 * ac(g * 4)) * w; if (v > best) { best = v; bpm0 = b; } }
  const comb = (b, x = mix) => { const g = 60 / b * fps, bins = new Float32Array(64); for (let i = 0; i < F; i++) if (x[i] > .5) bins[Math.floor((i / g % 1) * 64)] += Math.min(x[i], 4); let m = 0, k = 0; for (let i = 0; i < 64; i++) { const v = bins[(i + 63) % 64] * .5 + bins[i] + bins[(i + 1) % 64] * .5; if (v > m) { m = v; k = i; } } return [m, (k + .5) / 64 * g]; };
  let bs = 0, bpm = bpm0, ph = 0;
  for (let b = bpm0 - 1.5; b <= bpm0 + 1.5; b += .01) { const [m, p] = comb(b); if (m > bs) { bs = m; bpm = b; ph = p; } }
  if (Math.abs(bpm - Math.round(bpm)) < .06) { const [m, p] = comb(Math.round(bpm)); if (m > bs * .97) { bpm = Math.round(bpm); ph = p; } }
  progress(.9);
  // 네 박 가운데 저음이 가장 센 박을 첫 박으로
  const g = 60 / bpm * fps; let dbest = -1, d0 = 0;
  for (let d = 0; d < 4; d++) { let s = 0; for (let i = ph + d * g; i < F; i += 4 * g) { const c = Math.round(i); s += Math.max(lo[c - 1] || 0, lo[c] || 0, lo[c + 1] || 0); } if (s > dbest * 1.02) { dbest = s; d0 = d; } }
  const LAG = (W * .72) / sr, start = ph + d0 * g, onsets = [], g4 = g / 4;   // 창 길이 때문에 늦는 만큼 보정
  for (let k = -Math.floor(start / g4); start + k * g4 < F - 3; k++) {
    const c = start + k * g4; let m = 0, at = c; for (let i = Math.max(1, Math.round(c - 3)); i <= c + 3; i++) if (mix[i] > m) { m = mix[i]; at = i; }
    if (m > .3) onsets.push({ g: k, t: (c * .7 + at * .3) / fps + LAG, s: m, pitch: cent[Math.round(at)] * 12 });
  }
  progress(1);
  return { bpm, phase: ((start % (4 * g)) / fps) + LAG, onsets, dur: pcm.length / sr };
}
