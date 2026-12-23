// 누적 기록 · 레벨 · 도전과제. 전부 이 기기에만 저장된다.
export const blank = () => ({ plays: 0, clears: 0, notes: 0, time: 0, combo: 0, fc: 0, allp: 0, xp: 0, scenes: {}, songs: {}, courses: 0, dailies: 0, booms: 0, s: 0, a: 0, lv: {}, modes: {}, mods: {}, fast: 0, tight: 0, days: {}, buys: 0, edits: 0, adds: 0, pix: {}, score: 0 });
export const levelOf = xp => Math.floor(Math.sqrt(xp / 600)) + 1, levelAt = l => (l - 1) ** 2 * 600;
export const RANKS = [[1, '첫 박', 'First beat'], [3, '발장단', 'Foot tapper'], [5, '거리의 박자', 'Street beat'], [8, '연습실 단골', 'Studio regular'], [12, '무대 뒤', 'Backstage'], [16, '오프닝', 'Opening act'], [20, '메인 스테이지', 'Main stage'], [25, '앙코르', 'Encore'], [30, '투어', 'On tour'], [40, '헤드라이너', 'Headliner'], [50, '전설의 박자', 'Legendary beat'], [70, '박자 그 자체', 'The beat itself']];
export const rankOf = l => RANKS.filter(r => r[0] <= l).at(-1);
/** 레벨이 오를 때 받는 것. 다섯 레벨마다 팩을 하나 준다 */
export const GIFTS = { 5: 'note:arrow', 10: 'theme:ocean', 15: 'note:star', 20: 'theme:sakura', 25: 'note:card', 30: 'theme:arcade', 40: 'note:weather', 50: 'theme:aurora' }, levelPts = l => 100 + l * 20;
// [id, 이름, name, 설명, desc, 조건, 진행 s → [지금, 목표], 포인트, 묶음]. 조건: s = 누적, r = 방금 끝낸 판 (없을 수도 있다)
const cl = r => r?.clear && r.gauge !== 'free', A = [], add1 = (cat, pts, id, ko, en, dko, den, cond, prog) => A.push([id, ko, en, dko, den, cond, prog, pts, cat]);
/** 목표가 여러 단계인 것 */
const tier = (cat, id, get, ko, en, dko, den, L) => L.forEach(([n, pts, kid]) => add1(cat, pts, kid || id + n, `${ko} ${n.toLocaleString()}`, `${en} ${n.toLocaleString()}`, dko.replace('#', n.toLocaleString()), den.replace('#', n.toLocaleString()), s => get(s) >= n, s => [Math.min(n, Math.floor(get(s))), n]));
const size = o => Object.keys(o || {}).length;
export const CATS = { play: ['플레이', 'Playing'], skill: ['실력', 'Skill'], mode: ['모드와 변형', 'Modes and modifiers'], song: ['곡과 장면', 'Songs and views'], make: ['만들기와 모으기', 'Making and collecting'] };
add1('play', 100, 'first', '첫 완주', 'First clear', '곡 하나를 끝까지 친다', 'Finish a song', s => s.clears > 0);
tier('play', 'plays', s => s.plays, '무대', 'Stages', '#번 플레이', 'Play # times', [[10, 100], [50, 300], [100, 500, 'long'], [300, 1000], [1000, 3000]]);
tier('play', 'notes', s => s.notes, '친 음', 'Notes', '음 #개를 친다', 'Hit # notes', [[1000, 100], [10000, 400], [50000, 1000], [200000, 3000]]);
tier('play', 'hours', s => s.time / 3600, '시간', 'Hours', '#시간 플레이', 'Play for # hours', [[1, 150], [5, 500], [20, 1500]]);
tier('play', 'days', s => size(s.days), '출석', 'Days', '서로 다른 #일에 플레이', 'Play on # different days', [[3, 150], [7, 400], [30, 1500], [100, 4000]]);
tier('play', 'level', s => levelOf(s.xp), '레벨', 'Level', '레벨 # 달성', 'Reach level #', [[5, 200], [10, 400], [20, 1000], [30, 2000], [50, 5000]]);
tier('skill', 'cmb', s => s.combo, '콤보', 'Combo', '콤보 #', 'Reach a # combo', [[100, 100], [300, 300, 'combo'], [500, 600], [800, 1500]]);
add1('skill', 200, 'fc', '풀 콤보', 'Full combo', 'B 와 M 없이 완주', 'Clear with no B or M', s => s.fc > 0); tier('skill', 'fcs', s => s.fc, '풀 콤보', 'Full combos', '풀 콤보 #번', '# full combos', [[10, 500], [50, 2000]]);
add1('skill', 500, 'allp', '전부 P!', 'All P!', '모든 음을 P! 로', 'Hit every note with P!', s => s.allp > 0); tier('skill', 'allps', s => s.allp, '전부 P!', 'All P!', '전부 P! #번', 'All P! # times', [[5, 1500], [20, 4000]]);
tier('skill', 'ss', s => s.s, 'S 등급', 'S grades', 'S 이상 #번', 'Get S or better # times', [[1, 150], [10, 500], [50, 2000]]);
add1('skill', 300, 'hard', '어려운 길', 'The hard way', '어려움 이상에서 A', 'Get an A on Hard or above', (s, r) => cl(r) && r.level >= 2 && r.acc >= .9); add1('skill', 400, 'ext', '극한', 'Extreme', '극한 난이도 완주', 'Clear a song on Extreme', (s, r) => cl(r) && r.level === 3);
tier('skill', 'ext', s => s.lv[3] || 0, '극한 완주', 'Extreme clears', '극한 #번 완주', 'Clear Extreme # times', [[10, 1000], [50, 3000]]);
add1('skill', 400, 'tight', '좁은 문', 'Narrow gate', '판정 범위 어려움으로 A', 'Get an A with Hard timing', (s, r) => cl(r) && r.win === 'hard' && r.acc >= .9); add1('skill', 1000, 'tightS', '바늘구멍', 'Eye of a needle', '판정 범위 어려움으로 S', 'Get an S with Hard timing', (s, r) => cl(r) && r.win === 'hard' && r.acc >= .97);
add1('skill', 300, 'steady', '흔들림 없이', 'Rock steady', '흔들림 12 ms 이하로 완주', 'Clear with a spread of 12 ms or less', (s, r) => cl(r) && r.sd <= .012 && r.deltas?.length > 80); add1('skill', 200, 'near', '아슬아슬', 'By a hair', '볼륨업에서 70~73% 로 성공', 'Clear Volume up with 70–73%', (s, r) => cl(r) && r.gauge === 'volume' && r.life < 74);
add1('mode', 150, 'volume', '볼륨을 높여', 'Turn it up', '볼륨업 모드로 완주', 'Clear in Volume up', (s, r) => cl(r) && r.gauge === 'volume'); add1('mode', 100, 'mixer', '믹싱 완료', 'Mixed down', '믹서 모드로 완주', 'Clear in Mixer', (s, r) => cl(r) && r.gauge === 'mixer'); add1('mode', 300, 'one', '라이브 무대', 'On stage', '라이브 모드로 완주', 'Clear in Live mode', (s, r) => cl(r) && r.gauge === 'live');
tier('mode', 'live', s => s.modes.live || 0, '라이브', 'Live', '라이브 모드 #번 완주', 'Clear Live mode # times', [[10, 700], [30, 2000]]);
add1('mode', 200, 'blind', '보지 않고', 'By heart', '히든으로 완주', 'Clear with Hidden', (s, r) => cl(r) && r.mods.hidden); add1('mode', 200, 'late', '늦게 나타나도', 'Late arrivals', '서든으로 완주', 'Clear with Sudden', (s, r) => cl(r) && r.mods.sudden); add1('mode', 150, 'mirror', '거울 속', 'Through the mirror', '거울로 완주', 'Clear with Mirror', (s, r) => cl(r) && r.mods.mirror); add1('mode', 150, 'shuffle', '섞어도 그대로', 'Shuffled', '무작위로 완주', 'Clear with Random', (s, r) => cl(r) && r.mods.random);
add1('mode', 300, 'mines', '발밑 조심', 'Watch your step', '지뢰를 하나도 밟지 않고 완주', 'Clear with Mines, stepping on none', (s, r) => cl(r) && r.mods.mines && !r.booms); add1('mode', 100, 'boom', '앗', 'Oops', '지뢰를 한 판에 10개 밟는다', 'Step on ten mines in one song', (s, r) => r?.booms >= 10); add1('mode', 1000, 'stack', '전부 켜기', 'Everything on', '변형 세 개 이상으로 완주', 'Clear with three or more modifiers', (s, r) => cl(r) && Object.values(r.mods).filter(Boolean).length > 2);
add1('mode', 300, 'fast', '한 배 반', 'One and a half', '1.5배속 완주', 'Clear at 1.5× rate', (s, r) => cl(r) && r.rate >= 1.5); add1('mode', 800, 'fastA', '빨라도 정확하게', 'Fast and exact', '1.5배속에서 A', 'Get an A at 1.5× rate', (s, r) => cl(r) && r.rate >= 1.5 && r.acc >= .9);
add1('mode', 200, 'course', '완행', 'All stops', '코스 완주', 'Clear a course', s => s.courses > 0); tier('mode', 'courses', s => s.courses, '코스', 'Courses', '코스 #번 완주', 'Clear # courses', [[5, 600], [20, 2000]]);
add1('mode', 300, 'daily', '오늘도', 'Today too', '오늘의 도전 3번 완주', 'Clear three daily challenges', s => s.dailies >= 3, s => [Math.min(3, s.dailies), 3]); tier('mode', 'dailies', s => s.dailies, '오늘의 도전', 'Daily', '오늘의 도전 #번 완주', 'Clear # daily challenges', [[10, 800], [30, 2500], [100, 6000]]);
add1('song', 500, 'ten', '한 바퀴', 'Full tour', '기본 곡을 모두 완주', 'Clear every built-in song', (s, r, n) => n.every(id => s.songs[id])); tier('song', 'songs', s => size(s.songs), '레퍼토리', 'Repertoire', '서로 다른 #곡 완주', 'Clear # different songs', [[5, 200], [20, 800], [50, 2500]]);
add1('song', 300, 'views', '열두 개의 시선', 'Twelve views', '열두 장면을 모두 지나간다', 'Play through all twelve views', s => size(s.scenes) >= 12, s => [size(s.scenes), 12]); [['쉬움', 'Easy', 100], ['보통', 'Normal', 200], ['어려움', 'Hard', 500]].forEach(([k, e, p], l) => add1('song', p, 'lvl' + l, `${k} 10번`, `${e} ×10`, `${k} 난이도 10번 완주`, `Clear ${e} ten times`, s => (s.lv[l] || 0) >= 10, s => [Math.min(10, s.lv[l] || 0), 10]));
tier('song', 'pix', s => size(s.pix), 'Pixabay 탐험', 'Pixabay explorer', 'Pixabay 곡 #개를 완주', 'Clear # Pixabay songs', [[1, 150], [10, 600], [30, 2000], [50, 4000]]);
add1('make', 200, 'adds', '내 음악', 'My music', '음악을 하나 넣는다', 'Add a song of your own', s => s.adds > 0); tier('make', 'adds', s => s.adds, '음반 수집', 'Record collector', '음악 #개를 넣는다', 'Add # songs', [[10, 500], [50, 2000]]); add1('make', 300, 'edit', '작곡가의 책상', "Composer's desk", '에디터에서 악보를 고친다', 'Edit a chart', s => s.edits > 0);
add1('make', 100, 'buy', '첫 쇼핑', 'First purchase', '상점에서 하나를 산다', 'Buy something in the shop', s => s.buys > 0); tier('make', 'buys', s => s.buys, '수집가', 'Collector', '상점에서 #개를 산다', 'Buy # items', [[5, 300], [12, 1000]]);
tier('make', 'score', s => s.score, '누적 점수', 'Total score', '누적 점수 #점', 'Score # points in total', [[1000000, 200], [10000000, 800], [100000000, 4000]]);
export const ACH = A;
/** 새로 이룬 것을 적고 id 를 돌려준다. 판이 끝날 때 말고도 (사기 · 넣기 · 고치기) 부른다 */
export function check(st, got, r, all) { const f = ACH.filter(a => !got[a[0]] && a[5](st, r, all)).map(a => a[0]); for (const k of f) got[k] = Date.now(); return f; }
/** 한 판을 더하고, 경험치와 새로 이룬 도전과제를 돌려준다. */
export function add(st, got, r, all) {
  const inc = (o, k) => { o[k] = (o[k] || 0) + 1; }; st.plays++; st.notes += r.hits; st.time += r.time; st.combo = Math.max(st.combo, r.max); st.booms += r.booms || 0; st.score += r.score; for (const k of r.scenes) st.scenes[k] = 1; if (r.day) st.days[r.day] = 1;
  if (r.clear) { st.clears++; st.songs[r.song] = 1; if (r.pix) st.pix[r.pix] = 1; inc(st.lv, r.level); inc(st.modes, r.gauge); for (const k in r.mods) if (r.mods[k]) inc(st.mods, k); if (r.full) st.fc++; if (r.grade === 'P!') st.allp++; if (r.grade === 'P!' || r.grade === 'S') st.s++; if (r.grade === 'A') st.a++; } if (r.courseDone) st.courses++; if (r.dailyDone) st.dailies++;
  const xp = Math.round(r.score / 1000 * (1 + r.level * .35) * (r.clear ? 1 : .4)); st.xp += xp; return { xp, fresh: check(st, got, r, all) };
}
