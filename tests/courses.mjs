// 코스 만들기 · 바꾸기 · 되돌리기
import assert from 'node:assert'; import { COURSES } from '../web/js/mods.js'; import { listCourses, courseKey, save, drop, clean, blankCourse, MAXSONGS } from '../web/js/courses.js';
const base = COURSES[0], n = COURSES.length; let m = [];
assert.equal(listCourses(undefined).length, n); assert.equal(courseKey(base, 1), base.id + '/1');
m = save(m, { ...base, songs: [...base.songs, base.songs[0]], levels: [null, 3] }); let L = listCourses(m); assert.equal(L.length, n); assert.equal(L[0].songs.length, base.songs.length + 1); assert.equal(L[0].levels[1], 3); assert.ok(L[0].changed); assert.notEqual(courseKey(L[0], 1), courseKey(base, 1));
const k1 = courseKey(L[0], 1); m = save(m, { ...L[0], ko: 'x' }); assert.equal(courseKey(listCourses(m)[0], 1), k1); m = save(m, { ...L[0], gauge: 'live' }); assert.notEqual(courseKey(listCourses(m)[0], 1), k1); assert.equal(m.length, 1);
m = save(m, { ...blankCourse('first'), id: 'cmine', ko: '내 코스', en: '내 코스' }); L = listCourses(m); assert.equal(L.length, n + 1); assert.ok(L.at(-1).user); m = drop(m, base.id); assert.equal(listCourses(m)[0], base); m = drop(m, 'cmine'); assert.equal(m.length, 0);
for (const bad of [null, {}, { id: 'a', songs: [] }, { id: 1, songs: ['a'] }]) assert.equal(clean(bad), null); const c = clean({ id: 'a', songs: Array(30).fill('first'), levels: [9, 'x'], gauge: '?', rate: 7, mods: { evil: true, mines: true } }); assert.equal(c.songs.length, MAXSONGS); assert.deepEqual(c.levels[0], null); assert.equal(c.gauge, 'mixer'); assert.equal(clean({ id: 'a', songs: ['first'], gauge: 'hard' }).gauge, 'live'); assert.equal(c.rate, 1); assert.deepEqual(c.mods, { mines: true });
console.log('courses OK');
