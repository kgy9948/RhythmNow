// 재생과 시계. 게임 시간은 항상 '지금 귀에 들리는 소리' 기준이다.
export class Player {
  constructor() { this.ctx = null; this.src = []; this.cache = new Map(); this.playing = false; }
  init() {
    if (this.ctx) return this.ctx.resume();
    const c = this.ctx = new AudioContext({ latencyHint: 'interactive' });
    this.master = c.createGain(); this.hitG = c.createGain(); this.master.connect(c.destination); this.hitG.connect(c.destination);
    // 타격음은 곡 · 음 · 판정과 상관없이 늘 같은 소리다. 곡은 언제나 온전히 재생된다.
    const make = (sec, f) => { const b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / c.sampleRate, Math.random() * 2 - 1); return b; };
    this.tones = {
      click: make(.05, (x, n) => (Math.sin(x * 2 * Math.PI * 1500) * .6 + n * .4) * Math.exp(-x * 130)),
      clap: make(.14, (x, n) => n * .8 * (Math.exp(-x * 38) * .7 + (x < .024 ? Math.exp(-(x % .008) * 420) : 0) * .5)),
      drum: make(.16, (x, n) => Math.sin(2 * Math.PI * (150 * x + 3.2 * (1 - Math.exp(-x * 45)))) * Math.exp(-x * 26) + n * .25 * Math.exp(-x * 220)),
    };
    return c.resume();
  }
  volumes(m, h) { if (this.ctx) { this.master.gain.cancelScheduledValues(0); this.master.gain.value = m; this.hitG.gain.value = h * .6; } }
  buffer(ch, sr) { const b = this.ctx.createBuffer(ch.length, ch[0].length, sr); ch.forEach((d, i) => b.copyToChannel(d, i)); return b; }
  tap(when = 0, rate = 1) { const s = this.ctx.createBufferSource(); s.buffer = this.tones[this.tone] || this.tones.click; s.playbackRate.value = rate; s.connect(this.hitG); s.start(when); return s; }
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
