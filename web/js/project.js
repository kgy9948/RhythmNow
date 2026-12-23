// 사용자 곡(프로젝트): 위치는 모두 박 단위라 BPM 이나 첫 박을 고쳐도 악보가 따라온다. 이 기기의 IndexedDB 에 저장.
import { SONGS } from './songs.js'; import { chartSong, chartAudio } from './chart.js';
import { SCENES } from './scenes.js'; import { gimPlan, GIMS, textOf, memoOf } from './gimmicks.js'; import { KINDS } from './stunts.js';
export const FX = [...Object.keys(GIMS), ...Object.keys(KINDS)];
const r3 = x => Math.round(x * 1000) / 1000, num = (v, a, b, d) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d;
export const newId = () => 'u:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function fromAnalysis(title, a) {
  const spb = 60 / a.bpm, beat = t => Math.round((t - a.phase) / spb * 4) / 4, p = { v: 1, id: newId(), title, bpm: r3(a.bpm), phase: r3(a.phase), dur: a.dur, fx: [], charts: [], scenes: [], onsets: a.onsets.map(o => [o.g, r3(o.t), r3(o.s), r3(o.pitch)]) };
  auto(p); p.scenes = chartAudio(a, 0).sections.map((s, i) => ({ b: i ? beat(s.t) : 0, scene: s.scene })); return p;
}
/** 자동 채보를 다시 만든다. lv 를 주면 그 난이도만. */
export function auto(p, lv) {
  const spb = 60 / p.bpm, base = SONGS.find(s => s.id === p.base);
  const make = l => {
    if (base) return chartSong(base, l).notes.map(n => ({ b: r3(n.t / spb), lane: n.lane, len: n.end ? r3((n.end - n.t) / spb) : 0 }));
    const a = { bpm: p.bpm, phase: p.phase, dur: p.dur, onsets: p.onsets.map(([g, t, s, pitch]) => ({ g, t, s, pitch })) };
    return chartAudio(a, l).notes.map(n => ({ b: Math.round((n.t - p.phase) / spb * 4) / 4, lane: n.lane, len: n.end ? Math.round((n.end - n.t) / spb * 4) / 4 : 0 })).filter(n => n.b >= 0);
  };
  for (const l of lv == null ? [0, 1, 2, 3] : [lv]) p.charts[l] = tidy(make(l));
}
export function fromSong(s, title) {
  const spb = 60 / s.bpm, c = chartSong(s, 0), p = { v: 1, id: newId(), title, base: s.id, bpm: s.bpm, phase: 0, dur: c.dur, charts: [], onsets: [], fx: [], scenes: [] };
  auto(p); c.sections.forEach((x, i) => { if (!i || c.sections[i - 1].scene !== x.scene) p.scenes.push({ b: r3(x.t / spb), scene: x.scene }); for (const type of x.stunt || []) p.fx.push({ type, b: r3(x.t / spb) + 1, len: r3((x.end - x.t) / spb) - 2, ...(type === 'memo' && x.memo && { text: x.memo }) }); });
  for (const x of gimPlan(c, 'song')) p.fx.push({ type: x.type, b: r3(x.t / spb), len: r3((x.end - x.t) / spb), ...(x.type === 'cut' && { lane: x.lane }), ...(x.type === 'text' && textOf(x)) });
  return p;
}
export const SCMIN = 2;   // 장면의 최소 길이(박): 이보다 짧으면 바뀌는 움직임이 끝나기 전에 또 바뀐다
/** b 박에서 시작하는 장면의 끝 */
export const sceneEnd = (S, b, total) => { let e = total; for (const s of S) if (s.b > b + 1e-6 && s.b < e) e = s.b; return e; };
export const sceneAt = (S, b) => { let n = S[0]; for (const s of S) if (s.b <= b + 1e-6 && s.b >= n.b) n = s; return n; };
/** b 부터 end 까지를 scene 으로. 늘리면 뒤 장면이 그만큼 늦게, 줄이면 그만큼 일찍 시작한다. 장면 가운데에 끼우면 끝난 뒤 원래 장면이 이어진다. */
export function putScene(S, b, end, scene, total) {
  S = [...S].sort((x, y) => x.b - y.b); const own = S.find(s => Math.abs(s.b - b) < 1e-6), old = sceneEnd(S, b, total); b = own ? own.b : b; end = Math.min(total, Math.max(b + SCMIN, end)); if (total - end < SCMIN) end = total;
  let after = null; if (end < total) { const next = S.find(s => s.b >= old - 1e-6 && s.b > b), before = [...S].reverse().find(s => s.b < b); after = own && end < old ? (next ? next.scene : before && before.scene !== scene ? before.scene : scene === 'fall' ? 'highway' : 'fall') : sceneAt(S, end).scene; }
  const out = S.filter(s => s.b < b - 1e-6 || s.b > end + 1e-6 || Math.abs(s.b - end) < 1e-6 && end < total), nx = own && end < old ? S.find(s => Math.abs(s.b - old) < 1e-6 && s.b > b) : null; out.push({ b, scene });
  if (end < total && !out.some(s => Math.abs(s.b - end) < 1e-6)) out.push({ b: end, scene: after }); return out.filter(s => s !== nx).sort((x, y) => x.b - y.b);
}
/** 같은 자리에 겹친 음을 정리한다. */
export function tidy(notes) {
  notes.sort((a, b) => a.b - b.b || a.lane - b.lane); const last = [null, null, null, null];
  return notes.filter(n => { const q = last[n.lane]; if (q) { if (n.b - q.b < .06) return false; if (q.len && q.b + q.len > n.b - .15) { q.len = r3(Math.max(0, n.b - q.b - .25)); if (q.len < .25) q.len = 0; } } last[n.lane] = n; return true; });
}
export function chartProject(p, level) {
  const spb = 60 / p.bpm, T = b => p.phase + b * spb, sc = [...p.scenes].sort((a, b) => a.b - b.b);
  const sections = sc.map((s, i) => ({ scene: s.scene, t: i ? T(s.b) : Math.min(0, T(s.b)), end: i + 1 < sc.length ? T(sc[i + 1].b) : p.dur, echo: s.scene === 'echo' }));
  if (sections[0].echo) sections[0].t = T(sc[0].b);
  const at = t => { let i = 0; while (i + 1 < sections.length && sections[i + 1].t <= t + .001) i++; return i; }, calls = [];
  const notes = p.charts[level].map(n => { const t = T(n.b), sec = at(t); return { t, lane: n.lane, end: n.len ? T(n.b + n.len) : 0, dur: 0, sec }; }).filter(n => n.t >= 0 && n.t < p.dur - .2).sort((a, b) => a.t - b.t || a.lane - b.lane);
  // 메아리: 짝수 번째 마디(따라 치기)의 음을 한 마디 앞에서 미리 불러 준다
  for (const n of notes) { const s = sections[n.sec]; if (s.echo && Math.floor((n.t - s.t + .001) / (4 * spb)) % 2) calls.push({ t: n.t - 4 * spb, lane: n.lane }); }
  return { notes, calls, sections, spb, dur: p.dur, fx: p.fx.map(f => ({ type: f.type, t: T(f.b), end: T(f.b + f.len), lane: f.lane, text: f.text, style: f.style })), callSound: !p.base };
}
/** 남에게 받은 파일일 수 있으므로 아는 값만 골라 담는다. */
export function sanitize(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.charts)) throw new Error('format');
  const list = (a, n) => Array.isArray(a) ? a.slice(0, n) : [], dur = num(o.dur, 1, 3600, 60);
  const p = { v: 1, id: newId(), title: String(o.title || '').slice(0, 120) || '?', bpm: num(o.bpm, 20, 400, 120), phase: num(o.phase, -10, 60, 0), dur };
  if (SONGS.some(s => s.id === o.base)) p.base = o.base; if (o.free === true) p.free = true; if (o.src === 'pixabay') { p.src = 'pixabay'; p.pix = String(o.pix || '').replace(/\D/g, '').slice(0, 9); } if (o.edited) p.edited = true; const lo = Math.min(0, -p.phase * p.bpm / 60);   // 곡 시작 (첫 박 앞의 음도 있을 수 있다)
  p.charts = [0, 1, 2, 3].map(l => tidy(list(o.charts[l], 20000).map(n => ({ b: num(n?.b, lo, 99999, 0), lane: Math.round(num(n?.lane, 0, 3, 0)), len: num(n?.len, 0, 256, 0) }))));
  p.fx = list(o.fx, 2000).filter(f => FX.includes(f?.type)).map(f => ({ type: f.type, b: num(f.b, lo, 99999, 0), len: num(f.len, .25, 9999, 4), ...(f.type === 'cut' && { lane: Math.round(num(f.lane, 0, 3, 0)) }), ...(f.type === 'text' && textOf(f)), ...(f.type === 'memo' && memoOf(f).text && memoOf(f)) }));
  p.scenes = list(o.scenes, 2000).filter(s => Object.hasOwn(SCENES, s?.scene)).map(s => ({ b: num(s.b, 0, 99999, 0), scene: s.scene })).sort((a, b) => a.b - b.b); if (!p.scenes.length) p.scenes = [{ b: 0, scene: 'fall' }]; p.scenes[0].b = 0;
  p.onsets = list(o.onsets, 40000).filter(Array.isArray).map(x => [0, 1, 2, 3].map(i => num(x[i], -1e5, 1e5, 0)));
  return p;
}
// 파일: 'RNOW' + JSON 길이(4바이트) + JSON + 음원
export function pack(p, audio) { const j = new TextEncoder().encode(JSON.stringify(p)), h = new ArrayBuffer(8), d = new DataView(h); 'RNOW'.split('').forEach((c, i) => d.setUint8(i, c.charCodeAt(0))); d.setUint32(4, j.length, true); return new Blob([h, j, ...(audio ? [audio] : [])]); }
export async function unpack(blob) {
  const h = new DataView(await blob.slice(0, 8).arrayBuffer()); if (h.byteLength < 8 || h.getUint32(0) !== 0x524e4f57) throw new Error('format'); const n = h.getUint32(4, true); if (n > 3e7 || n + 8 > blob.size) throw new Error('format');
  let o; try { o = JSON.parse(await blob.slice(8, 8 + n).text()); } catch { throw new Error('format'); } const p = sanitize(o), audio = blob.size > 8 + n ? blob.slice(8 + n) : null; if (!p.base && !audio) throw new Error('format'); return { p, audio };
}

let dbp; const db = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open('rhythmnow', 1); r.onupgradeneeded = () => { r.result.createObjectStore('p', { keyPath: 'id' }); r.result.createObjectStore('a'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (st, mode, f) => { const d = await db(); return new Promise((ok, no) => { const x = d.transaction(st, mode), r = f(x); x.oncomplete = () => ok(r?.result); x.onerror = x.onabort = () => no(x.error); }); };
export const store = {
  list: () => tx(['p'], 'readonly', x => x.objectStore('p').getAll()), save: p => tx(['p'], 'readwrite', x => { x.objectStore('p').put(JSON.parse(JSON.stringify(p))); }),
  add: (p, audio) => tx(['p', 'a'], 'readwrite', x => { x.objectStore('p').put(p); if (audio) x.objectStore('a').put(audio, p.id); }),
  audio: id => tx(['a'], 'readonly', x => x.objectStore('a').get(id)), remove: id => tx(['p', 'a'], 'readwrite', x => { x.objectStore('p').delete(id); x.objectStore('a').delete(id); }),
};
