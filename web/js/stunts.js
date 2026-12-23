// 창 기믹: 게임 → Windows 셸로 신호만 보낸다. 셸이 없으면(브라우저) 아무 일도 하지 않는다.
export const host = globalThis.chrome?.webview || null;
export const send = (...a) => host?.postMessage(a.join('|'));
const BY = { fall: ['swap'], highway: ['sway'], ring: ['wall'], drum: ['icons'], scan: ['flip'], target: ['memo'], path: ['memo'], echo: ['toast'], sweep: ['swap'], panel: ['swap'], line: ['sway'], fan: ['icons'] };
export const KINDS = { sway: ['창 움직이기', 'Moving window'], split: ['창 나누기', 'Splitting window'], swap: ['나뉜 창 자리 바꾸기', 'Swapping split windows'], flip: ['창 뒤집기', 'Flipping window'], toast: ['우측 하단 알림', 'Notifications'], wall: ['바탕화면 배경', 'Desktop background'], icons: ['바탕화면 아이콘', 'Desktop icons'], memo: ['메모장', 'Notepad'] };
export const ABOUT = { sway: ['게임 창이 박자에 맞춰 움직입니다', 'The window moves with the beat'], split: ['레인마다 창 하나로 나뉩니다', 'One window per lane'], swap: ['나뉜 창이 서로 자리를 바꿉니다', 'The split windows trade places'], flip: ['창이 위아래로 뒤집힙니다', 'The window turns upside down'], toast: ['메아리의 미리 듣기가 알림으로 옵니다. 메아리 장면에서 쓰세요', 'Echo calls arrive as notifications. Use it in Echo scenes'], wall: ['바탕화면이 연주에 반응합니다', 'The desktop reacts to your playing'], icons: ['바탕화면 아이콘의 사본이 뛰어다닙니다', 'Copies of your desktop icons jump around'], memo: ['칠 때마다 메모장에 글이 적힙니다', 'Each hit types into Notepad'] };
export const MEMO = '창문을 열면 바람이 들어와\n한 글자씩 너에게 적는다\n\n놓친 박자는 괜찮아\n다음 박자가 벌써 오고 있어\n\n지금, 지금, 지금';

/** 장면마다 기믹 구간을 만든다. 장면이 바뀌는 앞뒤 한 박은 비운다. */
export function plan(chart, mode, off = {}) {
  if (!host || mode === 'off') return [];
  const pick = k => k === 'swap' && off.swap ? 'split' : k, okay = k => !off[k];
  if (chart.fx?.length) return chart.fx.filter(f => KINDS[f.type]).map(f => ({ type: pick(f.type), sec: 0, t: f.t, t0: f.t, end: Math.min(f.end, chart.dur - 1), on: false, text: f.text })).filter(f => okay(f.type));
  const own = chart.sections.some(s => s.stunt); if (mode === 'song' && !own) return [];
  const out = [];
  chart.sections.forEach((s, i) => { if (!own && (s.end - s.t < 6)) return; for (const type of (own ? s.stunt || [] : BY[s.scene]).map(pick)) if (okay(type)) out.push({ type, sec: i, t0: s.t, t: s.t + chart.spb, end: Math.min(s.end, chart.dur - 1) - chart.spb * (type === 'flip' ? 1 : .5), on: false, text: s.memo }); });
  return out;
}

export class Stunts {
  constructor(chart, stage, mode, off, rate = 1) { this.rate = rate;
    this.c = chart; this.stage = stage; this.list = plan(chart, mode, off); this.active = this.list.length > 0; this.flipped = false; this.timers = [];
    this.memo = this.list.filter(s => s.type === 'memo').map((s, k) => ({ s, text: (k ? '\n\n' : '') + (s.text?.trim() ? s.text : MEMO), n: chart.notes.filter(n => n.t >= s.t + .05 && n.t < s.end - .15).length, i: 0, p: 0 }));
    if (this.active) send('begin', [...new Set(this.list.map(s => s.type))].join(','));
  }
  has(type) { return this.list.some(s => s.type === type && s.on); }
  flip(v, fast) {
    if (this.flipped === v) return; this.flipped = v; const el = this.stage.c; clearTimeout(this.ft);
    if (fast) { el.style.transform = ''; return; }
    send('flip', 420); this.ft = setTimeout(() => el.style.transform = v ? 'scaleY(-1)' : '', 210);
  }
  tick(t) {
    if (!this.active) return;
    for (const s of this.list) {
      const on = t >= s.t && t < s.end; if (on === s.on) continue; s.on = on;
      if (s.type === 'flip') this.flip(on);
      else if (on) send('on', s.type, (this.c.spb * 1000 / this.rate).toFixed(2), ((t - s.t0) / this.c.spb).toFixed(3), s.type === 'split' || s.type === 'swap' ? this.crops(t) : '');
      else send('off', s.type);
    }
    // 메아리의 '부르기' 는 우측 하단 알림으로 온다
    if (this.has('toast')) { for (const c of this.c.calls) if (c.t <= t && c.t > (this.pt ?? t)) send('call', c.lane); }
    this.pt = t;
  }
  /** 레인 네 개를 각각의 창으로 잘라 낼 자리 (물리 픽셀) */
  crops(t) {
    const v = this.stage.v, d = devicePixelRatio || 1; let sc = this.c.sections[0]; for (const s of this.c.sections) if (s.t <= t + .05) sc = s;
    if (sc.scene !== 'fall') return [0, 1, 2, 3].map(l => [v.W * l / 4, 0, v.W / 4, v.H].map(x => Math.floor(x * d)).join(',')).join(';');   // 레인이 곧지 않은 장면은 화면을 넷으로
    return [0, 1, 2, 3].map(l => [v.cx + (l - 2) * v.lw, 0, v.lw, v.H].map(x => Math.round(x * d)).join(',')).join(';');
  }
  hit(lane, miss, t) {
    if (!this.active || !this.list.some(s => s.on)) return; send(miss ? 'miss' : 'hit', lane);
    const m = this.memo.find(m => m.s.on); if (!m) return;
    m.i++; const to = Math.min(m.text.length, Math.ceil(m.text.length * m.i / Math.max(1, m.n))), s = m.text.slice(m.p, to); m.p = to;
    send('type', encodeURIComponent(miss ? s.replace(/\S/g, '·') : s));
  }
  /** 일시정지 · 종료: 전부 제자리로. 다시 이어지면 tick 이 필요한 것만 다시 켠다. */
  stop() { if (!this.active) return; for (const s of this.list) s.on = false; this.flip(false, true); this.pt = undefined; send('stop'); }
  end() { this.stop(); if (this.active) send('end'); this.active = false; }   // 끝난 뒤에는 다시 켜지지 않는다
}
