// 코스 목록과 편집. 기본 코스를 바꾸면 바뀐 내용만 저장하고, 언제든 원래대로 되돌린다.
import { COURSES, GAUGE, MODS, OLDMODE, RATES, hash } from './mods.js';
export const MAXSONGS = 10;
const sig = c => JSON.stringify([c.songs, c.levels || [], { mixer: 'normal', live: 'hard', free: 'off' }[c.gauge] || c.gauge, c.gim || 'song', Object.keys(c.mods || {}).filter(k => c.mods[k]).sort(), c.rate || 1]);
/** 저장된 값을 믿지 않고 다듬는다. 곡이 하나도 없으면 null */
export function clean(c) {
  if (!c || typeof c.id !== 'string' || !Array.isArray(c.songs)) return null; const songs = c.songs.filter(s => typeof s === 'string').slice(0, MAXSONGS); if (!songs.length) return null; const name = String(c.ko || c.en || '').trim().slice(0, 40) || 'Course';
  return { id: c.id, ko: name, en: String(c.en || '').trim().slice(0, 40) || name, songs, levels: songs.map((_, i) => [0, 1, 2, 3].includes(c.levels?.[i]) ? c.levels[i] : null), gauge: GAUGE[c.gauge] ? c.gauge : OLDMODE[c.gauge] || 'mixer', gim: ['song', 'all', 'off'].includes(c.gim) ? c.gim : 'song', mods: Object.fromEntries(Object.keys(MODS).filter(k => c.mods?.[k]).map(k => [k, true])), rate: RATES.includes(c.rate) ? c.rate : 1 };
}
export const isBase = id => COURSES.some(c => c.id === id);
/** 화면에 보일 목록: 기본 코스(바꾼 것은 바뀐 대로) 다음에 내 코스 */
export function listCourses(mine) { const m = (mine || []).map(clean).filter(Boolean); return [...COURSES.map(c => { const o = m.find(x => x.id === c.id); return o ? { ...o, changed: true } : c; }), ...m.filter(x => !isBase(x.id)).map(x => ({ ...x, user: true }))]; }
/** 기록 열쇠: 내용이 바뀌면 기록도 새로 시작하고, 되돌리면 옛 기록이 돌아온다 */
export const courseKey = (c, lv) => c.id + (c.user || c.changed ? '@' + hash(sig(c)).toString(36) : '') + '/' + lv;
export const save = (mine, c) => { const x = clean(c); return x ? [...(mine || []).filter(m => m.id !== x.id), x] : mine || []; };
export const drop = (mine, id) => (mine || []).filter(m => m.id !== id);
export const blankCourse = (first, name) => ({ id: 'c' + Date.now().toString(36), ko: '', en: '', name, songs: [first], levels: [null], gauge: 'mixer', gim: 'song', mods: {}, rate: 1, user: true });

