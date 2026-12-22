import { SONGS } from './songs.js'; import { chartSong, lockScene } from './chart.js'; import { chartProject, fromAnalysis, fromSong, store as lib, unpack } from './project.js'; import { Editor } from './editor.js'; import { Judge, NAME, WIN, MAX, pct } from './judge.js';
import { Stage, THEMES } from './stage.js'; import { SCENES, blendAt } from './scenes.js'; import { Player } from './audio.js'; import { LINEAGE } from './lineage.js'; import { Stunts, KINDS, host, send } from './stunts.js'; import { GIMS, applyGims, gimPlan, gone, seat } from './gimmicks.js';
import { MODS, RATES, GAUGE, NEED, OLDMODE, gaugeStep, remap, addMines, daily, dayKey, practice } from './mods.js'; import { Motion, jacket } from './title.js'; import { readTags, nameOf } from './tags.js'; import { listCourses, courseKey, save as putCourse, drop as dropCourse, blankCourse, editCourse } from './courses.js'; import { ACH, add as addRecord, blank, levelOf, levelAt } from './records.js';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const DEF = { theme: 'auto', boot: true, lang: (navigator.language || 'ko').startsWith('ko') ? 'ko' : 'en', speed: 1, offset: 0, level: 0, music: .9, hit: .35, bgm: .5, ui: .4, tone: 'click', calm: matchMedia('(prefers-reduced-motion:reduce)').matches, labels: !matchMedia('(pointer:coarse)').matches, scene: 'mix', win: 'normal', song: 'first', keys: ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], best: {}, seen: false, stunts: 'song', gim: 'song', stuntOff: {}, stuntSeen: false, gauge: 'mixer', mods: {}, rate: 1, ach: {}, course: {}, courses: [], daily: {} };
const store = { get() { try { return JSON.parse(localStorage.rhythmnow || '{}'); } catch { return {}; } }, set(v) { try { localStorage.rhythmnow = JSON.stringify(v); } catch { } } };
const S = { ...DEF, ...store.get() }, save = () => location.hash.startsWith('#demo') || store.set(S), t = (ko, en) => S.lang === 'ko' ? ko : en, tn = o => t(o.ko, o.en); S.stat = { ...blank(), ...S.stat }; if (!GAUGE[S.gauge]) S.gauge = OLDMODE[S.gauge] || 'mixer';
if (S.scoreMax !== MAX) { for (const b of Object.values(S.best)) { b.score = Math.round(b.score / 2); if (b.grade === 'NOW') b.grade = 'P!'; } S.scoreMax = MAX; save(); }   // 예전 만점(100만) 기록 환산
const ALT = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
const keyName = c => c.replace(/^(Key|Digit)/, '').replace('Semicolon', ';').replace('Comma', ',').replace('Period', '.').replace('Slash', '/').replace('Space', '␣').slice(0, 5);
const LV = () => [t('쉬움', 'Easy'), t('보통', 'Normal'), t('어려움', 'Hard'), t('극한', 'Extreme')], sceneName = k => tn(SCENES[k]);
// 음 속도: 곡 선택 · 설정 · 일시정지 · 플레이 중(- =) 어디서나 같은 조절기
const spd = () => S.speed.toFixed(1) + '×', spdCtl = () => `<span class="spd"><button data-spd="-1" aria-label="${t('음 속도 느리게', 'Slower notes')}">−</button><b>${spd()}</b><button data-spd="1" aria-label="${t('음 속도 빠르게', 'Faster notes')}">+</button></span>`;
function speed(d) { S.speed = Math.min(5, Math.max(.5, Math.round((S.speed + d * .1) * 10) / 10)); save(); document.querySelectorAll('.spd b').forEach(e => e.textContent = spd()); if (G) stage.v.song(G.chart.spb, G.chart.dur, S.speed / G.rate); else if (pre?.chart) pre.stage.v.song(pre.chart.spb, pre.chart.dur, S.speed); }
const player = new Player(), stage = new Stage($('#stage')), motion = new Motion($('#bg'));
const wrap = p => ({ id: p.id, title: p.title, bpm: p.bpm, user: true, proj: p });
let imports = [], ed = null, G = null, theme = 'dark', scr = '', pre = null, unlocked = false;
const sfx = k => player.ui(k, S.ui);

// ── 테마 ──
const mq = matchMedia('(prefers-color-scheme:light)');
function applyTheme() { theme = S.theme === 'auto' ? (mq.matches ? 'light' : 'dark') : S.theme; document.documentElement.dataset.theme = theme; document.documentElement.lang = S.lang; stage.setTheme(theme); motion.setTheme(theme); pre?.stage.setTheme(theme); ed?.pv?.setTheme(theme); }
mq.addEventListener('change', () => { applyTheme(); if (scr && !G && !ed) SCREENS[scr](); });

// ── 곡 준비 (별도 스레드에서 연주를 만든다) ──
let worker, jobs = new Map(), jid = 0; const tracks = new Map();
function job(msg, prog, tr = []) {
  if (!worker) { worker = new Worker(new URL('./synth-worker.js', import.meta.url), { type: 'module' }); worker.onmessage = e => { const j = jobs.get(e.data.id); if (!j) return; if (e.data.progress != null) return j.prog?.(e.data.progress); jobs.delete(e.data.id); e.data.error ? j.no(new Error(e.data.error)) : j.ok(e.data.r); }; worker.onerror = e => { for (const j of jobs.values()) j.no(new Error(e.message || 'worker')); jobs.clear(); }; }
  return new Promise((ok, no) => { const id = ++jid; jobs.set(id, { ok, no, prog }); worker.postMessage({ id, ...msg }, tr); });
}
const listeners = new Map();
function track(song) {
  if (song.track) return Promise.resolve(song.track);
  if (song.user) {
    if (song.proj.base) return track(SONGS.find(s => s.id === song.proj.base));
    for (const x of imports) x.track = null;   // 풀린 음원은 커서 지금 곡만 들고 있는다
    return lib.audio(song.id).then(async a => { if (!a) throw new Error(t('저장된 음원을 찾지 못했습니다', 'The stored audio is missing')); return song.track = { back: await player.ctx.decodeAudioData(await a.arrayBuffer()) }; });
  }
  if (!tracks.has(song.id)) {
    if (tracks.size > 2) tracks.delete(tracks.keys().next().value);
    const p = job({ song: SONGS.find(s => s.id === song.id), sr: 44100 }, v => listeners.get(song.id)?.(v)); p.catch(() => tracks.delete(song.id)); tracks.set(song.id, p);
  }
  return tracks.get(song.id).then(r => r.b || (r.b = { back: player.buffer(r.back, r.sr), lead: player.buffer(r.lead, r.sr) }));
}
const all = () => [...SONGS, ...imports], byId = id => all().find(s => s.id === id), cur = () => byId(S.song) || SONGS[0], title = s => S.lang === 'ko' ? s.title : s.en || s.title, named = s => s.user ? s.title : `${title(s)} - RhythmNow`;
const bkey = (s, l = S.level) => `${s.id}/${l}${S.scene === 'mix' ? '' : '/' + S.scene}${S.win === 'normal' ? '' : '/' + S.win}`;
const lengthOf = s => s.user ? s.proj.dur : s.sections.reduce((a, x) => a + x.bars, 0) * 240 / s.bpm, mmss = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
/** 곡 + 옵션 → 실제로 칠 악보 */
function build(song, level, o = S) {
  let c = song.user ? chartProject(song.proj, level) : chartSong(song, level); if (o.scene && o.scene !== 'mix') c = lockScene(c, o.scene);
  c = remap(c, o.mods || {}); c = applyGims(c, gimPlan(c, o.gim, S.stuntOff)); return o.mods?.mines ? addMines(c, x => gone(c.cuts || [], c.sections, x)) : c;
}

// ── 메뉴 음악: 타이틀과 메뉴는 한 곡이 이어지고, 곡 선택에서는 고른 곡이 나온다 ──
let bgmId = null, bgmTok = 0;
async function bgm(song, from = 0, len = 1e9) {
  const id = song.id; if (bgmId === id && player.playing) return; bgmId = id; const tok = ++bgmTok; if (player.playing) player.fade(0, .15);
  try { player.init(); const tr = await track(song); if (tok !== bgmTok || G || ed) return; await new Promise(r => setTimeout(r, 160)); if (tok !== bgmTok || G || ed || player.ctx.state !== 'running') { if (tok === bgmTok) bgmId = null; return; } player.start(tr, from); player.volumes(S.bgm, S.hit); player.loop = { tr, from, end: Math.min(lengthOf(song) - .4, from + len) }; } catch (e) { console.warn('bgm', e); }
}
function bgmStop() { bgmTok++; bgmId = null; player.loop = null; player.stop(); }
const THEME = SONGS[1], beatNow = p => player.playing && player.loop && bgmId === THEME.id ? player.time(p) / (60 / THEME.bpm) : p / 1000 * THEME.bpm / 60;

