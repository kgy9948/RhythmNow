// 누적 기록 · 레벨 · 업적. 전부 이 기기에만 저장된다.
export const blank = () => ({ plays: 0, clears: 0, notes: 0, time: 0, combo: 0, fc: 0, allp: 0, xp: 0, scenes: {}, songs: {}, courses: 0, dailies: 0, booms: 0 });
export const levelOf = xp => Math.floor(Math.sqrt(xp / 600)) + 1, levelAt = l => (l - 1) ** 2 * 600;
// 조건: s = 누적, r = 방금 끝낸 판 (없을 수도 있다)
export const ACH = [
  ['first', '첫 완주', 'First clear', '곡 하나를 끝까지 친다', 'Finish a song', s => s.clears > 0], ['fc', '풀 콤보', 'Full combo', 'B 와 M 없이 완주', 'Clear with no B or M', s => s.fc > 0], ['allp', '전부 P!', 'All P!', '모든 음을 P! 로', 'Hit every note with P!', s => s.allp > 0],
  ['combo', '이어 가기', 'Keep going', '콤보 300', 'Reach a 300 combo', s => s.combo >= 300], ['ten', '한 바퀴', 'Full tour', '기본 곡 10개를 모두 완주', 'Clear all ten songs', (s, r, n) => n.every(id => s.songs[id])], ['views', '열두 개의 시선', 'Twelve views', '열두 장면을 모두 지나간다', 'Play through all twelve scenes', s => Object.keys(s.scenes).length >= 12],
  ['hard', '어려운 길', 'The hard way', '어려움 이상에서 A', 'Get an A on Hard or above', (s, r) => r?.clear && r.level >= 2 && r.acc >= .9], ['ext', '극한', 'Extreme', '극한 난이도 완주', 'Clear a song on Extreme', (s, r) => r?.clear && r.level === 3 && r.gauge !== 'free'], ['tight', '좁은 문', 'Narrow gate', '판정 범위 어려움으로 A', 'Get an A with Hard timing', (s, r) => r?.clear && r.win === 'hard' && r.acc >= .9],
  ['blind', '보지 않고', 'By heart', '히든으로 완주', 'Clear with Hidden', (s, r) => r?.clear && r.mods.hidden && r.gauge !== 'free'], ['mines', '발밑 조심', 'Watch your step', '지뢰를 하나도 밟지 않고 완주', 'Clear with Mines, stepping on none', (s, r) => r?.clear && r.mods.mines && !r.booms], ['fast', '한 배 반', 'One and a half', '1.5배속 완주', 'Clear at 1.5× rate', (s, r) => r?.clear && r.rate >= 1.5 && r.gauge !== 'free'],
  ['one', '라이브 무대', 'On stage', '라이브 모드로 완주', 'Clear in Live mode', (s, r) => r?.clear && r.gauge === 'live'], ['course', '완행', 'All stops', '코스 완주', 'Clear a course', s => s.courses > 0], ['daily', '오늘도', 'Today too', '오늘의 도전 3번 완주', 'Clear three daily challenges', s => s.dailies >= 3], ['long', '백 판', 'One hundred', '100번 플레이', 'Play 100 times', s => s.plays >= 100],
];
/** 한 판을 더하고, 새로 딴 업적 id 를 돌려준다. */
export function add(st, got, r, all) {
  st.plays++; st.notes += r.hits; st.time += r.time; st.combo = Math.max(st.combo, r.max); st.booms += r.booms || 0; for (const k of r.scenes) st.scenes[k] = 1;
  if (r.clear) { st.clears++; st.songs[r.song] = 1; if (r.full) st.fc++; if (r.grade === 'P!') st.allp++; } if (r.courseDone) st.courses++; if (r.dailyDone) st.dailies++;
  const xp = Math.round(r.score / 1000 * (1 + r.level * .35) * (r.clear ? 1 : .4)); st.xp += xp; const fresh = ACH.filter(a => !got[a[0]] && a[5](st, r, all)).map(a => a[0]); for (const k of fresh) got[k] = Date.now(); return { xp, fresh };
}