/** 코스 편집 창. k = { t, esc, tn, title, all, byId, LV, jacket, theme, modal, close, ask, sfx, done(course|null) } */
export function editCourse(k, src) {
  const { t, esc, tn } = k, d = { ...src, songs: [...src.songs], levels: src.songs.map((_, i) => src.levels?.[i] ?? null), mods: { ...src.mods }, gim: src.gim || 'song', rate: src.rate || 1, name: t(src.ko, src.en) || src.name || '' }, first = JSON.stringify(d), fresh = src.user && !src.ko;
  const chip = (a, v, n, on) => `<button class="chip" data-${a}="${v}" aria-pressed="${on}"><b>${n}</b></button>`, name = id => { const s = k.byId(id); return s ? esc(k.title(s)) : t('지워진 곡', 'Missing song'); };
  const out = () => { const go = () => { k.close(); k.done(null); }; if (JSON.stringify(d) === first) return go(); k.ask(t('저장하지 않고 나갈까요?', 'Leave without saving?'), t('바꾼 내용이 사라집니다.', 'Your changes will be lost.'), t('나가기', 'Leave'), go, draw); };
  function draw(focus) {
    const y = document.querySelector('#modal .box.ce')?.scrollTop || 0, opts = k.all().map(s => `<option value="${esc(s.id)}">${esc(k.title(s))}</option>`).join('');
    const m = k.modal(`<h2>${fresh ? t('코스 만들기', 'New course') : t('코스 편집', 'Edit course')}</h2><input class="cn" maxlength="40" placeholder="${t('코스 이름', 'Course name')}" aria-label="${t('코스 이름', 'Course name')}" value="${esc(d.name)}">
    <h3>${t('곡', 'Songs')} ${d.songs.length} / ${MAXSONGS}</h3><ol class="cl">${d.songs.map((id, i) => `<li class="${k.byId(id) ? '' : 'miss'}"><i>${i + 1}</i><span class="jx"></span><b>${name(id)}</b><select data-l="${i}" aria-label="${t('난이도', 'Difficulty')}"><option value="">${t('고른 난이도', 'Chosen level')}</option>${k.LV().map((n, l) => `<option value="${l}"${d.levels[i] === l ? ' selected' : ''}>${n}</option>`).join('')}</select><button data-up="${i}" ${i ? '' : 'disabled'} aria-label="${t('위로', 'Move up')}">↑</button><button data-dn="${i}" ${i < d.songs.length - 1 ? '' : 'disabled'} aria-label="${t('아래로', 'Move down')}">↓</button><button data-rm="${i}" aria-label="${t('빼기', 'Remove')}">×</button></li>`).join('')}</ol>
    <div class="row"><select class="ca" aria-label="${t('넣을 곡', 'Song to add')}" ${d.songs.length < MAXSONGS ? '' : 'disabled'}>${opts}</select><button data-a="add" ${d.songs.length < MAXSONGS ? '' : 'disabled'}>${t('곡 넣기', 'Add song')}</button></div>
    <h3>${t('모드', 'Mode')}</h3><div class="chips four">${Object.entries(GAUGE).map(([v, g]) => chip('gauge', v, tn(g), d.gauge === v)).join('')}</div><p>${t(GAUGE[d.gauge].dko, GAUGE[d.gauge].den)}</p>
    <h3>${t('플레이 기믹', 'Gimmicks')}</h3><div class="chips three">${[['song', t('곡에 정해진 대로', 'As charted')], ['all', t('모든 곡', 'Every song')], ['off', t('끄기', 'Off')]].map(([v, n]) => chip('gim', v, n, d.gim === v)).join('')}</div>
    <h3>${t('변형', 'Modifiers')}</h3><div class="chips">${Object.entries(MODS).map(([v, g]) => chip('mod', v, tn(g), !!d.mods[v])).join('')}</div>
    <h3>${t('곡 빠르기', 'Song rate')}</h3><div class="chips four">${RATES.map(r => chip('rate', r, r + '×', d.rate === r)).join('')}</div>
    <p class="err" role="alert"></p><div class="row"><button class="go" data-a="save">${t('저장', 'Save')}</button>${src.user ? fresh ? '' : `<button data-a="del">${t('코스 삭제', 'Delete course')}</button>` : src.changed ? `<button data-a="del">${t('원래대로', 'Restore original')}</button>` : ''}<button data-a="x">${t('취소', 'Cancel')}</button></div>`, 'ce', out);
    m.querySelectorAll('.cl .jx').forEach((e, i) => k.byId(d.songs[i]) && e.append(k.jacket(d.songs[i], 40, k.theme()))); m.querySelector('.box').scrollTop = y; (m.querySelector(focus || (fresh ? '.cn' : '.go')) || m.querySelector('.ca'))?.focus({ preventScroll: true });
    m.oninput = e => { if (e.target.matches('.cn')) d.name = e.target.value; }; m.onchange = e => { const l = e.target.dataset.l; if (l != null) d.levels[l] = e.target.value === '' ? null : +e.target.value; };
    m.onclick = e => {
      const b = e.target.closest('button'), x = b?.dataset; if (!b) return; const swap = (i, j) => { for (const a of [d.songs, d.levels]) [a[i], a[j]] = [a[j], a[i]]; };
      if (x.up) { const i = +x.up; swap(i, i - 1); draw(i > 1 ? `[data-up="${i - 1}"]` : '[data-dn="0"]'); } else if (x.dn) { const i = +x.dn; swap(i, i + 1); draw(i + 2 < d.songs.length ? `[data-dn="${i + 1}"]` : `[data-up="${i + 1}"]`); } else if (x.rm) { d.songs.splice(x.rm, 1); d.levels.splice(x.rm, 1); draw(d.songs.length ? `[data-rm="${Math.min(x.rm, d.songs.length - 1)}"]` : '.ca'); }
      else if (x.gauge) { d.gauge = x.gauge; draw(`[data-gauge=${x.gauge}]`); } else if (x.gim) { d.gim = x.gim; draw(`[data-gim=${x.gim}]`); } else if (x.mod) { d.mods[x.mod] = !d.mods[x.mod]; draw(`[data-mod=${x.mod}]`); } else if (x.rate) { d.rate = +x.rate; draw(`[data-rate="${x.rate}"]`); }
      else if (x.a === 'add') { const v = m.querySelector('.ca').value; d.songs.push(v); d.levels.push(null); draw(d.songs.length < MAXSONGS ? '[data-a=add]' : '.go'); m.querySelector('.ca').value = v; } else if (x.a === 'x') return out();
      else if (x.a === 'del') return k.ask(src.user ? t('코스를 지울까요?', 'Delete this course?') : t('원래대로 되돌릴까요?', 'Restore the original?'), src.user ? t('코스만 지워지고 곡은 남습니다. 되돌릴 수 없습니다.', 'Only the course is deleted; the songs stay. This cannot be undone.') : t('바꾼 내용이 사라지고 처음 구성으로 돌아갑니다.', 'Your changes are lost and the first line-up returns.'), src.user ? t('삭제', 'Delete') : t('되돌리기', 'Restore'), () => k.done({ id: src.id, drop: true }), draw);
      else if (x.a === 'save') { const err = !d.name.trim() ? t('코스 이름을 적어 주세요.', 'Name the course first.') : !d.songs.length ? t('곡을 하나 이상 넣어 주세요.', 'Add at least one song.') : d.songs.some(s => !k.byId(s)) ? t('지워진 곡을 빼 주세요.', 'Remove the missing song.') : ''; if (err) { m.querySelector('.err').textContent = err; (d.name.trim() ? m.querySelector('.ca') : m.querySelector('.cn')).focus(); return; } k.close(); return k.done({ ...d, ko: src.ko && d.name === src.en ? src.ko : d.name.trim(), en: src.en && d.name === src.ko ? src.en : d.name.trim() }); }
      k.sfx('move');
    };
  }
  draw();
}