// ── 화면 이동 ──
function wipe(f) { if (S.calm) return f(); const w = $('#wipe'); if (w.dataset.on) { f(); return; } w.dataset.on = 1; w.innerHTML = '<i></i><i></i><i></i><i></i>'; w.className = 'in'; setTimeout(() => { f(); w.className = 'out'; setTimeout(() => { w.className = ''; delete w.dataset.on; }, 380); }, 300); }
const go = (name, snd = 'ok') => { sfx(snd); wipe(() => show(name)); };
function show(name) { if (scr === 'select' && name !== 'select') pre = null; scr = name; const h = $('#home'); h.hidden = false; h.className = name; $('#bg').hidden = name === 'select'; SCREENS[name](); applyTheme(); if (name !== 'select' && unlocked) bgm(THEME, 15); (h.querySelector('[data-first]') || h.querySelector('button'))?.focus({ preventScroll: true }); }
const head = (name, back = 'menu') => `<header><button class="bk" data-go="${back}" data-snd="back" aria-label="${t('뒤로', 'Back')}">←</button><h1>${name}</h1><span class="lvb">${t('레벨', 'Level')} <b>${levelOf(S.stat.xp)}</b></span></header>`;
const ICON = {
  play: '<path d="M30 20 82 50 30 80Z"/>', course: '<path d="M10 62h22l14-28h22l14 28h8v10H76L62 44H52L38 72H10Z"/><circle cx="21" cy="67" r="10"/><circle cx="57" cy="39" r="10"/><circle cx="85" cy="67" r="10"/>', daily: '<path d="M16 22h68v62H16Zm8 20v34h52V42ZM30 12h8v16h-8Zm32 0h8v16h-8Z"/><path d="m50 45 5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1Z"/>',
  edit: '<path d="M10 20h48v12H10Zm20 20h58v12H30Zm-16 20h30v12H14Zm44 0h28v12H58Z"/><path d="M66 10h5v80h-5Z"/>', practice: '<path fill-rule="evenodd" d="M50 12a38 38 0 1 0 .1 0Zm0 14a24 24 0 1 1-.1 0Zm0 14a10 10 0 1 0 .1 0Z"/>', records: '<path d="M14 58h18v28H14Zm26-24h18v52H40Zm26-18h18v70H66Z"/>', tree: '<path d="M46 88V60L22 40V14h9v22l19 15 19-15V14h9v26L54 60v28Z"/>', set: '<path d="M14 26h38v8H14Zm52 0h20v8H66ZM14 46h14v8H14Zm28 0h44v8H42ZM14 66h44v8H14Zm58 0h14v8H72Z"/><circle cx="59" cy="30" r="9"/><circle cx="35" cy="50" r="9"/><circle cx="65" cy="70" r="9"/>',
}, ico = k => `<svg viewBox="0 0 100 100" aria-hidden="true">${ICON[k]}</svg>`;
const TILES = () => [
  ['play', t('플레이', 'Play'), t('곡을 골라 바로 칩니다. 곡마다 난이도 네 단계.', 'Pick a song and play. Four levels each.'), 'select'], ['course', t('코스', 'Courses'), t('여러 곡을 게이지 하나로 이어서 칩니다. 직접 만들 수도 있습니다.', 'Several songs on one gauge. You can make your own.'), 'course'], ['daily', t('오늘의 도전', 'Daily challenge'), t('날짜마다 바뀌는 곡과 조건. 하루에 하나.', 'A new song and conditions every day.')], ['edit', t('에디터', 'Editor'), t('내 노래를 넣고, 악보와 코스를 직접 만듭니다.', 'Bring your own music and build charts and courses.')],
  ['practice', t('연습', 'Practice'), t('1분 동안 치는 법을 하나씩 익힙니다.', 'Learn every kind of note in a minute.')], ['records', t('기록', 'Records'), t('누적 기록과 업적, 곡별 최고 점수.', 'Totals, achievements and best scores.'), 'records'], ['tree', t('계보', 'Lineage'), t('이 게임의 장면이 어디에서 왔는지.', 'Where each view comes from.')], ['set', t('설정', 'Settings'), t('화면, 소리, 키, 판정, 기믹, 싱크.', 'Display, sound, keys, timing, gimmicks, sync.')],
];
const SCREENS = {
  title() { motion.born = performance.now(); $('#home').innerHTML = `<button class="press" data-a="enter" data-first><span>${matchMedia('(pointer:coarse)').matches ? t('화면을 누르세요', 'Tap to start') : t('아무 키나 누르세요', 'Press any key')}</span></button>`; },
  menu() {
    const x = S.stat.xp, l = levelOf(x), k = (x - levelAt(l)) / (levelAt(l + 1) - levelAt(l)); $('#home').innerHTML = `<header><img src="icon.svg" alt=""><h1>RhythmNow</h1><span class="lvb">${t('레벨', 'Level')} <b>${l}</b><i><u style="width:${k * 100}%"></u></i></span><button data-a="full">${t('전체 화면', 'Full screen')}</button>${host ? `<button data-a="quit">${t('끝내기', 'Quit')}</button>` : ''}</header>
    <nav class="tiles">${TILES().map(([k, n, d, to], i) => `<button class="tile t-${k}" ${i ? '' : 'data-first'} style="--i:${i}" data-d="${esc(d)}" ${to ? `data-go="${to}"` : `data-a="${k}"`}>${ico(k)}<b>${n}</b>${k === 'daily' && S.daily[dayKey()] ? `<em>${t('완료', 'Done')}</em>` : ''}</button>`).join('')}</nav><p class="desc" aria-live="polite"></p>`; $('.desc').textContent = TILES()[0][2];
  },
  select() {
    $('#home').innerHTML = `${head(t('곡 선택', 'Song select'))}<div class="sel"><section class="info"><div class="live"><canvas></canvas><div class="cap"></div></div><div class="det"></div></section><div class="list" role="group" aria-label="${t('곡', 'Songs')}">${all().map(x => `<button class="song" data-song="${esc(x.id)}"><span class="jx"></span><span class="tx"><b>${esc(named(x))}</b><small>${esc(x.user ? t('내 음악', 'My music') : t(x.genre, x.genreEn))}</small></span><span class="bs"></span></button>`).join('')}<button class="song add" data-a="import"><span class="tx"><b>${t('내 음악 넣기', 'Add my music')}</b><small>${t('음악 파일이나 .rhythm 파일. 기기 밖으로 나가지 않습니다', 'Music or .rhythm files. They never leave this device')}</small></span></button></div></div>`;
    document.querySelectorAll('.song[data-song]').forEach(b => b.querySelector('.jx').append(jacket(b.dataset.song, 56, theme))); pre = { stage: new Stage($('.live canvas')) }; bgmStop(); pick(cur().id, true); $('.song[aria-pressed=true]').setAttribute('data-first', '');
  },
  course() {
    const L = listCourses(S.courses); $('#home').innerHTML = `${head(t('코스', 'Courses'))}<div class="cs">${L.map((c, i) => { const b = S.course[courseKey(c, S.level)], miss = c.songs.some(id => !byId(id)), n = c.songs.length, tag = [t(`${n}곡`, n === 1 ? '1 song' : `${n} songs`), tn(GAUGE[c.gauge]) + t(' 모드', ' mode'), c.gim === 'all' && t('모든 곡에 기믹', 'gimmicks on every song'), c.gim === 'off' && t('기믹 끔', 'gimmicks off'), ...Object.keys(MODS).filter(k => c.mods?.[k]).map(k => tn(MODS[k])), c.rate && c.rate !== 1 && c.rate + '×'].filter(Boolean).join(' · ');
      return `<div class="cw" style="--i:${i}"><button class="crs" data-course="${i}" ${i ? '' : 'data-first'} ${miss ? 'disabled' : ''}><b>${esc(tn(c))}</b><span class="js"></span><small>${c.songs.map((id, q) => byId(id) ? esc(title(byId(id))) + (c.levels?.[q] != null ? ` (${LV()[c.levels[q]]})` : '') : t('지워진 곡', 'Missing song')).join(' → ')}</small><small>${esc(tag)}</small><strong>${miss ? t('지워진 곡을 빼면 칠 수 있습니다', 'Remove the missing song to play') : b ? `${b.grade} ${b.score.toLocaleString()}` : t('기록 없음', 'No record')}</strong></button><button class="ced" data-cedit="${i}" aria-label="${esc(tn(c))} ${t('편집', 'Edit')}">${t('편집', 'Edit')}</button></div>`; }).join('')}<button class="crs new" data-a="cnew"><b>${t('코스 만들기', 'New course')}</b><small>${t('곡과 순서, 난이도, 게이지, 기믹을 직접 정합니다', 'Choose the songs, order, levels, gauge and gimmicks')}</small></button></div><div class="foot">${levels()}</div>`;
    document.querySelectorAll('.crs[data-course]').forEach((b, i) => L[i].songs.slice(0, 5).forEach(id => byId(id) && b.querySelector('.js').append(jacket(id, 64, theme))));
  },
  records() {
    const s = S.stat, n = [[s.plays, t('플레이', 'Plays')], [s.clears, t('완주', 'Clears')], [s.fc, t('풀 콤보', 'Full combos')], [s.allp, t('전부 P!', 'All P!')], [s.combo, t('최대 콤보', 'Best combo')], [s.notes, t('친 음', 'Notes hit')], [Math.floor(s.time / 60), t('플레이 시간(분)', 'Minutes played')], [Object.keys(S.daily).length, t('도전한 날', 'Daily runs')]], got = ACH.filter(a => S.ach[a[0]]).length;
    $('#home').innerHTML = `${head(t('기록', 'Records'))}<div class="rec" tabindex="0" data-first><div class="big">${n.map(([v, k]) => `<div><b>${v.toLocaleString()}</b><small>${k}</small></div>`).join('')}</div><h2>${t('업적', 'Achievements')} ${got} / ${ACH.length}</h2><div class="ach">${ACH.map(a => `<div class="${S.ach[a[0]] ? 'on' : ''}"><b>${t(a[1], a[2])}</b><small>${t(a[3], a[4])}</small></div>`).join('')}</div>
    <h2>${t('곡별 최고 점수', 'Best scores')}</h2><table><tr><th>${t('곡', 'Song')}</th>${LV().map(x => `<th>${x}</th>`).join('')}</tr>${all().map(x => `<tr><td>${esc(title(x))}</td>${[0, 1, 2, 3].map(l => { const b = S.best[bkey(x, l)]; return `<td>${b ? `<b>${b.grade}</b> ${b.score.toLocaleString()}` : '–'}</td>`; }).join('')}</tr>`).join('')}</table></div>`;
  },
};
const levels = (s) => `<div class="seg" role="group" aria-label="${t('난이도', 'Difficulty')}">${LV().map((n, i) => `<button data-lv="${i}" aria-pressed="${S.level === i}">${n}${s?.stars ? `<b>${s.stars[i]}</b>` : ''}</button>`).join('')}</div>`;

