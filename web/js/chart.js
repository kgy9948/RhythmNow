// 채보: 플레이어 파트의 실제 음을 레인에 옮기고 난이도별로 솎아 낸다.
import { layout } from './songs.js';
const strength = st => st % 16 === 0 ? 5 : st % 8 === 0 ? 4 : st % 4 === 0 ? 3 : st % 2 === 0 ? 2 : 1;
const GAP = [.42, .2, .08, .07];   // 음 사이 최소 간격(초)
const REST = [2, 1.5, 1, 1];     // 장면이 바뀐 뒤 쉬는 박

/** 센 박부터 자리를 잡고, 가까운 약한 음을 버린다. */
export function thin(ev, gap) {
  const keep = [];
  for (const e of [...ev].sort((a, b) => b.w - a.w || a.t - b.t)) {
    let lo = 0, hi = keep.length; while (lo < hi) { const m = (lo + hi) >> 1; keep[m].t < e.t ? lo = m + 1 : hi = m; }
    if ((lo && e.t - keep[lo - 1].t < gap - .004) || (lo < keep.length && keep[lo].t - e.t < gap - .004)) continue;
    keep.splice(lo, 0, e);
  }
  return keep;
}

/** 음높이의 오르내림을 레인의 좌우로 옮긴다. */
function lanes(ev) {
  let i = 0;
  while (i < ev.length) {
    let j = i; while (j < ev.length && ev[j].grp === ev[i].grp) j++;
    const g = ev.slice(i, j), lo = Math.min(...g.map(e => e.n)), hi = Math.max(...g.map(e => e.n));
    g.forEach((e, k) => {
      const prev = k ? g[k - 1] : ev[i - 1];
      let l = hi === lo ? 1 : Math.round((e.n - lo) / (hi - lo) * 3);
      if (prev && prev.lane === l && prev.n !== e.n) l += e.n > prev.n ? 1 : -1;
      e.lane = l < 0 ? 1 : l > 3 ? 2 : l;
    });
    i = j;
  }
}

function finish(notes, hold) {
  notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
  notes.forEach((n, i) => {
    n.end = 0;
    if (hold && n.dur >= hold) {
      let end = n.t + n.dur * .85;
      const nx = notes.slice(i + 1).find(m => m.t > n.t + .01); if (nx) end = Math.min(end, nx.t - .12);
      if (end - n.t > .35) n.end = end;
    }
  });
  return notes;
}

/** 극한: 멜로디 사이에 드럼을 얹고, 박수 자리는 두 손으로. 비어 있는 레인에만 놓는다. */
function extra(notes, L) {
  const free = (l, t) => !notes.some(n => n.lane === l && t > n.t - .13 && t < (n.end || n.t) + .13), near = t => notes.filter(n => Math.abs(n.t - t) < .02);
  const put = (t, pref, sec) => { const l = pref.find(l => free(l, t)); if (l != null) notes.push({ t, lane: l, dur: 0, end: 0, sec }); };
  const beats = L.drums.filter(d => d.k !== 'h' && !d.soft), seen = new Set();
  L.sections.forEach((s, si) => {
    if (s.echo || s.bars < 4) return; const from = s.t + L.spb, inS = t => t >= from - .001 && t < s.end - L.spb * .4;
    beats.filter(d => inS(d.t)).forEach((d, i) => {
      const key = Math.round(d.t * 1000); if (seen.has(key)) return; seen.add(key); const here = near(d.t);
      if (here.length > 1 || notes.some(n => Math.abs(n.t - d.t) >= .02 && Math.abs(n.t - d.t) < .068)) return;
      if (here.length) { if (d.k !== 'k') put(d.t, [3 - here[0].lane, (here[0].lane + 2) % 4], si); } else put(d.t, i % 2 ? [0, 3, 1, 2] : [3, 0, 2, 1], si);
    });
    if (s.scene === 'drum') { const h = L.hits.filter(e => e.sec === s && inS(e.t)); h.forEach((e, i) => { const n = h[i + 1]; if (n && n.bar === e.bar && n.st - e.st === 2 && i % 3 === 0) put((e.t + n.t) / 2, i % 2 ? [1, 2, 0, 3] : [2, 1, 3, 0], si); }); }
  });
  notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
}

