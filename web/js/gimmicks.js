// 플레이 기믹: 창이 필요 없어 브라우저에서도 된다. 판정 시각은 절대 바꾸지 않고, 보이는 방법만 흔든다.
export const GIMS = {
  cut:   { ko: '레인 제거', en: 'Lane removal', dko: '레인 하나가 사라지고 음이 남은 레인으로 옮겨집니다', den: 'One lane vanishes and its notes move over' },
  slide: { ko: '레인 이동', en: 'Lane shift', dko: '레인이 서로 자리를 바꿉니다. 키는 그대로입니다', den: 'Lanes trade places. The keys stay the same' },
  spin:  { ko: '화면 기울기', en: 'Field tilt', dko: '판 전체가 좌우로 기웁니다', den: 'The whole field rocks from side to side' },
  warp:  { ko: '변속', en: 'Speed waves', dko: '음이 빨라졌다 느려집니다. 닿는 순간은 정확합니다', den: 'Notes rush and drag, but still land on time' },
  dark:  { ko: '암전', en: 'Blackout', dko: '치는 자리 둘레만 보입니다', den: 'Only the area around your positions is lit' },
  text:  { ko: '글자', en: 'Text', dko: '음 뒤에 글이 나타납니다', den: 'Words appear behind the notes' },
};
/** 글자가 움직이는 방법 */
export const TEXTS = { pop: ['박자에 맞춰', 'On the beat'], type: ['한 글자씩', 'Typed'], slide: ['지나가기', 'Passing by'], wave: ['물결', 'Wave'] };
export const TEXTMAX = 300, cleanText = (x, d = '') => (typeof x === 'string' ? x : d).replace(/\r/g, '').slice(0, TEXTMAX), textOf = f => ({ text: cleanText(f.text), style: Object.hasOwn(TEXTS, f.style) ? f.style : 'pop' });
export const MEMOMAX = 1000, memoOf = f => ({ text: (typeof f.text === 'string' ? f.text : '').replace(/\r/g, '').slice(0, MEMOMAX) });   // 비어 있으면 기본 글
/** 시각 t 에 보일 글: 줄마다 시간을 똑같이 나눠 차례로 보여 준다. k = 그 줄의 진행 0~1, a = 진하기 */
export function textAt(chart, t) {
  for (let i = (chart.gims || []).length - 1; i >= 0; i--) { const x = chart.gims[i]; if (x.type !== 'text' || t < x.t || t >= x.end || !x.text?.trim()) continue; const L = x.text.split('\n').filter(l => l.trim()), d = (x.end - x.t) / L.length, n = Math.min(L.length - 1, Math.floor((t - x.t) / d)), at = t - x.t - n * d, f = Math.min(chart.spb / 4, d / 4); return { line: L[n], n, k: at / d, at, a: Math.max(0, Math.min(1, at / f, (d - at) / f)), style: x.style }; } return null;
}
const FIT = { fall: ['slide', 'warp', 'dark'], highway: ['cut', 'warp'], ring: ['spin', 'cut'], drum: ['dark'], scan: ['cut'], sweep: ['cut'], target: ['spin'], path: ['spin'], panel: ['cut', 'slide'], line: ['slide'], fan: ['slide', 'cut'] };
/** 구간마다 쓸 기믹 [{type, lane?, t, end}]. mode: song 곡에 정해진 것만, all 모든 곡, off 끔 */
export function gimPlan(chart, mode, off = {}) {
  if (mode === 'off') return []; const bar = chart.spb * 4, out = [];
  if (chart.fx?.length) return chart.fx.filter(f => GIMS[f.type] && !off[f.type]).map(f => ({ type: f.type, lane: f.lane | 0, t: f.t, end: f.end, ...(f.type === 'text' && textOf(f)) }));
  chart.sections.forEach((s, i) => {
    if (s.echo || s.end - s.t < bar * 4) return; const own = s.gim, list = own || (mode === 'all' ? [FIT[s.scene][i % FIT[s.scene].length]] : []);
    for (const type of list) {
      if (off[type]) continue; if (type !== 'cut') { out.push({ type, t: s.t + bar, end: Math.min(s.end, chart.dur) - bar * .5, ...(type === 'text' && textOf(s.say || {})) }); continue; }
      const n = Math.floor((s.end - s.t) / bar / 4 + .01); for (let k = 0; k < n; k++) out.push({ type, lane: ORDER[(i + k) % 4], t: s.t + (k * 4 + 1) * bar, end: s.t + (k + 1) * 4 * bar });
    }
  });
  return out;
}
export const applyGims = (chart, list) => ({ ...applyCuts(chart, list.filter(g => g.type === 'cut')), gims: list });
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
/** 기믹의 세기 0..1: 앞뒤 한 박 동안 부드럽게 */
export function power(chart, type, t) { let v = 0; for (const g of chart.gims || []) if (g.type === type && t > g.t && t < g.end) v = Math.max(v, ease(Math.min(t - g.t, g.end - t) / chart.spb)); return v; }
/** 변속: 남은 시간을 늘였다 줄인다. dt = 0 은 언제나 0, 순서도 뒤집히지 않는다. */
export function warp(chart, dt, t) { const k = dt && power(chart, 'warp', t); if (!k) return dt; const w = Math.PI * 2 / (chart.spb * 4); return dt + k * .62 / w * (Math.sin((t + dt) * w) - Math.sin(t * w)); }
const SEAT = [[0, 1, 2, 3], [1, 0, 3, 2], [1, 2, 3, 0], [3, 2, 1, 0], [2, 3, 0, 1]];
/** 레인 이동: 레인 l 이 지금 서 있는 자리(소수 가능). 두 마디마다 한 박에 걸쳐 옮긴다. */
export function seat(chart, l, t) {
  for (const g of chart.gims || []) if (g.type === 'slide' && t > g.t && t < g.end) { const step = chart.spb * 8, k = Math.floor((t - g.t) / step), a = k ? SEAT[(k - 1) % 4 + 1][l] : l, b = SEAT[k % 4 + 1][l], v = a + (b - a) * ease((t - g.t - k * step) / chart.spb); return v + (l - v) * ease((t - g.end + chart.spb) / chart.spb); }
  return l;
}
const ORDER = [0, 3, 1, 2];
/** 시각 t 에 지워진 레인. 메아리에서는 지우지 않고, 넷이 다 지워지는 일도 없다. */
export function gone(cuts, sections, t) {
  const g = [false, false, false, false]; let s = sections[0]; for (const x of sections) if (x.t <= t + .001) s = x; if (s?.echo) return g;
  for (const c of cuts) if (t >= c.t - .001 && t < c.end - .001 && g.filter(Boolean).length < 3) g[c.lane] = true; return g;
}
export function applyCuts(chart, cuts) {
  if (!cuts.length) return chart; const out = [], at = t => gone(cuts, chart.sections, t);
  const free = (l, a, b) => !out.some(m => m.lane === l && a < (m.end || m.t) + .12 && b > m.t - .12);
  const moved = [];
  for (const n of chart.notes) {   // 제자리에 남는 음부터 놓고, 옮길 음은 빈 곳을 찾는다
    if (at(n.t)[n.lane]) { moved.push(n); continue; }
    const m = { ...n }, c = m.end && cuts.filter(c => c.lane === m.lane && c.t > m.t && c.t < m.end + .1 && at(c.t)[m.lane]).sort((a, b) => a.t - b.t)[0]; if (c) { m.end = c.t - .12; if (m.end - m.t < .35) m.end = 0; } out.push(m);
  }
  for (const n of moved) {
    const g = at(n.t), l = [0, 1, 2, 3].filter(l => !g[l]).sort((a, b) => Math.abs(a - n.lane) - Math.abs(b - n.lane)); let to = null, end = n.end;
    if (end) to = l.find(l => free(l, n.t, end) && !cuts.some(c => c.lane === l && c.t > n.t && c.t < end + .1)); if (to == null) { end = 0; to = l.find(l => free(l, n.t, n.t)); }
    if (to != null) out.push({ ...n, lane: to, end });   // 자리가 없으면 뺀다
  }
  out.sort((a, b) => a.t - b.t || a.lane - b.lane); return { ...chart, notes: out, cuts };
}
/** 그림용: 1 온전함 → 한 박에 걸쳐 0 → 돌아오기 두 박 전부터 다시 1 */
export function shown(chart, l, t) {
  let v = 1; if (!chart.cuts) return v; const b = chart.spb;
  for (const c of chart.cuts) if (c.lane === l && t > c.t - b && t < c.end && (t < c.t || gone(chart.cuts, chart.sections, t)[l])) v = Math.min(v, t < c.t ? (c.t - t) / b : Math.max(0, (t - c.end + b * 2) / (b * 2)));
  return v;
}