// ── 곡 선택 ──
let pickT = 0;
function pick(id, first) {
  if (!first && S.song === id && pre.song) return; S.song = id; const s = cur(); if (!first) { save(); sfx('move'); } document.querySelectorAll('.song[data-song]').forEach(b => { const on = b.dataset.song === s.id; b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest' }); }); pre.song = s; detail(); $('.song[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  clearTimeout(pickT); pickT = setTimeout(() => { if (scr === 'select' && !G && !ed && pre?.song === s) bgm(s, preAt(s), 24); }, first ? 60 : 380);
}
const preAt = s => s.user ? Math.min(20, s.proj.dur * .3) : s.sections[0].bars * 240 / s.bpm;
function detail() {
  const s = cur(), b = S.best[bkey(s)], c = build(s, S.level, { ...S, mods: {} }), mods = Object.keys(MODS).filter(k => S.mods[k]); pre.chart = c; pre.J = null; pre.stage.load(c, S.speed); pre.c0 = performance.now();
  $('.det').innerHTML = `<div class="ttl"><span class="jx"></span><div><h2>${esc(named(s))}</h2><p>${esc(s.user ? t('내 음악', 'My music') : t(s.genre, s.genreEn))} · ${Math.round(s.bpm)} BPM · ${mmss(lengthOf(s))} · ${t(`음 ${c.notes.length}개`, `${c.notes.length} notes`)}</p></div><div class="bst">${b ? `<b>${b.grade}</b><span>${b.score.toLocaleString()}</span>` : `<span>${t('기록 없음', 'No record')}</span>`}</div></div>
  ${levels(s)}<div class="row"><span>${t('음 속도', 'Note speed')}</span>${spdCtl()}<button data-a="opt">${t('옵션', 'Options')}${` <b class="on">${[...mods.map(k => MODS[k].s), S.rate !== 1 ? S.rate + '×' : '', tn(GAUGE[S.gauge])].filter(Boolean).join(' ')}</b>`}${kb('O')}</button></div>
  <div class="row"><button class="go" data-a="play">${t('시작', 'Play')}</button><button data-a="auto">${t('자동 연주', 'Autoplay')}${kb('A')}</button><button data-a="edit2">${t('편집', 'Edit')}${kb('E')}</button><button data-a="rnd">${t('아무 곡', 'Random')}${kb('R')}</button></div>`;
  $('.det .jx').append(jacket(s.id, 72, theme)); document.querySelectorAll('.song[data-song]').forEach(e => { const x = S.best[bkey(byId(e.dataset.song))], st = byId(e.dataset.song).stars; e.querySelector('.bs').innerHTML = `${x ? `<b>${x.grade}</b>` : ''}${st ? `<small>${st[S.level]}</small>` : ''}`; });
}
function options() {
  const chip = (k, v, n, on, d = '') => `<button class="chip" data-${k}="${v}" aria-pressed="${on}"><b>${n}</b>${d ? `<small>${d}</small>` : ''}</button>`;
  modal(`<h2>${t('옵션', 'Options')}</h2><h3>${t('모드', 'Mode')}</h3><div class="chips two">${Object.entries(GAUGE).map(([k, m]) => chip('gauge', k, tn(m), S.gauge === k, t(m.dko, m.den))).join('')}</div>
  <h3>${t('변형', 'Modifiers')}</h3><div class="chips">${Object.entries(MODS).map(([k, m]) => chip('mod', k, tn(m), !!S.mods[k], t(m.dko, m.den))).join('')}</div>
  <h3>${t('곡 빠르기', 'Song rate')}</h3><div class="chips four">${RATES.map(r => chip('rate', r, r + '×', S.rate === r)).join('')}</div><p>${t('1배보다 느리면 최고 점수에 남지 않습니다.', 'Below 1× does not count as a best score.')}</p>
  <h3>${t('플레이 기믹', 'Gimmicks')}</h3><div class="chips three">${[['song', t('곡에 정해진 대로', 'As charted')], ['all', t('모든 곡', 'Every song')], ['off', t('끄기', 'Off')]].map(([k, n]) => chip('gim', k, n, S.gim === k)).join('')}</div>
  <div class="row"><label for="sc">${t('장면', 'Views')}</label><select id="sc"><option value="mix">${t('곡을 따라 바뀜', 'Change with the song')}</option>${Object.keys(SCENES).filter(k => k !== 'echo').map(k => `<option value="${k}"${S.scene === k ? ' selected' : ''}>${sceneName(k)}${t('만', ' only')}</option>`).join('')}</select></div><button class="go">${t('닫기', 'Close')}</button>`, '', () => { close(); if (scr === 'select') { detail(); $('[data-a=opt]').focus(); } });
  const m = $('#modal'); m.onchange = e => { if (e.target.id === 'sc') { S.scene = e.target.value; save(); } };
  m.onclick = e => { const b = e.target.closest('button'), d = b?.dataset; if (!b) return; if (b.classList.contains('go')) return onEsc(); if (d.mod) S.mods = { ...S.mods, [d.mod]: !S.mods[d.mod] }; else if (d.gauge) S.gauge = d.gauge; else if (d.rate) S.rate = +d.rate; else if (d.gim) S.gim = d.gim; save(); sfx('move'); const y = $('.box').scrollTop, q = d.mod ? `[data-mod=${d.mod}]` : d.gauge ? `[data-gauge=${d.gauge}]` : d.rate ? `[data-rate="${d.rate}"]` : `[data-gim=${d.gim}]`; options(); $('.box').scrollTop = y; $('#modal ' + q).focus({ preventScroll: true }); };
}

// ── 입력: 메뉴 ──
function enter() { if (scr !== 'title' || unlocked === 'going') return; unlocked = 'going'; player.init().then(() => { sfx('ok'); bgm(THEME, 15); }); wipe(() => { unlocked = true; show('menu'); }); }
$('#home').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; if (!unlocked && a !== 'enter') { unlocked = true; player.init(); }
  if (b.dataset.go) go(b.dataset.go, b.dataset.snd); else if (b.dataset.song) { if (b.dataset.song === S.song && pre.armed === S.song) start(false); else { pick(b.dataset.song); } pre && (pre.armed = S.song); }
  else if (b.dataset.lv) { S.level = +b.dataset.lv; save(); sfx('move'); scr === 'select' ? detail() : SCREENS[scr](); $(`[data-lv="${S.level}"]`).focus(); } else if (b.dataset.course) startCourse(listCourses(S.courses)[b.dataset.course]); else if (b.dataset.cedit) { sfx('ok'); courseEdit(listCourses(S.courses)[b.dataset.cedit]); }
  else if (a === 'enter') enter(); else if (a === 'play' || a === 'auto') start(a === 'auto'); else if (a === 'opt') { sfx('ok'); options(); } else if (a === 'edit2') edit(); else if (a === 'edit') { sfx('ok'); editHub(); } else if (a === 'cnew') { sfx('ok'); courseEdit(blankCourse(S.song, t(`내 코스 ${S.courses.length + 1}`, `My course ${S.courses.length + 1}`))); }
  else if (a === 'rnd') { const l = all().filter(s => s.id !== S.song); pick(l[Math.floor(Math.random() * l.length)].id); } else if (a === 'set') { sfx('ok'); settings(); } else if (a === 'tree') { sfx('ok'); tree(); } else if (a === 'import') $('#file').click(); else if (a === 'daily') dailyCard(); else if (a === 'practice') startPractice();
  else if (a === 'full') full(); else if (a === 'quit') ask(t('끝낼까요?', 'Quit?'), t('기록은 저장돼 있습니다.', 'Your records are saved.'), t('끝내기', 'Quit'), () => send('quit'));
});
$('#home').addEventListener('focusin', e => { const b = e.target.closest('.tile'); if (b) $('.desc').textContent = b.dataset.d; const s = e.target.closest('.song[data-song]'); if (s && pre && e.target.matches(':focus-visible') && s.dataset.song !== S.song) { pick(s.dataset.song); pre.armed = S.song; } });
$('#home').addEventListener('pointerover', e => { const b = e.target.closest('.tile'); if (b && document.activeElement !== b) { b.focus({ preventScroll: true }); sfx('move'); } });
const full = () => { if (host) send('full'); else document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => { }); };
/** 방향키 · 게임패드로 가장 가까운 단추로 옮긴다 */
function nav(dx, dy) {
  const root = $('#modal').hidden ? $('#home') : $('#modal'), it = [...root.querySelectorAll('button,select,input,[tabindex="0"]')].filter(e => !e.disabled && e.offsetParent), c = document.activeElement, box = e => { const r = e.getBoundingClientRect(), x = r.width * .09, y = r.height * .09; return { left: r.left + x, right: r.right - x, top: r.top + y, bottom: r.bottom - y }; }, q = c && root.contains(c) ? box(c) : null; if (!it.length) return; if (!q) { (root.querySelector('[data-first],.go') || it[0]).focus(); return; }
  let best = null, bs = 1e9; for (const e of it) { if (e === c) continue; const r = box(e), gap = (a0, a1, b0, b1) => Math.max(0, b0 - a1, a0 - b1), ax = (r.left + r.right - q.left - q.right) / 2, ay = (r.top + r.bottom - q.top - q.bottom) / 2, f = dx ? ax * dx : ay * dy; if (f < 4) continue; const cross = dx ? gap(q.top, q.bottom, r.top, r.bottom) : gap(q.left, q.right, r.left, r.right); if (cross > 0 && (dx ? gap(q.left, q.right, r.left, r.right) : gap(q.top, q.bottom, r.top, r.bottom)) === 0) continue; const lead = dx ? Math.max(0, dx > 0 ? r.left - q.right : q.left - r.right) : Math.max(0, dy > 0 ? r.top - q.bottom : q.top - r.bottom), side = dx ? gap(q.top, q.bottom, r.top, r.bottom) : gap(q.left, q.right, r.left, r.right), s = lead + side * 4 + f * .2 + Math.abs(dx ? ay : ax) * .05; if (s < bs) { bs = s; best = e; } }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); if (!best.closest('.song')) sfx('move'); } else (c.matches('.rec') ? c : root.querySelector('.box'))?.scrollBy(0, dy * 90);
}
/** 곡 선택 단축키 */
function quick(c) { const a = { KeyO: 'opt', KeyE: 'edit2', KeyA: 'auto', KeyR: 'rnd' }[c], sp = { Minus: -1, NumpadSubtract: -1, Equal: 1, NumpadAdd: 1 }[c]; if (sp) { speed(sp); return true; } if (!a) return false; $(`#home [data-a=${a}]`)?.click(); return true; }
const kb = k => S.labels ? ` <kbd>${k}</kbd>` : '';
function menuKey(code) {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[code], a = document.activeElement; if (!d) return false; if (a?.type === 'range' && d[0] || a?.matches('input:not([type=checkbox]):not([type=range])') && d[0]) return false; if (a?.matches('select') && d[0]) { a.selectedIndex = Math.min(a.options.length - 1, Math.max(0, a.selectedIndex + d[0])); a.dispatchEvent(new Event('change', { bubbles: true })); return true; }
  if (a?.matches('.rec')) { const b = a.scrollTop; if (d[1]) { a.scrollBy(0, d[1] * 90); if (a.scrollTop !== b || d[1] > 0) return true; } } if (a?.matches('.song[data-song]') && $('#modal').hidden && d[0]) { const l = Math.min(3, Math.max(0, S.level + d[0])); if (l !== S.level) { S.level = l; save(); sfx('move'); detail(); } return true; }
  if (a?.matches('.song') && d[1]) { const n = d[1] > 0 ? a.nextElementSibling : a.previousElementSibling; if (n) { n.focus(); n.scrollIntoView({ block: 'nearest' }); if (n.dataset.song && n.dataset.song !== S.song) pick(n.dataset.song); if (pre) pre.armed = S.song; } else if (d[1] < 0) nav(...d); return true; }
  nav(...d); return true;
}