export function chartSong(song, level) {
  const L = layout(song), notes = [], calls = [];
  L.sections.forEach((sec, si) => {
    const start = sec.t + (si && L.sections[si - 1].scene !== sec.scene ? REST[level] * L.spb : 0);
    let ev = L.lead.filter(e => e.sec === sec && !e.call && e.t >= start - .001)
      .map(e => ({ t: e.t, n: e.n, dur: e.dur, w: strength(e.st), st: e.st, bar: e.bar, grp: sec.echo ? e.bar : (e.bar - sec.bar) >> 1 }));
    ev = thin(ev, GAP[level]); lanes(ev);
    for (const e of ev) {
      notes.push({ t: e.t, lane: e.lane, dur: sec.echo ? 0 : e.dur, sec: si });
      if (sec.echo) calls.push({ t: e.t - 4 * L.spb, lane: e.lane });
      else if (level && e.st === 0 && (level >= 2 || !((e.bar - sec.bar) % 2))) notes.push({ t: e.t, lane: 3 - e.lane, dur: 0, sec: si });
    }
    const hits = thin(L.hits.filter(e => e.sec === sec && e.t >= start - .001).map(e => ({ ...e, w: strength(e.st) + (e.big ? 3 : 0) })), GAP[level]);
    hits.forEach((e, k) => {
      const r = k % 2, a = e.in ? 1 + r : r * 3;
      notes.push({ t: e.t, lane: a, dur: 0, sec: si }); if (e.big && level) notes.push({ t: e.t, lane: 3 - a, dur: 0, sec: si });
    });
  });
  finish(notes, Math.max(.55, L.spb * 1.4));
  if (level === 3) extra(notes, L);
  return { notes, calls, sections: L.sections, spb: L.spb, dur: L.dur };
}

/** 사용자 음악: 분석 결과(onsets)를 채보로. 8마디마다 장면을 바꾼다. */
const TOUR = ['fall', 'highway', 'ring', 'drum', 'sweep', 'target', 'path', 'line', 'panel', 'fan', 'scan'];
export function chartAudio(a, level) {
  const spb = 60 / a.bpm, span = spb * 32, sections = [];
  for (let t = a.phase, i = 0; t < a.dur; i++) { const e = t + span > a.dur - span / 2 ? a.dur : t + span; sections.push({ scene: TOUR[i % TOUR.length], t: i ? t : 0, end: e, echo: false }); t = e; }
  const si = t => { let i = 0; while (i < sections.length - 1 && sections[i + 1].t <= t) i++; return i; };
  let ev = a.onsets.filter(o => {
    const s = sections[si(o.t)]; return o.t > 1 && o.t < a.dur - .5 && (s.t === 0 || o.t >= s.t + REST[level] * spb) && o.s >= [1, .7, .5, .3][level];
  }).map(o => ({ t: o.t, n: o.pitch, w: strength(((o.g % 16) + 16) % 16) + Math.min(2, o.s), dur: 0, g: o.g, grp: o.g >> 5 }));
  ev = thin(ev, Math.max([.42, .22, .115, .105][level], spb * [.95, .45, .2, .2][level]));
  // 음색 밝기는 한쪽으로 쏠리므로 묶음 안의 순위로 바꾼다
  const g = {}; for (const e of ev) (g[e.grp] ||= []).push(e);
  for (const k in g) [...g[k]].sort((a, b) => a.n - b.n).forEach((e, i) => e.n = i);
  lanes(ev);
  const notes = [];
  ev.forEach((e, i) => {
    const nx = ev[i + 1], gap = nx ? nx.t - e.t : 0;
    notes.push({ t: e.t, lane: e.lane, dur: gap > spb * 1.9 ? gap : 0, sec: si(e.t) });
    if (level && ((e.g % 16) + 16) % (level === 3 ? 8 : 16) === 0) notes.push({ t: e.t, lane: 3 - e.lane, dur: 0, sec: si(e.t) });
  });
  return { notes: finish(notes, .6), calls: [], sections, spb, dur: a.dur };
}

/** 장면 고정: 부르고 답하기 구간의 음은 그대로 두고 그림만 바꾼다. */
export function lockScene(chart, scene) {
  return { ...chart, calls: [], sections: [{ scene, t: 0, end: chart.dur, echo: false }] };
}
