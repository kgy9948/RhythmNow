// 변형 옵션과 게이지, 코스, 오늘의 도전, 연습 악보
import { SONGS, layout } from './songs.js';
export const MODS = {
  mirror: { ko: '거울', en: 'Mirror', s: 'MR', dko: '좌우를 뒤집습니다', den: 'Flip left and right' }, random: { ko: '무작위', en: 'Random', s: 'RD', dko: '레인을 섞습니다', den: 'Shuffle the lanes' },
  hidden: { ko: '히든', en: 'Hidden', s: 'HD', dko: '치기 직전에 음이 사라집니다', den: 'Notes fade before you hit them' }, sudden: { ko: '서든', en: 'Sudden', s: 'SD', dko: '음이 늦게 나타납니다', den: 'Notes appear late' },
  mines: { ko: '지뢰', en: 'Mines', s: 'MN', dko: '누르면 안 되는 음이 섞입니다', den: 'Some notes must not be pressed' },
};
export const RATES = [.75, 1, 1.25, 1.5];
/** 플레이 모드. volume 은 끝났을 때 70% 를 넘겨야 하고, mixer 와 live 는 비면 바로 끝난다. free 는 끝나지 않고 기록도 남지 않는다. */
export const GAUGE = {
  free:   { ko: '무한', en: 'Free', dko: '게이지가 없어 끝까지 칩니다. 기록은 남지 않습니다', den: 'No gauge, no failing. Nothing is recorded' },
  volume: { ko: '볼륨업', en: 'Volume up', dko: '치는 만큼 차오릅니다. 끝났을 때 70% 이상이면 성공', den: 'Fills as you play. Finish at 70% or more to clear', start: 22 },
  mixer:  { ko: '믹서', en: 'Mixer', dko: '체력 게이지. 비면 거기서 끝납니다', den: 'A life gauge. The song ends when it empties', start: 100, pp: 1.6, p: 1.1, g: .3, b: -2.5, m: -6, mine: -10 },
  live:   { ko: '라이브', en: 'Live', dko: '체력 게이지. 놓치면 두 배로 줄고 천천히 찹니다', den: 'A life gauge that drains twice as fast and refills slowly', start: 100, pp: .5, p: .3, g: 0, b: -5, m: -12, mine: -20 },
};
export const NEED = 70, OLDMODE = { off: 'free', normal: 'mixer', hard: 'live', one: 'live' };
/** j = 판정 또는 'mine'. units = 악보 전체 판정 수: 볼륨업은 짧은 곡도 긴 곡도 놓친 비율이 같으면 결과가 같다 (약 12% 까지 성공). */
export function gaugeStep(kind, v, j, units = 300) {
  if (kind === 'free') return 100; const M = GAUGE[kind], u = Math.max(100, units), d = kind === 'volume' ? { pp: 160, p: 136, g: 64, b: -300, m: -600, mine: -900 }[j] / (j in { b: 1, m: 1, mine: 1 } ? u : Math.max(1, units)) : M[j]; return Math.max(kind === 'volume' ? 2 : 0, Math.min(100, v + d));
}
export const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
export const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const pickN = (a, n, r) => { a = [...a]; const o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; };
/** 레인 바꾸기. 원래 악보는 건드리지 않는다. */
export function remap(chart, m, r = Math.random) {
  if (!m.mirror && !m.random) return chart; const map = m.random ? pickN([0, 1, 2, 3], 4, r) : [3, 2, 1, 0]; if (m.random && m.mirror) map.reverse();
  const f = a => a.map(n => ({ ...n, lane: map[n.lane] })); return { ...chart, notes: f(chart.notes).sort((a, b) => a.t - b.t || a.lane - b.lane), calls: f(chart.calls), map };
}
/** 지뢰: 다른 음과 같은 순간, 비어 있는 레인에 놓는다. 마구 누르면 밟는다. gone(t) = 지워진 레인 */
export function addMines(chart, gone = () => []) {
  const out = []; let last = -9;
  chart.notes.forEach((n, i) => {
    if (n.t - last < chart.spb * 2.9 || chart.sections[n.sec]?.echo) return; const g = gone(n.t);
    const l = [0, 1, 2, 3].map(k => (k + i * 3) % 4).find(l => !g[l] && !chart.notes.some(m => m.lane === l && n.t > m.t - .3 && n.t < (m.end || m.t) + .3)); if (l != null) { out.push({ t: n.t, lane: l }); last = n.t; }
  });
  return { ...chart, mines: out };
}
export const COURSES = [
  { id: 'dawnrun', ko: '첫차', en: 'First train', songs: ['first', 'dawn', 'lasttrain'], gauge: 'mixer' }, { id: 'city', ko: '도시 한 바퀴', en: 'Round the city', songs: ['neon', 'plane', 'windows'], gauge: 'mixer' },
  { id: 'twist', ko: '흔들리는 판', en: 'Shaky ground', songs: ['outside', 'hourglass', 'junction'], gauge: 'mixer', gim: 'all' }, { id: 'last', ko: '마지막 분기', en: 'Last junction', songs: ['windows', 'junction', 'overheat'], gauge: 'live' },
  { id: 'evening', ko: '저녁 산책', en: 'Evening stroll', songs: ['tea', 'harbor', 'lasttrain', 'dawn'], gauge: 'mixer' }, { id: 'tricks', ko: '속임수 행진', en: 'Parade of tricks', songs: ['toybox', 'mirror', 'gravity', 'carnival'], gauge: 'volume' },
  { id: 'riot', ko: '창문 대소동', en: 'Window riot', songs: ['outside', 'desktop', 'blackout'], gauge: 'mixer' }, { id: 'all', ko: '전부 한꺼번에', en: 'All at once', songs: ['monsoon', 'carnival', 'blackout', 'finale'], gauge: 'live' },
];
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** 날짜로 정해지는 도전: 누구나 같은 날 같은 과제 */
export function daily(key) { const r = rng(hash('RN' + key)), [song] = pickN(SONGS, 1, r), mods = {}; for (const k of pickN(['mirror', 'hidden', 'sudden', 'mines'], 2, r)) mods[k] = true; return { id: 'daily', key, songs: [song.id], mods, rate: r() < .3 ? 1.25 : 1, gauge: 'mixer', gim: 'all' }; }
/** 연습: 'Here and Now' 의 박자 위에 단계별 악보를 얹는다. */
export function practice(t) {
  const L = layout(SONGS[0]), spb = L.spb, bar = spb * 4, notes = [], sections = [], add = (b, lane, len = 0) => notes.push({ t: b * spb, lane, end: len ? (b + len) * spb : 0, dur: 0, sec: sections.length - 1 });
  const step = (from, bars, scene, text, f) => { sections.push({ scene, t: from ? from * bar : 0, end: (from + bars) * bar, echo: false, text, bars }); f(from * 4); };
  step(0, 6, 'fall', t('음이 선에 닿을 때, 그 자리의 키를 누르세요', 'Press the key when a note meets the line'), b => { for (let i = 0; i < 16; i++) add(b + 6 + i, [0, 1, 2, 3][i >> 2]); });
  step(6, 4, 'fall', t('긴 음은 끝까지 누르고 있으세요', 'Hold long notes to the end'), b => { [0, 3, 1, 2].forEach((l, i) => add(b + 1 + i * 4 - (i === 3 ? 1 : 0), l, 2)); });
  step(10, 4, 'fall', t('두 개가 나란히 오면 같이 누르세요', 'Two side by side: press together'), b => { for (let i = 0; i < 7; i++) { const p = i % 2 ? [1, 2] : [0, 3]; add(b + 1 + i * 2, p[0]); add(b + 1 + i * 2, p[1]); } });
  step(14, 4, 'ring', t('장면이 바뀌어도 왼쪽부터 같은 순서입니다', 'The view changes, the order does not'), b => { for (let i = 0; i < 12; i++) add(b + 3 + i, [0, 1, 2, 3, 2, 1][i % 6]); });
  step(18, 4, 'sweep', t('음은 멈춰 있고 선이 지나갑니다. 아래 단은 거꾸로 갑니다', 'Notes stay, the line passes. The lower half runs backwards'), b => { for (let i = 0; i < 12; i++) add(b + 3 + i, [0, 0, 1, 1, 2, 2, 3, 3, 1, 2, 0, 3][i]); });
  step(22, 4, 'fall', t('레인이 자리를 바꿔도 색과 모양이 키를 알려 줍니다', 'Lanes may swap: colour and shape tell you the key'), b => { for (let i = 0; i < 12; i++) add(b + 3 + i, [0, 1, 2, 3, 3, 2, 1, 0, 0, 2, 1, 3][i]); });
  sections[5].gim = ['slide']; notes.sort((a, b) => a.t - b.t || a.lane - b.lane); return { notes, calls: [], sections, spb, dur: 26 * bar + .3 };
}