// ── 창 ──
let onEsc = null;
let opener = null; const inert = v => { for (const q of ['#home', '#play', '#edit']) $(q).inert = v; };
function modal(html, cls, esc_) { const m = $('#modal'); if (m.hidden) opener = document.activeElement; m.hidden = false; inert(true); m.innerHTML = `<div class="box ${cls === 1 ? 'wide' : cls || ''}" role="dialog" aria-modal="true">${html}</div>`; onEsc = esc_ || null; m.onclick = m.onchange = m.oninput = null; m.querySelector('.go')?.focus({ preventScroll: true }); return m; }
const close = () => { $('#modal').hidden = true; $('#modal').innerHTML = ''; onEsc = null; inert(false); if (!G || ed) { if (opener?.isConnected && opener !== document.body && opener.offsetParent) opener.focus({ preventScroll: true }); else if (scr && !ed && document.activeElement === document.body) $('#home [data-first]')?.focus({ preventScroll: true }); } opener = null; };
/** 조작 안내: 모든 기능의 키보드 · 마우스 방법 */
function help() {
  const k = S.keys.map(keyName).join(' '), g = [[t('플레이', 'Playing'), [[t('치기', 'Hit'), `${k} · ← ↓ ↑ →`, '–'], [t('동시에 누르기', 'Chords'), t('키를 함께', 'Keys together'), '–'], [t('긴 음', 'Long notes'), t('누르고 있기', 'Hold'), '–'], [t('음 속도', 'Note speed'), '-  =', t('휠', 'Wheel')], [t('일시정지', 'Pause'), 'Esc', t('Ⅱ 단추 · 뒤로 단추', 'Ⅱ button · back button')]]],
  [t('메뉴', 'Menus'), [[t('고르기', 'Choose'), '← ↑ ↓ → · Tab', t('가리키기', 'Point')], [t('결정', 'Confirm'), 'Enter · Space', t('클릭', 'Click')], [t('뒤로', 'Back'), 'Esc', t('오른쪽 클릭 · 뒤로 단추', 'Right-click · back button')], [t('곡 선택', 'Song select'), t('← → 난이도, O 옵션, E 편집, A 자동, R 아무 곡, - = 속도', '← → level, O options, E edit, A autoplay, R random, - = speed'), t('단추 클릭, 곡은 두 번 눌러 시작', 'Click the buttons; click a song twice to start')], [t('전체 화면', 'Full screen'), 'F11', t('메뉴와 일시정지의 단추', 'Button in the menu and pause')], [t('이 안내', 'This page'), 'F1', t('설정의 조작 안내', 'Controls, in Settings')]]],
  [t('에디터', 'Editor'), [[t('놓기', 'Place'), t('← ↑ ↓ → 로 자리를 고르고 Enter', 'Arrows to pick a spot, then Enter'), t('빈 곳 클릭, 끌면 길어짐', 'Click empty space; drag to lengthen')], [t('고르고 고치기', 'Select and edit'), t('Enter 로 고르고, 한 번 더 누르면 옆 패널로. Esc 로 돌아오기', 'Enter selects; again moves to the panel. Esc returns'), t('누르면 옆 패널에서 고치기', 'Click it, then use the side panel')], [t('여러 개', 'Several'), 'Shift + Enter · Ctrl + A', t('여러 개 고르기 도구로 끌기, Shift + 클릭', 'Drag with the Select tool; Shift+click')], [t('옮기기', 'Move'), t('고른 뒤 ← ↑ ↓ →', 'Select, then ← ↑ ↓ →'), t('끌기', 'Drag')], [t('길이', 'Length'), t('[ ], 장면은 Shift 로 한 마디씩', '[ ]; Shift for a bar on scenes'), t('오른쪽 끝 끌기, 장면은 경계 끌기', 'Drag the right end; drag a scene border')], [t('지우기', 'Delete'), 'Delete', t('오른쪽 클릭', 'Right-click')], [t('새 장면', 'New scene'), t('장면을 고르고 패널의 나누기', 'Select a scene, then Split in the panel'), t('장면 줄을 끌기', 'Drag along the scene row')], [t('글 고치기', 'Edit text'), t('글자 · 메모장 위에서 \\', '\\ on Text or Notepad'), t('두 번 클릭', 'Double-click')], [t('마디 고정', 'Snap'), t('Ctrl + G. 끄면 ← → 가 0.01초', 'Ctrl+G. When off, ← → move 0.01 s'), t('확인란', 'Checkbox')], [t('복사 · 붙여넣기', 'Copy · paste'), 'Ctrl + C X V', t('단추', 'Buttons')], [t('되돌리기', 'Undo'), 'Ctrl + Z Y', t('↶ ↷ 단추', '↶ ↷ buttons')], [t('난이도', 'Level'), 'Ctrl + 1 2 3 4', t('단추', 'Buttons')], [t('재생 · 확대', 'Play · zoom'), 'Space · Ctrl + - =', t('단추 · Ctrl + 휠', 'Button · Ctrl+wheel')], [t('치면서 적기', 'Record'), `Ctrl + R, ${k}`, t('왼쪽 줄 이름 누르기', 'Press the row names on the left')], [t('나가기', 'Exit'), t('Esc 두세 번 뒤 Enter', 'Esc until Exit is lit, then Enter'), t('← 단추', '← button')]]]];
  const was = $('#modal').hidden ? null : onEsc, inSet = !$('#modal').hidden && $('#modal [data-a=cal]'), pz = G?.paused;
  modal(`<h2>${t('조작 안내', 'Controls')}</h2><p>${t('음은 키보드, 게임패드, 터치로 칩니다. 메뉴와 에디터는 키보드만으로도, 마우스만으로도, 섞어서도 됩니다.', 'Notes are played with the keyboard, a gamepad or touch. Menus and the editor work with the keyboard, the mouse, or both.')}</p><table class="help">${g.map(([h, r]) => `<tr><th>${h}</th><th>${t('키보드', 'Keyboard')}</th><th>${t('마우스', 'Mouse')}</th></tr>${r.map(x => `<tr>${x.map(y => `<td>${esc(y)}</td>`).join('')}</tr>`).join('')}`).join('')}</table><button class="go">${t('닫기', 'Close')}</button>`, 1, () => { if (inSet) settings(); else if (pz) { pauseBox(); } else close(); }).onclick = e => e.target.closest('.go') && onEsc(); $('.box').scrollTop = 0;
}
function toast(h, p) { const e = document.createElement('div'); e.innerHTML = `<small>${esc(h)}</small><b>${esc(p)}</b>`; $('#toasts').append(e); setTimeout(() => e.classList.add('off'), 3600); setTimeout(() => e.remove(), 4100); }

