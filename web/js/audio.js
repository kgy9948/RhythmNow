// 재생과 시계. 게임 시간은 항상 '지금 귀에 들리는 소리' 기준이다.
// 타격음: [한국어, English, 길이(초), 만드는 법]. 녹음 파일 없이 식으로 만든다. x = 시각(초), n = 잡음 -1~1
const { sin, exp, PI } = Math, W = 2 * PI, hp = () => { let p = 0; return n => { const y = n - p; p = n; return y * .5; }; }, bell = (F, d) => x => F.reduce((s, [f, a, k]) => s + a * sin(W * f * x) * exp(-x * k), 0) * d;
export const TONES = {
  click: ['딱', 'Click', .05, () => (x, n) => (sin(x * W * 1500) * .6 + n * .4) * exp(-x * 130)],
  clap: ['박수', 'Clap', .14, () => (x, n) => n * .8 * (exp(-x * 38) * .7 + (x < .024 ? exp(-(x % .008) * 420) : 0) * .5)],
  drum: ['북', 'Drum', .16, () => (x, n) => sin(W * (150 * x + 3.2 * (1 - exp(-x * 45)))) * exp(-x * 26) + n * .25 * exp(-x * 220)],
  kick: ['킥', 'Kick', .2, () => (x, n) => sin(W * (52 * x + 4.6 * (1 - exp(-x * 34)))) * exp(-x * 17) * 1.1 + n * .15 * exp(-x * 400)],
  snare: ['스네어', 'Snare', .18, () => { const h = hp(); return (x, n) => sin(W * 190 * x) * .55 * exp(-x * 34) + h(n) * 1.1 * exp(-x * 26); }],
  rim: ['림', 'Rim', .06, () => (x, n) => (sin(W * 820 * x) * .6 + sin(W * 1750 * x) * .5) * exp(-x * 95) + n * .25 * exp(-x * 500)],
  hat: ['하이햇', 'Hi-hat', .07, () => { const h = hp(); return (x, n) => h(n) * 1.5 * exp(-x * 75); }],
  shaker: ['셰이커', 'Shaker', .1, () => { const h = hp(); return (x, n) => h(n) * 1.3 * Math.min(1, x / .012) * exp(-x * 45); }],
  wood: ['나무 블록', 'Wood block', .09, () => bell([[1050, .8, 62], [2640, .35, 95]], .9)],
  snap: ['손가락', 'Finger snap', .1, () => { const h = hp(); return (x, n) => h(n) * 1.4 * exp(-x * 90) + sin(W * 2100 * x) * .35 * exp(-x * 80); }],
  bell: ['종', 'Bell', .45, () => bell([[1318, .5, 8], [2637, .28, 11], [3951, .16, 16]], .9)],
  glass: ['유리', 'Glass', .3, () => bell([[2093, .5, 15], [3520, .3, 20], [5274, .18, 28]], .85)],
  marimba: ['마림바', 'Marimba', .28, () => bell([[523, .75, 17], [2093, .22, 45]], 1)],
  drop: ['물방울', 'Water drop', .14, () => x => sin(W * (520 * x + 2600 * x * x)) * exp(-x * 30) * .9],
  coin: ['동전', 'Coin', .24, () => x => (Math.sign(sin(W * (x < .06 ? 988 : 1319) * x)) * .32) * (x < .06 ? 1 : exp(-(x - .06) * 17))],
  blip: ['8비트', '8-bit', .07, () => x => Math.sign(sin(W * (880 - 3800 * x) * x)) * .36 * exp(-x * 34)],
  key: ['키보드', 'Keyboard', .07, () => (x, n) => n * .7 * exp(-x * 260) + sin(W * 340 * x) * .4 * exp(-x * 80) + (x > .032 ? n * .28 * exp(-(x - .032) * 320) : 0)],
  tick: ['시계', 'Clock', .04, () => (x, n) => (sin(W * 3200 * x) * .5 + n * .3) * exp(-x * 210)],
  none: ['소리 없음', 'Silent', 0, null],
};
export class Player {
  constructor() { this.ctx = null; this.src = []; this.cache = new Map(); this.playing = false; }
  init() {
    if (this.ctx) return this.ctx.resume();
    const c = this.ctx = new AudioContext({ latencyHint: 'interactive' });
    this.master = c.createGain(); this.hitG = c.createGain(); this.master.connect(c.destination); this.hitG.connect(c.destination);
    // 타격음은 곡 · 음 · 판정과 상관없이 늘 같은 소리다. 곡은 언제나 온전히 재생된다.
    const make = (sec, f) => { const b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / c.sampleRate, Math.random() * 2 - 1); return b; };
    this.tones = {}; for (const k in TONES) if (TONES[k][3]) this.tones[k] = make(TONES[k][2], TONES[k][3]());
    return c.resume();
  }
  volumes(m, h) { if (this.ctx) { this.master.gain.cancelScheduledValues(0); this.master.gain.value = m; this.hitG.gain.value = h * .6; } }
  buffer(ch, sr) { const b = this.ctx.createBuffer(ch.length, ch[0].length, sr); ch.forEach((d, i) => b.copyToChannel(d, i)); return b; }
  tap(when = 0, rate = 1) { const s = this.ctx.createBufferSource(); if (this.tone === 'none') return s; s.buffer = this.tones[this.tone] || this.tones.click; s.playbackRate.value = rate; s.connect(this.hitG); s.start(when); return s; }
  /** 스스로 울리는 타격음(자동 연주 · 에디터 · 메아리)을 음악과 같은 시계에 미리 예약한다. 화면에 맞춰 그때그때 울리면 출력 지연만큼(약 50 ms) 늦게 들린다. */
  cue(key, items, pitch) {
    if (!this.playing) return; const c = this.ctx, now = (c.currentTime - this.t0) * this.rate, from = this.cued.get(key) ?? this.pos0, to = now + .3 * this.rate; if (to <= from) return; this.cued.set(key, to);
    for (const n of items) if (n.t >= from && n.t < to && n.t > now - .03) this.src.push(this.tap(Math.max(c.currentTime, this.t0 + n.t / this.rate), pitch ? pitch(n) : 1));
  }
  start(track, pos, rate = 1) { this.rate = rate; this.pos0 = pos; this.cued = new Map();   // pos 가 음수면 그만큼 기다렸다 시작
    this.stop(); const c = this.ctx, at = c.currentTime + .08; this.t0 = at - pos / rate;
    for (const [b, out] of [[track.back, this.master], [track.lead, this.master]]) { if (!b) continue; const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(out); s.start(at + Math.max(0, -pos) / rate, Math.max(0, pos)); this.src.push(s); }
    this.playing = true;
  }
  stop() { this.loop = null; for (const s of this.src) { try { s.stop(); } catch { } s.disconnect(); } this.src = []; this.playing = false; }
  /** performance.now() 시각 → 들리고 있는 오디오 시각. 출력 시각표가 흔들려서 완만하게 따라간다. */
  heard(perf) {
    const c = this.ctx, o = c.getOutputTimestamp ? c.getOutputTimestamp() : null, p = performance.now();
    let raw = o && o.performanceTime > 0 && Math.abs(p - o.performanceTime) < 500 ? o.contextTime - o.performanceTime / 1000 : c.currentTime - (c.outputLatency || c.baseLatency || 0) - p / 1000;
    if (this.off == null || Math.abs(raw - this.off) > .06) this.off = raw; else this.off += (raw - this.off) * .04;
    return this.off + perf / 1000;
  }
  time(perf = performance.now()) { return (this.heard(perf) - this.t0) * this.rate; }
  /** 메뉴 소리: 짧은 음 몇 개 */
  ui(kind, vol = .4) { const c = this.ctx; if (!c || c.state !== 'running' || !vol) return; const N = { move: [[880, 0]], ok: [[660, 0], [990, .06], [1320, .12]], back: [[660, 0], [440, .07]], win: [[523, 0], [659, .09], [784, .18], [1047, .27]], fail: [[330, 0], [262, .16], [196, .32]], count: [[740, 0]] }[kind]; for (const [f, d] of N) { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + d; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(vol * .35, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .18); } }
  fade(to, sec) { if (!this.ctx) return; const g = this.master.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + sec); }
}
