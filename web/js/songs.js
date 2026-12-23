// 곡 데이터. 한 마디 = 16글자. 1-7 = 음계음, a-g = 한 옥타브 위, x y z = 아래 5 6 7, '-' = 이어짐, '.' = 쉼
// hits (북 구간): k = 안쪽, s = 바깥쪽, K / S = 양손
import { MORE } from './songs2.js';
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];

export const DRUMS = {
  none: {},
  count: { h: 'x...x...x...x...' },
  soft: { k: 'x.......x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  four: { k: 'x...x...x...x...', c: '....x.......x...', h: '..x...x...x...x.' },
  drive: { k: 'x...x...x...x...', c: '....x.......x...', h: 'x.xxx.xxx.xxx.xx' },
  half: { k: 'x.....x...x.....', s: '........x.......', h: 'x.x.x.x.x.x.x.x.' },
  lofi: { k: 'x......x..x.....', s: '....x.......x...', h: 'x.x.x.x.x.xxx.x.' },
  dnb: { k: 'x.........x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  amen: { k: 'x.x.......xx....', s: '....x..x.x..x..x', h: 'x.x.x.x.x.x.x.x.' },
  trap: { k: 'x.....x...x.....', s: '........x.......', h: 'x.x.x.xxx.x.xxxx' },
  disco: { k: 'x...x...x...x...', c: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  breaks: { k: 'x..x......x..x..', s: '....x..x....x...', h: 'x.x.x.x.x.x.x.xx' },
  jungle: { k: 'x.x.......x..x..', s: '....x..x.x..x.x.', h: 'xxx.xxx.xxx.xxx.' },
  gallop: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x..xx..xx..xx..x' },
  build: { k: 'x...x...x...x...', s: 'x...x...x.x.xxxx' },
};

export const SONGS = [
  {
    id: 'first', title: 'Here and Now', en: 'Here and Now', genre: '팝 하우스', genreEn: 'Pop house', stars: [1, 3, 5, 7],
    bpm: 110, root: 60, scale: MAJ, lead: 'pluck', bass: 'round', swing: 0,
    sections: [
      { scene: 'fall', bars: 2, drums: 'count', chords: [1, 5], pad: .7, bassp: '................' },
      { scene: 'fall', bars: 8, drums: 'soft', chords: [1, 5, 6, 4], bassp: 'x.......x...x...', lead: [
        '5---3---5---a---', '7---5---2---5---', '6---a---6---3---', '4---6---5-------',
        '5---3-5-a---b---', 'b---7---5---7---', 'a---6-a-c---a---', 'b---a-----------'] },
      { scene: 'highway', bars: 8, drums: 'four', chords: [1, 5, 6, 4], bassp: 'x..x..x.x..x..x.', lead: [
        'c-c-b-a-----5---', '7-7-a-b-----5---', 'c-b-a-6-----a---', '6-6-5-4-----5---',
        'c-c-b-a---a-b-c-', 'd-c-b-7-----b---', 'c-b-a-6---6-a-b-', 'a---6---a-------'] },
      { scene: 'echo', bars: 8, drums: 'soft', chords: [1, 1, 6, 6, 4, 4, 5, 5], bassp: 'x.......x.......', lead: [
        '1---3---5-------', '1---3---5-------', '6---a---6-6-3---', '6---a---6-6-3---',
        '4-4-6---a-------', '4-4-6---a-------', '5---7-7-b---7---', '5---7-7-b---7---'] },
      { scene: 'ring', bars: 8, drums: 'four', chords: [4, 5, 3, 6], bassp: 'x.x.x.x.x.x.x.x.', lead: [
        'a---6-a-c---a---', 'b---7-b-d---b---', 'c-b-7-5---7---b-', 'c-------a-------',
        'a-a-6-a-c-c-a---', 'b-b-7-b-d-d-b---', 'e-d-c-b-7---b---', 'c---b---a-------'] },
      { scene: 'fall', bars: 2, drums: 'count', chords: [4, 1], pad: 1, bassp: 'x...............', lead: ['6---5---3-------', 'a---------------'] },
    ],
  },
  {
    id: 'windows', title: 'Eight Windows', en: 'Eight Windows', genre: '트랜스', genreEn: 'Trance', stars: [3, 5, 8, 11],
    bpm: 128, root: 57, scale: MIN, lead: 'saw', bass: 'pulse', swing: 0,
    sections: [
      { scene: 'fall', bars: 2, drums: 'count', chords: [1, 6], pad: 1, bassp: '................' },
      { scene: 'fall', bars: 8, drums: 'four', chords: [1, 6, 3, 7], bassp: '..x...x...x...x.', lead: [
        '1-3-5---5-4-3---', 'a---6---5---3---', '3-5-7---7-5-3---', '4---5---2---4---',
        '1-3-5-5-5-4-3-1-', 'a---6-a-c---a---', 'b-a-7-5---3-5-7-', 'b---7-------b---'] },
      { scene: 'drum', bars: 8, drums: 'soft', chords: [1, 1, 6, 7], bassp: 'x.......x.......', hits: [
        'k...k...s...k...', 'k...k.k.s...s...', 'k.k.s...k.k.s...', 'k...s...k.s.K...',
        'k.k.s.k.k...s...', 'k.kks...k.kks...', 'k.s.k.s.k.k.s.s.', 'k.k.s.s.kkkkS...'] },
      { scene: 'ring', bars: 8, drums: 'four', chords: [6, 7, 1, 1], bassp: '..x...x...x...x.', lead: [
        'a---c---a---6---', 'b---d---b---7---', 'c---b-a-5-------', 'a-b-c---e-------',
        'a-6-a-c-a-6-a---', 'b-7-b-d-b-7-b---', 'c-e-c-b-a-5-a---', 'e---c---a-------'] },
      { scene: 'echo', bars: 8, drums: 'half', chords: [1, 1, 6, 6, 3, 3, 7, 7], bassp: 'x.........x.....', lead: [
        '1---1-3-5-------', '1---1-3-5-------', '6-6---a-6---3---', '6-6---a-6---3---',
        '7---5-7---5-3---', '7---5-7---5-3---', '4-5-7---b---7---', '4-5-7---b---7---'] },
      { scene: 'scan', bars: 8, drums: 'four', chords: [1, 3, 7, 4], bassp: '..x...x...x...x.', lead: [
        '1-3-5-a-5-3-----', '3-5-7-b-7-5-----', '2-4-7-b-7-4-----', '4-6-a-b-a-6-----',
        '1-3-5-a-c-a-5-3-', '3-5-7-b-d-b-7-5-', '2-4-7-b-b-7-4-2-', '4-6-a---d-------'] },
      { scene: 'target', bars: 8, drums: 'soft', chords: [6, 3, 4, 5], bassp: 'x...x...x...x...', lead: [
        'a-------c---b---', 'b-------7---5---', 'a---6---4---6---', '5-----------7---',
        'a---c---e---c---', 'd-------b---7---', 'a-b-a-6-4---6---', '7-------b-------'] },
      { scene: 'path', bars: 8, drums: 'drive', chords: [1, 6, 3, 7], bassp: 'x.x.x.x.x.x.x.x.', lead: [
        'a-a-5-5-3-3-5---', 'a-a-6-6-3-3-6---', 'b-b-7-7-5-5-7---', 'b-b-7-7-4-4-7---',
        'c-c-a-a-5-5-a---', 'c-c-a-a-6-6-a---', 'd-d-b-b-7-7-b---', 'd---b---7-7-b-b-'] },
      { scene: 'highway', bars: 8, drums: 'drive', chords: [6, 7, 1, 3], bassp: 'x.xxx.xxx.xxx.xx', lead: [
        'c-----b-a---6---', 'd-----c-b---7---', 'e---c---a-c-e---', 'g---e---d---b---',
        'c-cbc-b-a-a-6-a-', 'd-dcd-c-b-b-7-b-', 'e-c-a-c-e-c-a-c-', 'e-------a-------'] },
      { scene: 'fall', bars: 2, drums: 'count', chords: [6, 1], pad: 1, bassp: 'x...............', lead: ['c---b---a---6---', 'a---------------'] },
    ],
  },
  {
    id: 'lasttrain', title: 'Last Train', en: 'Last Train', genre: '로파이', genreEn: 'Lo-fi', stars: [2, 4, 6, 8],
    bpm: 88, root: 58, scale: MAJ, lead: 'ep', bass: 'round', swing: .22, seventh: true,
    sections: [
      { scene: 'path', bars: 2, drums: 'count', chords: [2, 5], pad: 1, bassp: 'x...............' },
      { scene: 'path', bars: 8, drums: 'lofi', chords: [2, 5, 1, 6], bassp: 'x......x..x.....', lead: [
        '4---6-a---6-4---', '7---5-------2---', '3-5-7---5-3-----', '3---1---6-------',
        '4-6-a-c---a-6---', 'b---7-5---7-----', '5-7-b-a-7---5---', '6-------3-------'] },
      { scene: 'echo', bars: 8, drums: 'soft', chords: [4, 4, 3, 3, 2, 2, 5, 5], bassp: 'x......x........', lead: [
        '4-6-a-----6-----', '4-6-a-----6-----', '3---5-7---5-3---', '3---5-7---5-3---',
        '2-2-4---6---4---', '2-2-4---6---4---', '5---7-b-a-7-5---', '5---7-b-a-7-5---'] },
      { scene: 'target', bars: 8, drums: 'lofi', chords: [4, 5, 3, 6], bassp: 'x......x..x...x.', lead: [
        'a-----6-a---c---', 'b-----7-5-------', '7---5-7---b-7---', 'a-------6-------',
        'a-c-e---d-c-----', 'd-b-7---5-7-b---', 'c---b-7---5-7---', '6-----------a---'] },
      { scene: 'scan', bars: 8, drums: 'lofi', chords: [2, 5, 1, 1], bassp: 'x......x..x.....', lead: [
        '6-a-c---a-6-4-6-', '7-b-d---b-7-5---', 'c-b-7-5---3-5---', '7-------5-------',
        '4-6-a-c-e---c---', 'd---b-7---b-d---', 'c---b---7---5---', 'a---------------'] },
      { scene: 'path', bars: 2, drums: 'count', chords: [4, 1], pad: 1, bassp: 'x...............', lead: ['6---5---3---2---', '1---------------'] },
    ],
  },
  {
    id: 'overheat', title: 'Overheat', en: 'Overheat', genre: '드럼 앤 베이스', genreEn: 'Drum & bass', stars: [5, 7, 10, 13],
    bpm: 172, root: 52, scale: MIN, lead: 'square', bass: 'growl', swing: 0,
    sections: [
      { scene: 'highway', bars: 4, drums: 'count', chords: [1, 1, 6, 7], pad: 1, bassp: '................' },
      { scene: 'highway', bars: 8, drums: 'dnb', chords: [1, 1, 6, 7], bassp: 'x.....x...x.....', lead: [
        'a---5---7---5---', 'a---5-7-a-b-c---', 'a---6---3---6---', 'b---7---4---7---',
        'a-a-5---7-7-5---', 'a-5-7-a-c---b---', 'a-c-a-6-3---6---', 'b-d-b-7-4---b---'] },
      { scene: 'drum', bars: 8, drums: 'none', chords: [1, 1, 1, 7], bassp: 'x...............', hits: [
        'k...s...k.k.s...', 'k.k.s...k.k.s.s.', 'k...s.k.k...s.k.', 'k.s.k.s.K...S...',
        'k.k.s.k.k.k.s.k.', 'k.s.k.k.s.s.k...', 'kkk.s.k.kkk.s.k.', 'k.s.k.s.kkkkssss'] },
      { scene: 'fall', bars: 8, drums: 'amen', chords: [6, 7, 1, 1], bassp: 'x..x..x.x..x..x.', lead: [
        'c---a-c-e---c---', 'd---b-d-f---d---', 'e-c-a-5-a-c-e-c-', 'a---c---e-------',
        'c-a-c-e-c-a-6-a-', 'd-b-d-f-d-b-7-b-', 'e-e-c-c-a-a-5-5-', 'a-5-a-c-e-------'] },
      { scene: 'target', bars: 8, drums: 'half', chords: [4, 6, 1, 7], bassp: 'x...............', pad: 1.1, lead: [
        '4-------6-------', 'a-------6---a---', 'c-------b---a---', 'b-------7-------',
        '6---4---6---a---', 'c---a---6---a---', 'e-------c---a---', 'b---------------'] },
      { scene: 'path', bars: 8, drums: 'dnb', chords: [1, 3, 6, 7], bassp: 'x.x...x...x.x...', lead: [
        'a-a-c-a-5---5-7-', 'b-b-d-b-7---7-5-', 'a-a-c-a-6---6-7-', 'b-b-d-b-7---4-7-',
        'a-c-e-c-a-c-e-c-', 'b-d-f-d-b-d-f-d-', 'c-a-6-a-c-a-6-a-', 'd---b---7-------'] },
      { scene: 'ring', bars: 8, drums: 'amen', chords: [6, 7, 1, 3], bassp: 'x..x..x.x..x..x.', lead: [
        'c-c-e---c-c-a---', 'd-d-f---d-d-b---', 'e---g---e---c-e-', 'd---b---7---b---',
        'c-e-c-a-c-e-c-a-', 'd-f-d-b-d-f-d-b-', 'e-c-a-c-e-g-e-c-', 'd-b-7-b-d-------'] },
      { scene: 'highway', bars: 2, drums: 'none', chords: [1, 1], pad: 1.2, bassp: 'x...............', lead: ['a---------------', '................'] },
    ],
  },
  {
    id: 'outside', title: 'Outside the Frame', en: 'Outside the Frame', genre: '창 기믹 · 일렉트로', genreEn: 'Window stunts, electro', stars: [2, 5, 8, 11],
    bpm: 124, root: 53, scale: MIN, lead: 'square', bass: 'pulse', swing: 0, stunt: true,
    sections: [
      { scene: 'fall', bars: 2, drums: 'count', chords: [1, 7], pad: 1, bassp: '................' },
      { scene: 'fall', bars: 8, stunt: ['sway'], drums: 'four', chords: [1, 7, 6, 7], bassp: '..x...x...x...x.', lead: [
        'a---5---7---a---', 'b---7---5---7---', 'c---a---6---a---', 'b-----a-7-------',
        'a-a-5---7-7-a---', 'b-b-7---5-5-7---', 'c-b-a---6---a---', 'b---d---b-------'] },
      { scene: 'fall', bars: 8, stunt: ['swap'], drums: 'half', chords: [6, 7, 1, 1], bassp: 'x.....x...x.....', lead: [
        'a---c---a---6---', 'b---d---b---7---', 'c---a---5---a---', 'c---b---a-------',
        'a-c-a-6-a---c---', 'b-d-b-7-b---d---', 'e---c---a---c---', 'e-d-c-b-a-------'] },
      { scene: 'drum', bars: 8, stunt: ['icons'], drums: 'none', chords: [1, 1, 1, 7], bassp: 'x.......x.......', hits: [
        'k...k...s...k...', 'k...k...s.s.k...', 'k.k.s...k.k.s...', 'k...s...K...S...',
        'k.k.k.k.s...s...', 'k.s.k.s.k.k.s...', 'k.k.s.s.k.k.s.s.', 'k.k.k.k.K...S...'] },
      { scene: 'echo', bars: 8, stunt: ['toast'], drums: 'soft', chords: [1, 1, 6, 6, 3, 3, 7, 7], bassp: 'x.........x.....', lead: [
        '1---3---5---3---', '1---3---5---3---', '6---a---6-6-a---', '6---a---6-6-a---',
        '7-7-5---7---b---', '7-7-5---7---b---', '4---7---b-b-7---', '4---7---b-b-7---'] },
      { scene: 'path', bars: 8, stunt: ['memo'], drums: 'lofi', chords: [6, 3, 7, 1], bassp: 'x......x..x.....', lead: [
        'a-6-a---c---b---', 'b-7-5---7---b---', 'd-b-7---b---d---', 'c---b---a-------',
        'a-6-a-c-e---c---', 'd-b-7-b-d---b---', 'd-d-c-b-7---b---', 'a---5---a-------'] },
      { scene: 'ring', bars: 8, stunt: ['wall'], drums: 'four', chords: [1, 3, 6, 7], bassp: '..x...x...x...x.', lead: [
        'a---c---e---c---', 'b---d---b---7---', 'c-c-a---6---a---', 'b---7---b---d---',
        'a-c-e-c-a---c---', 'b-d-b-7-5---7---', 'c-a-c-e-c-a-6---', 'd---b---d-------'] },
      { scene: 'fall', bars: 8, stunt: ['flip'], drums: 'drive', chords: [6, 7, 1, 3], bassp: 'x.x.x.x.x.x.x.x.', lead: [
        'a---6---a---c---', 'b---7---b---d---', 'e---c---a---c---', 'd---b---7-------',
        'a-6-a---c-a-c---', 'b-7-b---d-b-d---', 'e-c-a---c-a-5---', 'b---d---b-------'] },
      { scene: 'highway', bars: 8, stunt: ['sway', 'icons', 'wall'], drums: 'drive', chords: [1, 7, 6, 7], bassp: 'x.xxx.xxx.xxx.xx', lead: [
        'a-a-c---e---c---', 'd-d-b---7---b---', 'c-c-a---6---a---', 'b---d---b---7---',
        'a-c-e-c-a-c-e-c-', 'd-b-7-b-d-b-7-b-', 'c-a-6-a-c-a-e-c-', 'd---e---a-------'] },
      { scene: 'fall', bars: 2, drums: 'count', chords: [6, 1], pad: 1, bassp: 'x...............', lead: ['c---b---a---7---', 'a---------------'] },
    ],
  },
  {
    id: 'neon', title: 'Neon Rain', en: 'Neon Rain', genre: '신스웨이브', genreEn: 'Synthwave', stars: [2, 4, 6, 9],
    bpm: 100, root: 52, scale: MIN, lead: 'saw', bass: 'pulse', swing: 0,
    sections: [
      { scene: 'highway', bars: 2, drums: 'count', chords: [1, 6], pad: 1, bassp: 'x.x.x.x.x.x.x.x.' },
      { scene: 'highway', bars: 8, drums: 'soft', chords: [1, 6, 3, 7], bassp: 'x.x.x.x.x.x.x.x.', lead: [
        '5-------a---7-5-', '6---5---3-------', '7-------b---a-7-', '7---5---4-------',
        '5---a---c---b-a-', 'a---6---3---5---', '7---b---d---c-b-', 'b-------7-------'] },
      { scene: 'path', bars: 8, drums: 'four', chords: [6, 7, 1, 1], bassp: 'x.xxx.xxx.xxx.xx', lead: [
        'a-6-a-c-a---6---', 'b-7-b-d-b---7---', 'c---b-a-5---a---', 'a---5---3---5---',
        'c-a-c-e-c---a---', 'd-b-d-f-d---b---', 'e---d-c-a---c---', 'e-------c-------'] },
      { scene: 'scan', bars: 8, drums: 'half', chords: [4, 1, 7, 3], bassp: 'x.....x...x.....', lead: [
        '4-6-a---6-4-----', '3-5-a---5-3-----', '4-7-b---7-4-----', '5-7-b---7-5-----',
        '6-a-d---c-a-6---', '5-a-c---a-5-3---', '7-b-d---b-7-4---', 'b---7---5-------'] },
      { scene: 'ring', bars: 8, drums: 'drive', chords: [1, 6, 3, 7], bassp: 'x.xxx.xxx.xxx.xx', lead: [
        'c---c-b-a---5---', 'c---c-b-a---6---', 'd---d-c-b---7---', 'd---c---b---7---',
        'e---e-d-c-a-c---', 'e---e-d-c-a-6---', 'f---e-d-b---d---', 'd-c-b---7-------'] },
      { scene: 'highway', bars: 2, drums: 'count', chords: [6, 1], pad: 1.1, bassp: 'x...............', lead: ['a---6---5---3---', '1---------------'] },
    ],
  },
  {
    id: 'plane', title: 'Paper Plane', en: 'Paper Plane', genre: '칩튠', genreEn: 'Chiptune', stars: [2, 5, 7, 10],
    bpm: 136, root: 55, scale: MAJ, lead: 'square', bass: 'growl', swing: 0,
    sections: [
      { scene: 'path', bars: 2, drums: 'count', chords: [1, 5], pad: .5, bassp: 'x...x...x...x...' },
      { scene: 'path', bars: 8, drums: 'soft', chords: [1, 4, 5, 1], bassp: 'x...x...x...x...', lead: [
        '1-3-5---3-5-a---', '6-a-c---a---6---', '7-b-d---b-7-5---', 'a---5---3-------',
        'a-b-c---5-a-c---', 'c-a-6---4-6-a---', 'b-7-5---7-b-d---', 'c---b---a-------'] },
      { scene: 'fall', bars: 8, drums: 'four', chords: [6, 4, 1, 5], bassp: 'x..x..x.x..x..x.', lead: [
        'c-c-a---c-c-a---', 'a-a-6---a-a-6---', 'c-c-5---a---c---', 'b---d---b-------',
        'e-c-a-c-e---c---', 'c-a-6-a-c---a---', 'c-5-a-c-e---g---', 'f---d---b---7---'] },
      { scene: 'drum', bars: 8, drums: 'none', chords: [1, 1, 4, 5], bassp: 'x...x...x...x...', hits: [
        'k.k.s...k.k.s...', 'k.s.k.s.k...s...', 'k.k.s.s.k.k.s...', 'k...K...k.k.S...',
        'k.kks...k.kks...', 'k.s.kks.k.s.k...', 'k.k.k.k.s.s.s.s.', 'kkk.sss.K...S...'] },
      { scene: 'target', bars: 8, drums: 'half', chords: [4, 5, 3, 6], bassp: 'x.......x.......', lead: [
        'a---c---6---a---', 'b---d---7---b---', 'b---7---5---7---', 'c-------a-------',
        'c---a---6---c---', 'd---b---7---d---', 'e---d---b---7---', 'c---b---a-------'] },
      { scene: 'path', bars: 8, drums: 'drive', chords: [1, 4, 5, 1], bassp: 'x.x.x.x.x.x.x.x.', lead: [
        'a-c-e-c-a-c-e-c-', 'a-c-f-c-a-c-f-c-', 'b-d-g-d-b-d-g-d-', 'e---c---a---5---',
        'e-g-e-c-a---c---', 'f-e-d-c-a---c---', 'g-f-e-d-b---d---', 'c-------a-------'] },
      { scene: 'fall', bars: 2, drums: 'count', chords: [4, 1], pad: .8, bassp: 'x...............', lead: ['a-6-4-6-a---b---', 'a---------------'] },
    ],
  },
  {
    id: 'dawn', title: 'Before Dawn', en: 'Before Dawn', genre: '발라드', genreEn: 'Ballad', stars: [1, 3, 5, 7],
    bpm: 76, root: 57, scale: MAJ, lead: 'bell', bass: 'round', swing: 0, seventh: true,
    sections: [
      { scene: 'target', bars: 2, drums: 'none', chords: [1, 4], pad: 1.2, bassp: 'x...............' },
      { scene: 'target', bars: 8, drums: 'none', chords: [1, 3, 4, 5], pad: 1.1, bassp: 'x.......x.......', lead: [
        '5---3---5---a---', '7---5---3-------', '6---a---c---a---', 'b-------7-------',
        '5-a-c---b---a---', '7---b---a---7---', '6-a-c-e-c---a---', 'b---a---7---5---'] },
      { scene: 'ring', bars: 8, drums: 'lofi', chords: [6, 4, 1, 5], pad: 1, bassp: 'x......x..x.....', lead: [
        'c---b-a-6---a---', 'a---6-4-6---a---', 'c---a-5-a---c---', 'd---b---7---b---',
        'e---c-a-c---e---', 'f-e-c-a-6---a---', 'e-c-a-5-a---c---', 'd-c-b---7-------'] },
      { scene: 'echo', bars: 8, drums: 'soft', chords: [2, 2, 5, 5, 3, 3, 6, 6], pad: 1, bassp: 'x.......x.......', lead: [
        '4---6-a---6-4---', '4---6-a---6-4---', '5-7---b---7-5---', '5-7---b---7-5---',
        '7---5-3-5---7---', '7---5-3-5---7---', 'a-6-a---c-------', 'a-6-a---c-------'] },
      { scene: 'path', bars: 8, drums: 'lofi', chords: [4, 5, 3, 6], pad: 1.1, bassp: 'x......x..x...x.', lead: [
        'c-a-6-a-c-e-c-a-', 'd-b-7-b-d-f-d-b-', 'd-b-7-5-7-b-d---', 'c---a---6---a---',
        'f-e-c-a-c---e---', 'g-f-d-b-d---f---', 'g---e---d---b---', 'c-b-a-6-a-------'] },
      { scene: 'target', bars: 2, drums: 'none', chords: [4, 1], pad: 1.2, bassp: 'x...............', lead: ['a---6---5---3---', '1---------------'] },
    ],
  },
  {
    id: 'hourglass', title: 'Hourglass', en: 'Hourglass', genre: '퓨처 베이스', genreEn: 'Future bass', stars: [3, 5, 8, 11],
    bpm: 145, root: 50, scale: MIN, lead: 'pluck', bass: 'growl', swing: 0, seventh: true,
    sections: [
      { scene: 'scan', bars: 2, drums: 'count', chords: [6, 7], pad: 1, bassp: '................' },
      { scene: 'scan', bars: 8, drums: 'trap', chords: [6, 7, 1, 3], bassp: 'x.....x...x.....', lead: [
        'a---c---e---c---', 'd---b---7---b---', 'c---a---5---a---', 'b---7---5---7---',
        'a-c-e---c-a-6---', 'b-d-f---d-b-7---', 'e-c-a---5-a-c---', 'b---d---b-------'] },
      { scene: 'ring', bars: 8, drums: 'half', chords: [6, 7, 1, 1], pad: 1.2, bassp: 'x..x..x...x.x...', lead: [
        'c-----c-c---a---', 'd-----d-d---b---', 'e-----e-e-c-a---', 'e---c---a-------',
        'c--c--c-e-c-a---', 'd--d--d-f-d-b---', 'e--e--e-c-a-5---', 'a---c---e-------'] },
      { scene: 'echo', bars: 8, drums: 'trap', chords: [1, 1, 3, 3, 6, 6, 7, 7], bassp: 'x.....x.........', lead: [
        '5---a-a---5-----', '5---a-a---5-----', '7-7---b---7-5---', '7-7---b---7-5---',
        'a---6-a-c---a---', 'a---6-a-c---a---', 'b-7-b---d-------', 'b-7-b---d-------'] },
      { scene: 'highway', bars: 8, drums: 'drive', chords: [6, 7, 1, 3], pad: 1.1, bassp: 'x.xxx.x.x.xxx.x.', lead: [
        'c-a-c-e-c-a-c-e-', 'd-b-d-f-d-b-d-f-', 'e-c-a-c-e-c-a-c-', 'd-b-7-b-d---b---',
        'e--c--a-e--c--a-', 'f--d--b-f--d--b-', 'g--e--c-g--e--c-', 'f-e-d-b-7-------'] },
      { scene: 'scan', bars: 8, drums: 'trap', chords: [4, 1, 6, 7], bassp: 'x.....x...x.....', lead: [
        '6---a---d---a---', '5---a---c---a---', '6---a---c---e---', '7---b---d---f---',
        'd-c-a-6-a-c-d---', 'c-a-5-3-5-a-c---', 'e-c-a-6-a-c-e---', 'f-d-b-7-b-------'] },
      { scene: 'ring', bars: 2, drums: 'none', chords: [6, 1], pad: 1.3, bassp: 'x...............', lead: ['c---a---6---5---', 'a---------------'] },
    ],
  },
  {
    id: 'junction', title: 'Junction', en: 'Junction', genre: '하드 댄스', genreEn: 'Hard dance', stars: [4, 6, 9, 12],
    bpm: 156, root: 54, scale: MIN, lead: 'saw', bass: 'pulse', swing: 0,
    sections: [
      { scene: 'fall', bars: 2, drums: 'count', chords: [1, 7], pad: 1, bassp: '................' },
      { scene: 'fall', bars: 8, drums: 'four', chords: [1, 1, 6, 7], bassp: '..x...x...x...x.', lead: [
        'a---a-c-a---5---', 'a---a-c-e---c---', 'c---c-a-6---a---', 'b---b-a-7---4---',
        'a-5-a-c-a-5-a-c-', 'e-c-a-c-e---c---', 'c-a-6-a-c-a-6-a-', 'd-b-7-b-d-------'] },
      { scene: 'drum', bars: 8, drums: 'none', chords: [1, 1, 6, 7], bassp: 'x...x...x...x...', hits: [
        'k.k.s.k.k.k.s...', 'k.k.s.k.k.s.s...', 'k.s.k.s.k.k.s.k.', 'k.k.k.k.S...K...',
        'k.kks.kkk.kks...', 'k.s.kks.k.s.kks.', 'kks.kks.kks.s.s.', 'kkkkssssK...S...'] },
      { scene: 'highway', bars: 8, drums: 'drive', chords: [6, 7, 1, 3], bassp: '..xx..xx..xx..xx', lead: [
        'e---c-a-c---e---', 'f---d-b-d---f---', 'g---e-c-e---g---', 'f---d---b---d---',
        'e-c-a-c-e-g-e-c-', 'f-d-b-d-f-d-b-d-', 'g-e-c-e-g-e-c-a-', 'b-d-f---d-------'] },
      { scene: 'target', bars: 8, drums: 'half', chords: [4, 1, 6, 7], pad: 1.1, bassp: 'x.......x.......', lead: [
        'a---6---4---6---', 'a---5---3---5---', 'c---a---6---a---', 'd---b---7---b---',
        'd---c---a---6---', 'c---a---5---a---', 'e---c---a---c---', 'f---d---b-------'] },
      { scene: 'ring', bars: 8, drums: 'drive', chords: [1, 3, 6, 7], bassp: '..xx..xx..xx..xx', lead: [
        'a-c-e-a-c-e-a-c-', 'b-d-f-b-d-f-b-d-', 'c-a-6-c-a-6-c-a-', 'd-b-7-d-b-7-d-b-',
        'e-e-c-c-a-a-c-c-', 'f-f-d-d-b-b-d-d-', 'e-c-a-c-e-c-a-c-', 'd-f-d-b-d-------'] },
      { scene: 'fall', bars: 8, drums: 'four', chords: [6, 7, 1, 1], bassp: '..x...x...x...x.', lead: [
        'c-a-c-e-c-a-c-e-', 'd-b-d-f-d-b-d-f-', 'e-c-e-g-e-c-e-g-', 'e---c---a---5---',
        'c-e-c-a-6-a-c-e-', 'd-f-d-b-7-b-d-f-', 'g-e-c-a-c-e-g-e-', 'a---c---a-------'] },
      { scene: 'fall', bars: 2, drums: 'count', chords: [1, 1], pad: 1, bassp: 'x...............', lead: ['a---------------', '................'] },
    ],
  },
];

// 장면과 플레이 기믹 배치: [구간 번호, 장면 또는 null(그대로), 기믹...]
const STAGE = {
  lasttrain: [[4, 'sweep']], overheat: [[1, null, 'warp'], [3, 'line'], [6, 'fan', 'spin']], outside: [[6, null, 'cut'], [8, null, 'cut']],
  neon: [[1, null, 'slide'], [3, 'sweep'], [4, null, 'spin']], plane: [[2, 'panel'], [5, null, 'spin']], dawn: [[2, 'fan'], [4, null, 'dark']],
  hourglass: [[4, null, 'cut'], [5, 'sweep']], junction: [[1, 'line'], [3, null, 'warp'], [4, 'panel'], [5, null, 'cut'], [6, null, 'slide', 'spin']],
};
for (const s of SONGS) for (const [i, scene, ...gim] of STAGE[s.id] || []) { if (scene) s.sections[i].scene = scene; if (gim.length) s.sections[i].gim = gim; }
// 글자 기믹: [구간, 움직임, 글]. 줄마다 차례로 나온다
const SAY = { junction: [[2, 'pop', '왼쪽?\n오른쪽?\n둘 다'], [6, 'wave', '다시 만나는 곳']], lasttrain: [[1, 'slide', '이번 역은\n조금 늦은 밤\n다음 역은\n내일']], outside: [[3, 'type', '창문을 열면\n바람이 들어와']] };
SONGS.push(...MORE);
for (const s of SONGS) for (const [i, style, text] of SAY[s.id] || []) { const x = s.sections[i]; if (x) { x.gim = [...(x.gim || []), 'text']; x.say = { style, text }; } }

const DEG = {}; '1234567'.split('').forEach((c, i) => DEG[c] = i); 'abcdefg'.split('').forEach((c, i) => DEG[c] = i + 7);
DEG.x = -3; DEG.y = -2; DEG.z = -1;

/** 곡 데이터를 시간 순 이벤트로 펼친다 (신스와 채보가 같은 결과를 쓴다). */
export function layout(song) {
  const spb = 60 / song.bpm, s16 = spb / 4, at = (bar, st) => (bar * 16 + st + (st % 2 ? song.swing : 0)) * s16;
  const semi = d => song.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  const out = { spb, sections: [], lead: [], hits: [], chords: [], bass: [], drums: [] };
  let bar = 0;
  for (const s of song.sections) {
    const sec = { scene: s.scene, t: at(bar, 0), end: at(bar + s.bars, 0), bar, bars: s.bars, echo: s.scene === 'echo', stunt: s.stunt, gim: s.gim, say: s.say, memo: s.memo };
    out.sections.push(sec);
    const D = DRUMS[s.drums || 'none'];
    for (let b = 0; b < s.bars; b++) {
      const deg = s.chords[b % s.chords.length] - 1, t0 = at(bar + b, 0);
      const tones = [0, 2, 4].concat(song.seventh ? [6] : []).map(k => { let n = semi(deg + k); while (n > 11) n -= 12; return song.root + n; });
      out.chords.push({ t: t0, dur: spb * 4, tones, gain: s.pad ?? .8 });
      const bp = s.bassp || '';
      for (let i = 0; i < 16; i++) {
        if (bp[i] === 'x') {
          let l = 1; while (i + l < 16 && bp[i + l] !== 'x' && l < 6) l++;
          let n = song.root + semi(deg) - 24; while (n < 31) n += 12; while (n > 44) n -= 12;
          out.bass.push({ t: at(bar + b, i), dur: l * s16 * .9, n });
        }
        for (const k in D) if (D[k][i] === 'x') out.drums.push({ t: at(bar + b, i), k, st: i });
      }
      if (b === s.bars - 1 && s.bars >= 8) for (const i of [12, 14, 15]) out.drums.push({ t: at(bar + b, i), k: 's', st: i, soft: 1 });
      const m = s.lead && s.lead[b % s.lead.length], h = s.hits && s.hits[b % s.hits.length];
      if (m) for (let i = 0; i < 16; i++) if (m[i] in DEG) {
        let l = 1; while (m[i + l] === '-') l++;
        out.lead.push({ t: at(bar + b, i), dur: l * s16, len: l, n: song.root + semi(DEG[m[i]]), st: i, bar: bar + b, sec, call: sec.echo && b % 2 === 0 });
      }
      if (h) for (let i = 0; i < 16; i++) if (h[i] !== '.')
        out.hits.push({ t: at(bar + b, i), big: h[i] < 'a', in: h[i].toLowerCase() === 'k', st: i, bar: bar + b, sec });
    }
    bar += s.bars;
  }
  out.dur = at(bar, 0) + 2;
  return out;
}