// ── 시작 ──
const needStunt = song => host && !S.stuntSeen && (S.stunts === 'all' || (S.stunts === 'song' && song.stunt));
function start(auto) { sfx('ok'); if (!auto && !S.seen) return intro(); if (needStunt(cur())) return stuntIntro(() => start(auto)); play(cur(), { auto }); }
function stuntIntro(then) {
  modal(`<h2>${t('게임이 창 밖으로 나갑니다', 'The game leaves its window')}</h2><p>${t('창이 움직이고, 네 조각으로 나뉘고, 뒤집힙니다. 우측 하단에 알림이 오고, 바탕화면이 연주에 반응하고, 바탕화면 아이콘의 사본이 뛰어나오고, 메모장이 열려 글이 적힙니다.', 'The window moves, splits in four and flips. Notifications arrive, the desktop reacts, copies of your desktop icons jump out, and Notepad opens and writes.')}</p>
  <p>${t('실제 파일, 배경 설정, 열어 둔 메모장은 건드리지 않습니다. Esc 를 누르면 바로 모두 제자리로 돌아옵니다. 다른 창을 정리해 두면 바탕화면이 더 잘 보입니다. 설정의 창 기믹에서 끌 수 있습니다.', 'Your files, wallpaper setting and open notes are never touched. Esc puts everything back at once. Clear other windows to see the desktop better. Turn this off under Window stunts in Settings.')}</p><button class="go">${t('시작', 'Play')}</button>`, 0, close).onclick = e => { if (!e.target.closest('.go')) return; S.stuntSeen = true; save(); close(); then(); };
}
function intro() {
  const k = S.keys.map(keyName).join('  '), f = p => { S.seen = true; save(); close(); p ? startPractice() : start(false); };
  modal(`<h2>${t('처음이신가요?', 'First time?')}</h2><p>${t(`왼쪽부터 네 자리를 <b style="color:var(--fg)">${k}</b> 로 누릅니다. 방향키와 게임패드도 되고, 화면을 만질 때는 가로로 네 칸입니다. 1분짜리 연습에서 하나씩 해 볼 수 있습니다.`, `Four positions, left to right: <b style="color:var(--fg)">${k}</b>. Arrow keys and gamepads work too; on touch, the screen is four columns. A one-minute practice walks you through it.`)}</p><button class="go" data-a="p">${t('연습부터', 'Practice first')}</button><button data-a="s">${t('바로 시작', 'Just play')}</button>`, 0, close).onclick = e => { const a = e.target.dataset.a; if (a) f(a === 'p'); };
}
/** 에디터 입구: 곡 · 코스 · 내 음악 */
function editHub() {
  const o = [['song', t('곡 편집', 'Edit a song'), t('음과 장면, 기믹을 놓습니다. 기본 곡은 사본을 고칩니다.', 'Place notes, views and gimmicks. Built-in songs are edited as copies.')], ['course', t('코스 편집', 'Edit courses'), t('새 코스를 만들거나 있는 코스를 바꿉니다.', 'Make a new course or change an existing one.')], ['music', t('내 음악 넣기', 'Add my music'), t('음악 파일로 악보를 만들어 시작합니다.', 'Start from a music file; a chart is drafted for you.')]];
  modal(`<h2>${t('에디터', 'Editor')}</h2><div class="chips one">${o.map(([k, n, d]) => `<button class="chip" data-h="${k}"><b>${n}</b><small>${d}</small></button>`).join('')}</div><button data-a="x">${t('닫기', 'Close')}</button>`, 0, close).onclick = e => { const b = e.target.closest('button'), h = b?.dataset.h; if (!b) return; close(); if (h === 'song') wipe(() => { show('select'); $('[data-a=edit2]').focus(); toast(t('곡 편집', 'Edit a song'), t('곡을 고르고 편집을 누르세요', 'Pick a song, then press Edit')); }); else if (h === 'course') go('course'); else if (h === 'music') $('#file').click(); }; $('#modal .chip').focus();
}
function courseEdit(c) {
  editCourse({ t, esc, tn, title, all, byId, LV, jacket, theme: () => theme, modal, close, sfx, ask, done(x) { if (x) { S.courses = x.drop ? dropCourse(S.courses, x.id) : putCourse(S.courses, x); save(); sfx('ok'); } if (scr !== 'course') return; SCREENS.course(); const i = listCourses(S.courses).findIndex(q => q.id === c.id); ($(`[data-cedit="${i}"]`) || $('[data-a=cnew]')).focus(); } }, c);
}
const startPractice = () => { S.seen = true; save(); sfx('ok'); const c = practice(t); play(SONGS[0], { kind: 'practice', chart: applyGims(c, gimPlan(c, 'song')), win: 'easy', gauge: 'free', rate: 1, mods: {}, back: 'menu' }); };
function startCourse(c, lv = S.level) { sfx('ok'); const first = byId(c.songs[0]); if (c.songs.some(id => needStunt(byId(id)))) return stuntIntro(() => startCourse(c, lv)); play(first, { kind: c.id === 'daily' ? 'daily' : 'course', course: c, i: 0, lv, level: c.levels?.[0] ?? lv, life: GAUGE[c.gauge].start ?? 100, sum: [], gauge: c.gauge, mods: c.mods || {}, rate: c.rate || 1, gim: c.gim || 'song', scene: 'mix', back: c.id === 'daily' ? 'menu' : 'course' }); }
function dailyCard() {
  sfx('ok'); const c = daily(dayKey()), s = byId(c.songs[0]), b = S.daily[c.key]; modal(`<h2>${t('오늘의 도전', 'Daily challenge')} · ${c.key}</h2><div class="ttl"><span class="jx"></span><div><h2>${esc(title(s))}</h2><p>${Object.keys(c.mods).map(k => tn(MODS[k])).join(' · ')}${c.rate !== 1 ? ` · ${c.rate}×` : ''} · ${t('모든 구간에 기믹', 'gimmicks throughout')}</p></div></div>${levels(s)}<p>${b ? t(`오늘 최고 ${b.score.toLocaleString()} (${b.grade})`, `Today's best ${b.score.toLocaleString()} (${b.grade})`) : t('아직 치지 않았습니다. 여러 번 해도 됩니다.', 'Not played yet. Try as often as you like.')}</p><div class="row"><button class="go" data-a="ok">${t('도전', 'Go')}</button><button data-a="x">${t('닫기', 'Close')}</button></div>`, '', close).onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.lv) { S.level = +b.dataset.lv; save(); dailyCard(); $(`#modal [data-lv="${S.level}"]`).focus(); } else { close(); if (b.dataset.a === 'ok') startCourse(c); } }; $('#modal .jx').append(jacket(s.id, 72, theme));
}

const winText = () => ['pp', 'p', 'g', 'b'].map(k => `${NAME[k]} ${Math.round(WIN[S.win][k] * 1000)}`).join(' · ') + ' ms';
function settings() {
  const f = (k, n, sub, inner) => `<label class="f"><span>${n}${sub ? `<small>${sub}</small>` : ''}</span>${inner}</label>`, opt = (k, o) => `<select data-k="${k}">${o.map(([v, n]) => `<option value="${v}"${String(S[k]) === String(v) ? ' selected' : ''}>${n}</option>`).join('')}</select>`, chk = k => `<input type="checkbox" data-k="${k}"${S[k] ? ' checked' : ''}>`, rng = k => `<input type="range" data-k="${k}" min="0" max="1" step=".05" value="${S[k]}">`, kinds = o => `<div class="kinds">${Object.entries(o).map(([k, n]) => `<label><input type="checkbox" data-kind="${k}"${S.stuntOff[k] ? '' : ' checked'}>${Array.isArray(n) ? t(...n) : tn(n)}</label>`).join('')}</div>`;
  const m = modal(`<h2>${t('설정', 'Settings')}</h2><div><h3>${t('판정과 키', 'Timing and keys')}</h3><div class="f"><span>${t('음 속도', 'Note speed')}<small>${t('빠를수록 음 사이가 넓어집니다. 플레이 중에는 - 와 = 키', 'Faster means more space between notes. While playing: - and = keys')}</small></span>${spdCtl()}</div>
  ${f('win', t('판정 범위', 'Timing windows'), `<span class="wins">${winText()}</span>`, opt('win', [['easy', t('쉬움', 'Easy')], ['normal', t('보통', 'Normal')], ['hard', t('어려움', 'Hard')]]))}
  <div class="f"><span>${t('싱크', 'Sync')} <b>${S.offset > 0 ? '+' : ''}${S.offset} ms</b></span><button data-a="cal">${t('싱크 맞추기', 'Calibrate')}</button></div><div class="f"><span>${t('키', 'Keys')}</span><span class="keys">${S.keys.map((k, i) => `<button data-key="${i}">${esc(keyName(k))}</button>`).join(' ')} <button data-a="dk">${t('기본값', 'Default')}</button></span></div><div class="f"><span>${t('모든 조작', 'All controls')}</span><button data-a="help">${t('조작 안내', 'Controls')}${kb('F1')}</button></div>${f('labels', t('자리에 키 표시', 'Show keys on positions'), '', chk('labels'))}
  <h3>${t('소리', 'Sound')}</h3>${f('music', t('플레이 음악', 'Music while playing'), '', rng('music'))}${f('bgm', t('메뉴 음악', 'Menu music'), '', rng('bgm'))}${f('hit', t('타격음', 'Hit sound'), '', rng('hit'))}${f('tone', t('타격음 종류', 'Hit sound type'), t('곡과 상관없이 늘 같은 소리입니다', 'The same sound for every note and song'), opt('tone', [['click', t('딱', 'Click')], ['clap', t('박수', 'Clap')], ['drum', t('북', 'Drum')]]))}${f('ui', t('메뉴 효과음', 'Menu sounds'), '', rng('ui'))}
  <h3>${t('화면', 'Display')}</h3>${f('theme', t('테마', 'Theme'), '', opt('theme', [['auto', t('시스템 따름', 'Follow system')], ['dark', t('다크', 'Dark')], ['light', t('라이트', 'Light')]]))}${f('lang', t('언어', 'Language'), '', opt('lang', [['ko', '한국어'], ['en', 'English']]))}${f('calm', t('움직임 줄이기', 'Reduce motion'), t('배경 움직임과 화면 전환을 끕니다', 'Turns off background motion and transitions'), chk('calm'))}${f('boot', t('부팅 애니메이션', 'Startup animation'), t('앱을 켤 때 부팅 애니메이션 보기', 'Plays when the app opens'), chk('boot'))}
  <h3>${t('플레이 기믹', 'Gimmicks')}</h3>${f('gim', t('쓰는 곳', 'Where'), t('판정 시각은 바꾸지 않습니다', 'Timing itself never changes'), opt('gim', [['song', t('곡에 정해진 대로', 'As charted')], ['all', t('모든 곡', 'Every song')], ['off', t('끄기', 'Off')]]))}${kinds(GIMS)}
  ${host ? `<h3>${t('창 기믹', 'Window stunts')}</h3>${f('stunts', t('쓰는 곳', 'Where'), t('창, 알림, 바탕화면, 메모장이 함께 연주합니다', 'Windows, notifications, desktop and Notepad join in'), opt('stunts', [['song', t('기믹 곡에서만', 'Stunt songs only')], ['all', t('모든 곡', 'Every song')], ['off', t('끄기', 'Off')]]))}${kinds(KINDS)}` : ''}
  <h3>${t('기록', 'Records')}</h3><div class="f"><span>${t('점수와 업적', 'Scores and achievements')}<small>${t('이 기기에만 저장됩니다', 'Stored only on this device')}</small></span><button data-a="wipe">${t('모두 지우기', 'Erase all')}</button></div></div><button class="go" data-a="x">${t('닫기', 'Close')}</button>`, 0, () => { close(); if (scr && !G) { SCREENS[scr](); $('#home [data-a=set]')?.focus(); } });
  m.onchange = e => { const k = e.target.dataset.k, kind = e.target.dataset.kind; if (kind) { S.stuntOff = { ...S.stuntOff, [kind]: !e.target.checked }; save(); } if (!k) return; S[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value; save(); applyTheme(); if (player.playing) player.volumes(S.bgm, S.hit); if (k === 'tone' || k === 'hit') { player.tone = S.tone; player.init().then(() => { player.volumes(S.bgm, S.hit); player.tap(); }); } if (k === 'ui') sfx('ok'); if (k === 'win') $('.wins').textContent = winText(); if (k === 'lang') settings(); };
  m.onclick = e => {
    const b = e.target.closest('button'), a = b?.dataset.a; if (!b) return; if (a === 'x') onEsc(); else if (a === 'help') help(); else if (a === 'dk') { S.keys = [...DEF.keys]; save(); settings(); } else if (a === 'cal') { bgmStop(); calibrate(); } else if (a === 'wipe') ask(t('기록을 지울까요?', 'Erase records?'), t('최고 점수, 누적 기록, 업적, 코스와 도전 기록을 지웁니다. 되돌릴 수 없습니다. 넣은 곡, 만든 코스, 설정은 남습니다.', 'Erases best scores, totals, achievements, course and daily records. This cannot be undone. Your songs, courses and settings stay.'), t('지우기', 'Erase'), () => { Object.assign(S, { best: {}, stat: blank(), ach: {}, course: {}, daily: {} }); save(); SCREENS[scr](); });
    else if (b.dataset.key) { b.textContent = '…'; const h = ev => { ev.preventDefault(); ev.stopImmediatePropagation(); removeEventListener('keydown', h, true); if (ev.code !== 'Escape' && ev.code !== 'Enter' && !(ev.code in ALT)) { const i = +b.dataset.key, o = S.keys.indexOf(ev.code); if (o >= 0) S.keys[o] = S.keys[i]; S.keys[i] = ev.code; save(); } settings(); }; addEventListener('keydown', h, true); }
  };
}

async function calibrate() {
  await player.init(); player.volumes(S.music, Math.max(.6, S.hit)); const c = player.ctx, t0 = c.currentTime + .6, src = []; for (let i = 0; i < 60; i++) src.push(player.tap(t0 + i * .5, i % 4 ? 1 : 1.5));
  let d = [], val = null; const end = () => { src.forEach(s => { try { s.stop(); } catch { } }); removeEventListener('keydown', kd, true); player.volumes(S.bgm, S.hit); settings(); if (scr !== 'select') bgm(THEME, 15); };
  const m = modal(`<h2>${t('싱크 맞추기', 'Calibrate')}</h2><p>${t('똑딱 소리에 맞춰 아무 키나 누르거나 아래를 두드리세요. 12번이면 충분합니다. 블루투스 이어폰을 쓸 때 특히 필요합니다.', 'Press any key or tap below in time with the clicks. Twelve taps are enough. Most useful with Bluetooth audio.')}</p><button id="tap">0 / 12</button><div class="row"><button data-a="x">${t('취소', 'Cancel')}</button><button data-a="zero">${t('0 으로', 'Reset to 0')}</button><button class="go" data-a="ok" disabled>${t('저장', 'Save')}</button></div>`, 0, end);
  const tap = p => { const x = (player.heard(p) - t0) / .5, e = (x - Math.round(x)) * 500; if (x < -.5) return; d.push(e); const s = d.slice(-16).sort((a, b) => a - b), md = s[s.length >> 1]; val = Math.round(md); $('#tap').textContent = d.length < 12 ? `${d.length} / 12` : `${val > 0 ? '+' : ''}${val} ms`; if (d.length >= 12) m.querySelector('[data-a=ok]').disabled = false; };
  const kd = e => { if (e.code === 'Escape' || e.code === 'Tab' || (e.code === 'Enter' && document.activeElement.id !== 'tap')) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) tap(e.timeStamp); };
  addEventListener('keydown', kd, true); $('#tap').onpointerdown = e => tap(e.timeStamp); $('#tap').focus();
  m.onclick = e => { const a = e.target.dataset.a; if (a === 'ok') { S.offset = val; save(); end(); } else if (a === 'zero') { S.offset = 0; save(); end(); } else if (a === 'x') end(); };
}

function tree() {
  modal(`<h2>${t('리듬게임의 계보', 'A lineage of rhythm games')}</h2><p>${t('리듬게임을 하나씩 놓고 보면 악보는 모두 같습니다. 언제, 어느 자리. 다른 것은 그것을 보여 주는 방법입니다. RhythmNow 의 장면은 그 방법들에서 왔습니다.', 'Line rhythm games up and the score is always the same: when, and which position. What differs is how it is shown. The scenes in RhythmNow come from those ways of showing.')}</p>
  <div class="tree">${LINEAGE.map(l => `<article><div><h3>${t(l.ko, l.en)}</h3><small>${l.y}${l.scene ? ` · ${t('장면', 'scene')} ${sceneName(l.scene)}` : ''}</small></div><div><p>${t(l.dko, l.den)}</p><small>${esc(l.g)}</small></div></article>`).join('')}</div><button class="go">${t('닫기', 'Close')}</button>`, 1, close).onclick = e => e.target.closest('.go') && close();
  $('.box').scrollTop = 0;
}

// ── 내 음악 · 에디터 ──
const note = (h, p) => { modal(`<h2>${esc(h)}</h2><p>${esc(p)}</p><button class="go">${t('닫기', 'Close')}</button>`, 0, close).onclick = e => e.target.closest('.go') && close(); };
function ask(h, p, yes, f, no = close) { modal(`<h2>${esc(h)}</h2><p>${esc(p)}</p><div class="row"><button data-a="no">${t('취소', 'Cancel')}</button><button data-a="yes">${esc(yes)}</button></div>`, 0, () => no()).onclick = e => { const a = e.target.dataset.a; if (a === 'no') no(); if (a === 'yes') { close(); f(); } }; $('#modal [data-a=no]').focus(); }
/** 이름을 직접 바꾸지 않은 곡이면 '원곡명 - 제작자' 로. 바꿨으면 true */
async function retitle(p, audio) { const g = await readTags(audio), n = nameOf(g, ''); if (!g.artist || p.title !== g.title || n === p.title) return false; p.title = n; return true; }
$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; await player.init(); let name = f.name.replace(/\.[^.]+$/, '').slice(0, 120);
  modal(`<h2>${esc(name)}</h2><p>${t('박자를 찾고 악보를 만드는 중', 'Finding the beat and writing a chart')}</p><progress max="1"></progress>`);
  try {
    let p, audio = f;
    if (/\.rhythm$/i.test(f.name)) { const u = await unpack(f); p = u.p; audio = u.audio; if (audio) await retitle(p, audio); if (audio) p.dur = (await player.ctx.decodeAudioData(await audio.arrayBuffer())).duration; }
    else {
      const b = await player.ctx.decodeAudioData(await f.arrayBuffer()); if (b.duration < 20 || b.duration > 900) throw new Error('length');
      const pcm = new Float32Array(b.length); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) pcm[i] += d[i] / b.numberOfChannels; }
      const a = await job({ pcm, sr: b.sampleRate }, v => { const q = $('#modal progress'); if (q) q.value = v; }, [pcm.buffer]); if (a.onsets.length < 20) throw new Error('beat'); p = fromAnalysis(nameOf(await readTags(f), name), a); audio = new Blob([f]);
    }
    await lib.add(p, audio); imports.push(wrap(p)); S.song = p.id; save(); close(); show('select');
  } catch (err) {
    note(name, { length: t('20초에서 15분 사이의 곡을 골라 주세요.', 'Pick a track between 20 seconds and 15 minutes.'), short: t('곡이 너무 짧습니다.', 'The track is too short.'), beat: t('박자를 찾지 못했습니다. 타악기가 또렷한 곡으로 해 보세요.', 'No clear beat found. Try a track with stronger percussion.'), format: t('RhythmNow 에서 내보낸 파일이 아니거나 손상됐습니다.', 'This is not a RhythmNow export, or it is damaged.') }[err.message] || (err.name === 'QuotaExceededError' ? t('저장 공간이 모자랍니다. 쓰지 않는 곡을 지워 주세요.', 'Not enough storage. Delete songs you no longer use.') : t('이 파일은 열 수 없습니다. MP3, FLAC, WAV, M4A 를 지원합니다.', 'This file could not be opened. MP3, FLAC, WAV and M4A are supported.')));
  }
};
async function edit() {
  let s = cur(); await player.init();
  if (!s.user) { const p = fromSong(s, named(s) + t(' (편집)', ' (edit)')); try { await lib.add(p); } catch (e) { return note(title(s), String(e?.message || e)); } s = wrap(p); imports.push(s); S.song = p.id; save(); }   // 기본 곡은 사본을 고친다
  sfx('ok'); bgmStop(); pre = null; wipe(() => openEditor(new Editor(kit, s)));
}
function openEditor(e) { ed = e; $('#home').hidden = $('#bg').hidden = true; e.open().then(() => e.pv.setTheme(theme)).catch(err => { if (e.alive) e.close(); kit.back(); note(e.p.title, String(err?.message || err)); }); e.pv.setTheme(theme); }
const kit = {
  S, save, t, esc, LV, keyName, sceneName, modal, close, ask, player, track, back() { ed = null; show('select'); },
  async remove(s) { imports = imports.filter(x => x !== s); if (S.song === s.id) S.song = SONGS[0].id; for (const k of Object.keys(S.best)) if (k.startsWith(s.id + '/')) delete S.best[k]; save(); kit.back(); try { await lib.remove(s.id); } catch (e) { note(s.title, String(e?.message || e)); } },
  help, async playFrom(song, lv, from, auto, was) {
    ed = null; S.level = lv; const c = build(song, lv, { gim: S.gim, mods: {}, scene: 'mix' }); let tr; try { tr = await track(song); } catch (e) { kit.back(); return note(song.title, e.message); }
    begin(song, { ...c, notes: c.notes.filter(n => n.t >= from - .01) }, tr, { kind: 'editor', auto, from, gauge: 'free', rate: 1, mods: {}, gim: S.gim, scene: 'mix', win: S.win, level: lv, life: 100, done() { const e = new Editor(kit, song); Object.assign(e, { lv, cur: was.cur, sx: was.sx, z: was.z, grid: was.grid, undoS: was.undoS, redoS: was.redoS }); openEditor(e); } });
  },
};

