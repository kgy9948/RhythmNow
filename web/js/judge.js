// 판정. 그림과 무관하게 (시간, 레인)만 본다.
// pp = P!, p = P, g = G, b = B, m = M.  B 와 M 은 콤보가 끊긴다.
export const WIN = { easy: { pp: .04, p: .075, g: .115, b: .15 }, normal: { pp: .025, p: .05, g: .08, b: .115 }, hard: { pp: .016, p: .033, g: .058, b: .09 } };
export const MAX = 500000;   // 만점
/** 정확도 표기: 소수점 두 자리, 버림 (만점이 아니면 100.00% 로 보이지 않게) */
export const pct = a => (Math.floor(a * 10000 + 1e-7) / 100).toFixed(2) + '%';
export const NAME = { pp: 'P!', p: 'P', g: 'G', b: 'B', m: 'M' };
const VAL = { pp: 1, p: .9, g: .6, b: .25, m: 0 };
export class Judge {
  constructor(chart, opt = {}) {
    this.notes = chart.notes.map(n => ({ ...n, state: 0, j: null }));   // 0 대기 1 누르는 중 2 끝
    this.sections = chart.sections; this.on = opt.on || (() => {}); this.w = WIN[opt.win] || WIN.normal; this.rate = opt.rate || 1;   // 배속이면 곡 시간으로 잰 폭도 같이 늘려 실제 ms 를 지킨다
    this.mines = (chart.mines || []).map(m => ({ ...m })); this.booms = 0;
    this.q = [0, 1, 2, 3].map(l => this.notes.filter(n => n.lane === l)); this.i = [0, 0, 0, 0]; this.hold = [null, null, null, null];
    this.units = this.notes.reduce((s, n) => s + (n.end ? 2 : 1), 0);
    this.sum = 0; this.done = 0; this.combo = 0; this.max = 0; this.count = { pp: 0, p: 0, g: 0, b: 0, m: 0 }; this.deltas = []; this.off = [0, 0];   // P! 가 아닌 것 중 빠름 · 느림
    this.bySec = chart.sections.map(() => [0, 0]);
  }
  win(n, k) { return this.w[k] * this.rate * (this.sections[n.sec]?.echo ? 1.35 : 1); }
  get score() { return this.units ? Math.round(MAX * this.sum / this.units) : 0; }
  get acc() { return this.done ? this.sum / this.done : 1; }
  give(n, j, d, tail) {
    this.sum += VAL[j]; this.done++; this.count[j]++;
    this.combo = j === 'm' || j === 'b' ? 0 : this.combo + 1; this.max = Math.max(this.max, this.combo);
    const b = this.bySec[n.sec]; if (b) { b[0] += VAL[j]; b[1]++; }
    if (d != null) { d /= this.rate; this.deltas.push(d); if (j !== 'pp') this.off[d < 0 ? 0 : 1]++; }
    this.on({ n, j, d, tail });
  }
  press(lane, t) {
    const n = this.q[lane][this.i[lane]], m = this.mines.find(m => !m.hit && m.lane === lane && Math.abs(m.t - t) < .055 * this.rate);
    if (m && !(n && Math.abs(n.t - t) <= Math.abs(m.t - t))) { m.hit = true; this.booms++; this.sum = Math.max(0, this.sum - .5); this.combo = 0; this.on({ n: { lane }, j: 'm', d: null, mine: true }); return null; }
    if (!n) return null;
    const d = t - n.t, a = Math.abs(d);
    if (a > this.win(n, 'b')) return null;
    const j = ['pp', 'p', 'g', 'b'].find(k => a <= this.win(n, k));
    this.i[lane]++; n.j = j;
    if (n.end) { n.state = 1; this.hold[lane] = n; } else n.state = 2;
    this.give(n, j, d); return j;
  }
  release(lane, t) {
    const n = this.hold[lane]; if (!n) return;
    this.hold[lane] = null; n.state = 2;
    if (t < n.end - .16) { n.broke = true; this.give(n, 'm', null, true); } else this.give(n, 'pp', null, true);
  }
  tick(t) {
    for (let l = 0; l < 4; l++) {
      const h = this.hold[l]; if (h && t >= h.end) this.release(l, t);
      let n; while ((n = this.q[l][this.i[l]]) && t > n.t + this.win(n, 'b')) {
        this.i[l]++; n.state = 2; n.j = 'm'; this.give(n, 'm', null); if (n.end) this.give(n, 'm', null, true);
      }
    }
  }
  auto(t, cb) { for (let l = 0; l < 4; l++) { let n; while ((n = this.q[l][this.i[l]]) && t >= n.t) { this.press(l, n.t); cb && cb(l, n); } } }
  result() {
    const a = this.units ? this.sum / this.units : 0, c = this.count, clean = !c.m && !c.b && !this.booms;
    const m = this.deltas.length ? this.deltas.reduce((x, y) => x + y, 0) / this.deltas.length : 0;
    const sd = Math.sqrt(this.deltas.reduce((x, y) => x + (y - m) ** 2, 0) / (this.deltas.length || 1));
    const grade = c.pp === this.units && !this.booms ? 'P!' : a >= .97 ? 'S' : a >= .9 ? 'A' : a >= .8 ? 'B' : a >= .65 ? 'C' : 'D';
    return { score: this.score, acc: a, grade, max: this.max, booms: this.booms, count: c, full: clean, mean: m, sd, early: this.off[0], late: this.off[1], bySec: this.bySec, deltas: this.deltas };
  }
}