// ── 플레이 ──
async function play(song, o) {
  o = { kind: 'free', gauge: S.gauge, rate: S.rate, mods: S.mods, gim: S.gim, scene: S.scene, win: S.win, back: 'select', level: S.level, ...o }; o.life ??= GAUGE[o.gauge].start ?? 100; const inited = player.init(); let chart = o.chart || build(song, o.level, o), gone_ = false;
  bgmTok++; bgmId = null; player.loop = null; if (player.playing) player.fade(0, .25); const wait = setTimeout(() => { modal(`<h2>${esc(title(song))}</h2><p>${t('연주를 만드는 중', 'Performing the song')}</p><progress max="1"></progress>`, 0, () => { gone_ = true; close(); show(o.back); }); }, 200);
  listeners.set(song.id, v => { const p = $('#modal progress'); if (p) p.value = v; });
  let tr; try { await inited; tr = await track(song); } catch (e) { clearTimeout(wait); note(t('곡을 만들지 못했습니다', 'Could not prepare the song'), e.message); return; }
  clearTimeout(wait); if (gone_) return; close(); if (location.hash.startsWith('#demo')) return begin(song, chart, tr, o); wipe(() => { player.stop(); begin(song, chart, tr, o); });
}
const msText = d => { const m = Math.round(d * 1000); return (m > 0 ? '+' : m < 0 ? '−' : '') + Math.abs(m) + ' ms'; };
function begin(song, chart, tr, o) {
  stage.c.style.transform = ''; pre = null; $('#home').hidden = $('#bg').hidden = true; $('#play').hidden = false; player.volumes(S.music, S.hit); stage.mod = o.mods; stage.fit(); stage.load(chart, S.speed / o.rate);
  G = { song, chart, tr, o, auto: !!o.auto, rate: o.rate, life: o.life, held: [false, false, false, false], down: new Map(), judge: null, cap: -1, paused: false, last: performance.now(), rel: [0, 0, 0, 0] }; G.W = new Stunts(chart, stage, S.calm || o.kind === 'practice' ? 'off' : S.stunts, S.stuntOff, o.rate);
  G.J = new Judge(chart, { win: o.win, rate: o.rate, on: ev => {
    const th = THEMES[theme]; if (ev.mine) { player.tap(0, .45); if (!G.auto) G.life = gaugeStep(o.gauge, G.life, 'mine'); G.judge = { text: t('지뢰', 'MINE'), color: th.lanes[0], at: performance.now() }; return; }
    if (!ev.tail) G.W?.hit(ev.n.lane, ev.j === 'm'); if (ev.j !== 'm' && !ev.tail) stage.hit(ev.n.lane, ev.j); if (!G.auto) G.life = gaugeStep(o.gauge, G.life, ev.j, G.J.units); if (G.J && G.J.combo && G.J.combo % 100 === 0) { const c = $('#hud .cmb'); c.textContent = G.J.combo; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
    if (ev.tail && ev.j !== 'm') return;
    G.judge = { text: NAME[ev.j], tag: ev.d != null && ev.j !== 'pp' ? (ev.d < 0 ? '[E]' : '[L]') : '', sub: ev.d != null ? msText(ev.d) : '', color: { pp: th.now, p: th.lanes[2], g: th.lanes[3], b: th.lanes[1], m: th.lanes[0] }[ev.j], at: performance.now() };
  } });
  const mt = [...Object.keys(MODS).filter(k => o.mods[k]).map(k => tn(MODS[k])), o.rate !== 1 ? o.rate + '×' : '', tn(GAUGE[o.gauge]) + t(' 모드', ' mode')].filter(Boolean).join(' · '), sub = o.kind === 'practice' ? t('연습', 'Practice') : `${LV()[o.level]}${o.course && o.kind === 'course' ? ` · ${o.i + 1} / ${o.course.songs.length}` : ''}${mt ? ' · ' + mt : ''}`;
  $('#hud').innerHTML = `<div class="bar"></div><div class="sc">0</div><div class="sm"></div>${o.gauge === 'free' ? '' : `<div class="life ${o.gauge}"><i></i>${o.gauge === 'volume' ? `<u style="left:${NEED}%"></u>` : ''}</div><div class="lt">${tn(GAUGE[o.gauge])} <b></b></div>`}<div class="cap"><b></b><span></span></div><div class="lead"></div><div class="cmb"></div>${o.from || location.hash.startsWith('#demo') ? '' : `<div class="ready"><span class="jx"></span><b>${o.kind === 'practice' ? sub : esc(named(song))}</b><small>${o.kind === 'practice' ? '' : esc(sub)}</small><em>READY</em></div>`}<button aria-label="${t('일시정지', 'Pause')}">Ⅱ</button>`; $('#hud .ready .jx')?.append(jacket(song.id, 120, theme)); $('#hud button').onclick = pause; document.activeElement?.blur();
  player.start(tr, G.from = o.from ? Math.max(-1.2, o.from - 1.5) : (location.hash.startsWith('#demo') ? -1.2 : -2.4) * o.rate, o.rate);
}
const now = p => player.time(p), jt = p => now(p) - S.offset / 1000 * G.rate;
function press(lane, perf) { if (!G || G.paused || G.auto) return; G.held[lane] = true; stage.flash[lane] = 1; player.tap(); G.J.press(lane, jt(perf)); }
function release(lane, perf) { if (!G || G.auto) return; G.held[lane] = false; if (!G.paused) G.J.release(lane, jt(perf)); }
const hit = (id, lane, perf) => { G.down.set(id, lane); press(lane, perf); };
const laneOf = c => { const i = S.keys.indexOf(c); return i >= 0 ? i : ALT[c] ?? -1; };
addEventListener('click', e => { const b = e.target.closest?.('[data-spd]'); if (b) speed(+b.dataset.spd); });
const back = () => { if (!$('#modal').hidden) { onEsc?.(); sfx('back'); } else if (G) pause(); else if (scr === 'menu') go('title', 'back'); else if (scr !== 'title') go('menu', 'back'); };
addEventListener('keydown', e => {
  if (e.code === 'F1') { e.preventDefault(); if (!G || G.paused) help(); return; } if (ed && $('#modal').hidden) return; if (e.code === 'F11') { if (!host) { e.preventDefault(); full(); } return; } if (scr === 'title' && !G && $('#modal').hidden) { if (!e.repeat && !['ControlLeft', 'AltLeft', 'MetaLeft', 'Tab', 'ShiftLeft', 'ControlRight', 'AltRight', 'ShiftRight', 'MetaRight'].includes(e.code)) { e.preventDefault(); enter(); } return; }
  if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) back(); return; } if (document.activeElement?.tagName === 'TEXTAREA') return; if (/INPUT/.test(document.activeElement?.tagName) && !/range|checkbox/.test(document.activeElement.type) && !/^Arrow/.test(e.code)) return; if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!G || G.paused) { if (menuKey(e.code)) e.preventDefault(); else if (scr === 'select' && $('#modal').hidden && !G && quick(e.code)) e.preventDefault(); return; }
  const l = laneOf(e.code), sp = { Minus: -1, NumpadSubtract: -1, Equal: 1, NumpadAdd: 1 }[e.code]; if (l < 0 && sp) { e.preventDefault(); speedNow(sp); return; } if (l < 0) return; e.preventDefault(); if (e.repeat || G.down.has(e.code)) return; hit(e.code, l, e.timeStamp);
});
const speedNow = d => { speed(d); G.judge = { text: spd(), sub: t('음 속도', 'Note speed'), color: THEMES[theme].fg, at: performance.now() }; };
const lift = (id, p) => { if (G?.down.has(id)) { const l = G.down.get(id); G.down.delete(id); if (![...G.down.values()].includes(l)) release(l, p); } };
addEventListener('keyup', e => lift(e.code, e.timeStamp));
const cv = $('#stage');   // 터치: 가로로 네 칸. 레인이 자리를 바꾸면 보이는 자리를 따른다.
cv.addEventListener('pointerdown', e => { if (!G || G.paused || e.pointerType === 'mouse') return; e.preventDefault(); const c = Math.min(3, Math.floor(e.clientX / innerWidth * 4)), T = now(e.timeStamp), l = [0, 1, 2, 3].sort((a, b) => Math.abs(seat(G.chart, a, T) - c) - Math.abs(seat(G.chart, b, T) - c))[0]; hit(e.pointerId, l, e.timeStamp); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => lift(e.pointerId, e.timeStamp));
addEventListener('blur', () => { if (G && !G.auto) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G) pause(); else if (!ed && player.playing) { player.ctx.suspend(); } } else if (player.ctx && unlocked) player.ctx.resume(); });
// 마우스는 음을 치지 않는다: 휠은 음 속도, 오른쪽 클릭과 뒤로 단추는 메뉴의 뒤로
let menuRight = false, wheel = 0;
cv.addEventListener('wheel', e => { if (!G || G.paused) return; wheel += e.deltaY; if (Math.abs(wheel) >= 60) { speedNow(wheel < 0 ? 1 : -1); wheel = 0; } }, { passive: true });
addEventListener('mousedown', e => { menuRight = e.button === 2 && (!G || G.paused); }, true);
addEventListener('mouseup', e => { if (e.button === 3) { e.preventDefault(); if (!ed || !$('#modal').hidden) back(); } });
document.addEventListener('contextmenu', e => { if (e.target.closest?.('textarea,input:not([type=range]):not([type=checkbox])')) return; e.preventDefault(); if (menuRight && (!ed || !$('#modal').hidden)) back(); menuRight = false; });
// 게임패드: 왼손 두 단추 · 오른손 두 단추
const PAD = { 4: 0, 14: 0, 12: 1, 13: 1, 15: 1, 6: 1, 0: 2, 2: 2, 3: 2, 7: 2, 1: 3, 5: 3 }; let padWas = [];
function pads(p) {
  const g = [...(navigator.getGamepads?.() || [])].find(x => x?.connected); if (!g) return; const b = g.buttons.map(x => x.pressed), hitB = i => b[i] && !padWas[i]; const ax = [g.axes[0] < -.6, g.axes[0] > .6, g.axes[1] < -.6, g.axes[1] > .6]; ax.forEach((v, i) => b[100 + i] = v);
  if (G && !G.paused) { for (const i in PAD) { if (hitB(i)) { G.down.set('p' + i, PAD[i]); press(PAD[i], p); } else if (!b[i] && padWas[i]) lift('p' + i, p); } if (hitB(9)) pause(); }
  else if (!ed || !$('#modal').hidden) { if (scr === 'title' && !G) { if ([0, 1, 2, 3, 9].some(hitB)) enter(); } else { for (const [i, c] of [[14, 'ArrowLeft'], [15, 'ArrowRight'], [12, 'ArrowUp'], [13, 'ArrowDown'], [100, 'ArrowLeft'], [101, 'ArrowRight'], [102, 'ArrowUp'], [103, 'ArrowDown']]) if (hitB(i)) menuKey(c); if (hitB(0)) document.activeElement?.click?.(); if (hitB(1)) back(); } } padWas = b;
}

const leave = () => G.o.kind === 'editor' ? t('에디터로', 'Back to editor') : { select: t('곡 고르기', 'Song list'), course: t('코스 고르기', 'Course list'), menu: t('메뉴로', 'Main menu') }[G.o.back];
function pause() {
  if (!G || G.paused) return; G.pos = now(); G.paused = true; player.stop(); G.W.stop(); G.down.clear(); G.held.fill(false);
  pauseBox();
}
function pauseBox() {
  modal(`<h2>${t('일시정지', 'Paused')}</h2><p>${G.o.kind === 'practice' ? t('연습', 'Practice') : `${esc(title(G.song))} · ${LV()[G.o.level]}`}</p><button class="go" data-a="go">${t('이어서', 'Resume')}</button><div class="row"><span>${t('음 속도', 'Note speed')}</span>${spdCtl()}</div><div class="row">${G.o.kind === 'course' ? '<span></span>' : `<button data-a="re">${t('처음부터', 'Restart')}</button>`}<button data-a="full">${t('전체 화면', 'Full screen')}</button><button data-a="help">${t('조작 안내', 'Controls')}</button><button data-a="out">${leave()}</button></div>`, 0, resume)
    .onclick = e => { const a = e.target.dataset.a; if (a === 'go') resume(); else if (a === 're') again(); else if (a === 'full') full(); else if (a === 'help') help(); else if (a === 'out') quit(); };
}
function resume() { close(); player.volumes(S.music, S.hit); player.start(G.tr, Math.max(G.from, G.pos - 2 * G.rate), G.rate); G.paused = false; for (let l = 0; l < 4; l++) { const h = G.J.hold[l]; if (h) { G.J.hold[l] = null; h.state = 2; G.J.give(h, 'pp', null, true); } } }   // 멈추면서 놓은 긴 음은 봐준다
const again = () => { const g = G; g.W.end(); close(); player.stop(); if (g.o.mods.random && g.o.kind !== 'editor' && !g.o.chart) g.chart = build(g.song, g.o.level, g.o); begin(g.song, g.chart, g.tr, g.o); };
function quit() { const o = G.o; G.W.end(); sfx('back'); wipe(() => { player.stop(); G = null; close(); $('#play').hidden = true; if (o.kind === 'editor') return o.done(); show(o.back); }); }

function fail() { G.paused = true; G.W.end(); player.fade(0, .7); sfx('fail'); const e = $('#hud .cmb'); e.textContent = t('게이지가 비었습니다', 'Gauge empty'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); const g = G; setTimeout(() => { if (G === g) finish(true); }, 1000); }
/** 볼륨업: 마지막 곡이 끝났을 때 70% 를 넘지 못하면 실패 */
const short = () => !G.auto && G.o.gauge === 'volume' && G.life < NEED && !(G.o.course && G.o.i + 1 < G.o.course.songs.length);
function finish(failed) {
  const g = G, o = g.o, r = g.J.result(), real = !g.auto && o.kind !== 'editor' && o.kind !== 'practice' && o.gauge !== 'free', lv = o.level; g.W.end(); player.stop(); g.paused = true; if (failed) r.grade = 'F';
  const save_ = real && (o.kind === 'free' || (o.kind === 'course' && o.gim === 'song' && !Object.values(o.mods).some(Boolean) && o.rate === 1)) && !failed && o.rate >= 1, k = `${g.song.id}/${lv}${o.scene === 'mix' ? '' : '/' + o.scene}${o.win === 'normal' ? '' : '/' + o.win}`, old = S.best[k], best = save_ && (!old || r.score > old.score); if (best) S.best[k] = { score: r.score, grade: r.grade };
  let last = true, tot = null, news = null; if (o.course) { o.sum.push({ id: g.song.id, score: r.score, grade: r.grade, acc: r.acc }); last = failed || o.i + 1 >= o.course.songs.length; if (last && real) { const n = o.course.songs.length, acc = o.sum.reduce((a, x) => a + x.acc, 0) / n; tot = { score: o.sum.reduce((a, x) => a + x.score, 0), grade: failed ? 'F' : acc >= .97 ? 'S' : acc >= .9 ? 'A' : acc >= .8 ? 'B' : acc >= .65 ? 'C' : 'D' }; const box = o.kind === 'daily' ? S.daily : S.course, id = o.kind === 'daily' ? o.course.key : courseKey(o.course, o.lv); news = !failed && !box[id]; if (!failed && (!box[id] || box[id].score < tot.score)) box[id] = tot; } }
  let gain = null; if (real) { gain = addRecord(S.stat, S.ach, { ...r, clear: !failed, song: g.song.id, level: lv, win: o.win, mods: o.mods, rate: o.rate, gauge: o.gauge, hits: r.count.pp + r.count.p + r.count.g + r.count.b, time: Math.max(0, Math.min(now(), g.chart.dur)) / o.rate || g.chart.dur / o.rate, scenes: g.chart.sections.filter((s, i) => r.bySec[i]?.[1]).map(s => s.scene), courseDone: o.kind === 'course' && last && !failed && o.course.songs.length > 2, dailyDone: o.kind === 'daily' && last && news }, SONGS.map(s => s.id)); save(); gain.fresh.forEach((id, i) => setTimeout(() => { const a = ACH.find(a => a[0] === id); toast(t('업적', 'Achievement'), t(a[1], a[2])); }, 900 + i * 500)); }
  const by = {}; g.chart.sections.forEach((s, i) => { const b = r.bySec[i]; if (b && b[1]) { const q = by[s.scene] ||= [0, 0]; q[0] += b[0]; q[1] += b[1]; } }); const ms = Math.round(r.mean * 1000), n = r.deltas.length, next = o.course && !last ? byId(o.course.songs[o.i + 1]) : null; sfx(failed ? 'fail' : 'win');
  const tip = g.auto || n < 20 ? '' : Math.abs(ms) >= 15 ? `<div class="row"><p>${t(`평균 ${Math.abs(ms)} ms ${ms < 0 ? '빠르게' : '늦게'} 눌렀습니다.`, `You pressed ${Math.abs(ms)} ms ${ms < 0 ? 'early' : 'late'} on average.`)}</p><button data-a="fix">${t('싱크에 반영', 'Apply to sync')}</button></div>` : `<p>${t(`평균 오차 ${ms} ms, 흔들림 ±${Math.round(r.sd * 1000)} ms`, `Mean error ${ms} ms, spread ±${Math.round(r.sd * 1000)} ms`)}</p>`;
  const tags = [o.kind === 'practice' ? t('연습', 'Practice') : LV()[lv], tn(GAUGE[o.gauge]) + t(' 모드', ' mode'), o.gauge === 'free' && o.kind !== 'practice' && t('기록 안 함', 'not recorded'), g.auto && t('자동 연주', 'Autoplay'), ...Object.keys(MODS).filter(k => o.mods[k]).map(k => tn(MODS[k])), o.rate !== 1 && o.rate + '×', o.course && o.kind === 'course' && `${tn(o.course)} ${o.i + 1} / ${o.course.songs.length}`].filter(Boolean).join(' · ');
  modal(`<div class="rl"><span class="jx"></span><h2>${o.kind === 'practice' ? t('연습', 'Practice') : esc(named(g.song))}</h2><p>${o.kind === 'practice' ? '' : esc(tags)}</p><div class="grade g${r.grade === 'P!' ? 'P' : r.grade}">${r.grade}</div><p class="fl">${failed ? (o.gauge === 'volume' ? t(`볼륨 ${Math.floor(g.life)}%, ${NEED}% 를 넘기지 못했습니다`, `Volume ${Math.floor(g.life)}%, short of ${NEED}%`) : t('게이지가 비었습니다', 'Gauge empty')) : r.grade === 'P!' ? t('전부 P!', 'All P!') : r.full ? t('풀 콤보', 'Full combo') : t('완주', 'Clear')}${best ? ' · ' + t('최고 기록', 'New best') : ''}</p></div>
  <div class="rr"><div class="score" data-to="${r.score}">0</div><div class="nums"><div>${pct(r.acc)}<small>${t('정확도', 'Accuracy')}</small></div><div>${r.max}<small>${t('최대 콤보', 'Max combo')}</small></div><div>±${Math.round(r.sd * 1000)}<small>ms ${t('흔들림', 'spread')}</small></div>${o.mods.mines ? `<div>${r.booms}<small>${t('밟은 지뢰', 'Mines hit')}</small></div>` : best && old ? `<div>+${(r.score - old.score).toLocaleString()}<small>${t('지난 최고보다', 'over last best')}</small></div>` : `<div>${old ? old.score.toLocaleString() : '–'}<small>${t('지난 최고', 'Previous best')}</small></div>`}</div>
  <div class="nums five">${Object.keys(NAME).map(k => `<div>${r.count[k]}<small>${NAME[k]}</small></div>`).join('')}</div><canvas class="hist" aria-label="${t('타이밍 분포', 'Timing spread')}"></canvas><p class="el"><span>${t('빠름', 'Early')} [E] ${r.early}</span><span>${t('느림', 'Late')} [L] ${r.late}</span></p>
  ${Object.keys(by).length > 1 ? `<div class="secs">${Object.entries(by).map(([k, [a, b]]) => `<div><span>${sceneName(k)}</span><i><u style="width:${a / b * 100}%"></u></i><em>${pct(a / b)}</em></div>`).join('')}</div>` : ''}${tot ? `<div class="tot"><b>${o.kind === 'daily' ? t('오늘의 도전', 'Daily challenge') : esc(tn(o.course))} ${tot.grade}</b> ${tot.score.toLocaleString()}<small>${o.sum.map(x => `${esc(title(byId(x.id)))} ${x.score.toLocaleString()}`).join(' · ')}</small></div>` : ''}${gain ? `<p>${t(`경험치 +${gain.xp} · 레벨 ${levelOf(S.stat.xp)}`, `+${gain.xp} XP · level ${levelOf(S.stat.xp)}`)}</p>` : ''}${tip}
  <div class="row">${next ? `<button class="go" data-a="next">${t('다음 곡', 'Next')}: ${esc(title(next))}</button>` : o.kind === 'practice' ? `<button class="go" data-a="songs">${t('곡 고르러 가기', 'Pick a song')}</button><button data-a="re">${t('한 번 더', 'Again')}</button>` : o.kind === 'course' ? '' : `<button class="go" data-a="re">${t('다시', 'Again')}</button>`}<button data-a="out"${!next && o.kind === 'course' ? ' class="go"' : ''}>${leave()}</button></div></div>`, 'res', quit)
    .onclick = e => { const a = e.target.dataset.a; if (a === 're') { if (o.course) { quitTo(() => startCourse(o.course, o.lv)); } else again(); } else if (a === 'out') quit(); else if (a === 'songs') { o.back = 'select'; quit(); } else if (a === 'next') { const life = g.life; quitTo(() => play(next, { ...o, i: o.i + 1, level: o.course.levels?.[o.i + 1] ?? o.lv, life, chart: undefined })); } else if (a === 'fix') { S.offset += ms; save(); e.target.disabled = true; e.target.textContent = t('반영했습니다', 'Applied'); } };
  $('#modal .jx').append(jacket(g.song.id, 160, theme)); const sEl = $('.score'), t0 = performance.now(); (function up(p) { if (!sEl.isConnected) return; const q = S.calm ? 1 : Math.min(1, Math.max(0, (p - t0) / 1100)); sEl.textContent = Math.round(r.score * (1 - (1 - q) ** 3)).toLocaleString(); if (q < 1) requestAnimationFrame(up); })(t0); hist(r.deltas, WIN[o.win]);
}
function quitTo(f) { G.W.end(); player.stop(); G = null; close(); f(); }
/** 타이밍 분포: 가운데가 정확한 순간, 왼쪽이 빠름 */
function hist(D, w) { const c = $('.hist'), d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, g = c.getContext('2d'), th = THEMES[theme], N = 46, B = Array(N).fill(0); c.width = W * d; c.height = H * d; g.scale(d, d); for (const x of D) B[Math.min(N - 1, Math.max(0, Math.floor((x / w.b + 1) / 2 * N)))]++; const m = Math.max(1, ...B); B.forEach((v, i) => { const x = Math.abs((i + .5) / N * 2 - 1) * w.b; g.fillStyle = x <= w.pp ? th.fg : x <= w.p ? th.lanes[2] : x <= w.g ? th.lanes[3] : th.lanes[1]; const h = v / m * (H - 6); g.fillRect(i * W / N + 1, H - 2 - h, W / N - 2, h || 1); }); g.fillStyle = th.dim; g.fillRect(W / 2 - .5, 0, 1, H); }

function caption(el, scene) { el.querySelector('b').textContent = sceneName(scene); el.querySelector('span').textContent = t(SCENES[scene].hintKo, SCENES[scene].hintEn); }
function frame(p) {
  requestAnimationFrame(frame); pads(p); const words = [t('듣기', 'Listen'), t('따라 치기', 'Your turn')];
  if (G) {
    const dt = Math.min(.05, (p - G.last) / 1000); G.last = p; if (!G.paused) {
      const T = now(p), J = G.J;
      if (G.auto) { J.auto(T, (l, n) => { G.rel[l] = n.end || T + .08; }); player.cue('notes', J.notes); for (let l = 0; l < 4; l++) G.held[l] = T < G.rel[l]; }
      J.tick(G.auto ? T : T - S.offset / 1000 * G.rate); G.W.tick(T); if (G.chart.callSound) player.cue('calls', G.chart.calls, c => [.8, 1, 1.25, 1.5][c.lane]); if (G.life <= 0) { fail(); return; } if (T >= G.chart.dur - .3) { finish(short()); return; }
      const B = blendAt(G.chart.sections, T, G.chart.spb, true), sc = G.chart.sections[B.i], cap = $('#hud .cap'); if (B.i !== G.cap) { G.cap = B.i; if (!G.capName || G.capName !== sc.scene) { caption(cap, sc.scene); G.capName = sc.scene; G.capAt = T; } if (sc.text) $('#hud .lead').textContent = sc.text; }
      cap.classList.toggle('on', T - G.capAt < 3.5 && !sc.text); const rd = $('#hud .ready'); if (rd && T > -.75 * G.rate) { rd.querySelector('em').textContent = 'START'; rd.classList.add('off'); }
      const gm = (G.chart.gims || []).find(g => g.type !== 'text' && T >= g.t - G.chart.spb && T < g.t); if (gm && G.gm !== gm && !sc.text) { G.gm = gm; cap.querySelector('b').textContent = tn(GIMS[gm.type]) + (gm.type === 'cut' ? ` ${keyName(S.keys[gm.lane])}` : ''); cap.querySelector('span').textContent = t(GIMS[gm.type].dko, GIMS[gm.type].den); G.capAt = T; }
      $('#hud .sc').textContent = J.score.toLocaleString(); $('#hud .sm').textContent = pct(J.acc); $('#hud .bar').style.width = Math.max(0, T / G.chart.dur * 100) + '%'; const li = $('#hud .life'); if (li) { li.firstChild.style.width = G.life + '%'; li.classList.toggle('low', G.o.gauge !== 'volume' && G.life < 30); li.classList.toggle('ok', G.life >= NEED); $('#hud .lt b').textContent = Math.floor(G.life) + '%'; }
      stage.draw({ t: T, notes: J.notes, held: G.held, keys: S.labels ? S.keys.map(keyName) : null, calm: S.calm, combo: J.combo, showCalls: G.o.level < 2, words, judge: G.judge && { ...G.judge, age: (p - G.judge.at) / 1000 } }, dt);
    }
    return;
  }
  if (ed) return; if (player.loop && player.playing && now(p) > player.loop.end) { const l = player.loop; player.start(l.tr, l.from); player.volumes(S.bgm, S.hit); player.loop = l; }
  if (!$('#bg').hidden) motion.draw(beatNow(p), scr === 'title' ? 'title' : 'menu', S.calm);
  if (pre?.chart && scr === 'select') {   // 고른 곡을 미리 보여 준다. 음악이 나오면 거기에 맞춘다.
    const D = pre, from = preAt(D.song), live = player.playing && player.loop && bgmId === D.song.id, T = live ? now(p) : from + (p - D.c0) / 1000 % 20; if (!D.J || T < D.pt - .05 || Math.abs(T - D.pt) > 1) { D.J = new Judge(D.chart, { on: e => e.j !== 'm' && !e.tail && D.stage.hit(e.n.lane, e.j) }); for (const n of D.J.notes) if (n.t < T) { n.state = 2; n.j = 'pp'; D.J.i[n.lane]++; } D.pt = T; }
    D.J.auto(T); D.J.tick(T); D.stage.draw({ t: T, notes: D.J.notes, held: D.J.hold, calm: S.calm, combo: 0, showCalls: true, words }, Math.min(.05, Math.max(0, T - D.pt))); D.pt = T; const sc = D.chart.sections[blendAt(D.chart.sections, T, D.chart.spb, true).i].scene, c = $('.live .cap'); if (c && c.textContent !== sceneName(sc)) c.textContent = sceneName(sc);
  }
}
S.speed = Math.round((+S.speed || 1) * 10) / 10; player.tone = S.tone; applyTheme(); requestAnimationFrame(frame);
lib.list().then(async l => { for (const p of l) if (!p.base && !p.title.includes(' - ')) try { const a = await lib.audio(p.id); if (a && await retitle(p, a)) await lib.save(p); } catch (e) { console.warn('title', e); } imports = l.map(wrap); if (imports.length && scr === 'select' && !G && !ed && $('#modal').hidden) show('select'); }, e => console.warn('library', e)); const demoAt = host && location.hash.match(/^#demo=(\w+),(\d+)$/);   // 셸 시험용: 소리 없이 지정한 구간만 자동 연주
if (demoAt) { Object.assign(S, { song: demoAt[1], music: 0, hit: 0, ui: 0, bgm: 0, scene: 'mix', level: 1, stunts: 'all', gim: 'song', mods: {}, rate: 1, gauge: 'free' }); const s = cur(); s.sections = [s.sections[+demoAt[2]]]; play(s, { auto: true }); }
else { show('title'); player.init(); if (host) bgm(THEME, 0); else track(THEME).catch(() => { }); }
if (location.hash === '#debug') window.RN = { get ed() { return ed; }, get G() { return G; }, get pre() { return pre; }, get scr() { return scr; }, S, player, stage, motion, show, play, build, finish, startCourse, daily };
