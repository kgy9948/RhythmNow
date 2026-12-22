// 장면 길이: 늘리기 · 줄이기 · 끼우기
import assert from 'node:assert'; import { putScene, sceneEnd } from '../web/js/project.js';
const S = [{ b: 0, scene: 'fall' }, { b: 16, scene: 'ring' }, { b: 32, scene: 'drum' }], f = (...a) => putScene(S, ...a, 64.5).map(s => s.b + s.scene).join(' ');
assert.equal(f(0, 8, 'fall'), '0fall 8ring 32drum'); assert.equal(f(0, 20, 'fall'), '0fall 20ring 32drum'); assert.equal(f(0, 40, 'fall'), '0fall 40drum'); assert.equal(f(16, 32, 'path'), '0fall 16path 32drum');
assert.equal(f(4, 8, 'scan'), '0fall 4scan 8fall 16ring 32drum'); assert.equal(f(4, 16, 'scan'), '0fall 4scan 16ring 32drum'); assert.equal(f(4, 64.5, 'scan'), '0fall 4scan'); assert.equal(f(32, 48, 'drum'), '0fall 16ring 32drum 48ring'); assert.equal(f(32, 64, 'drum'), '0fall 16ring 32drum'); assert.equal(f(16, 16.5, 'ring'), '0fall 16ring 18drum');
assert.equal(putScene([{ b: 0, scene: 'fall' }], 0, 8, 'fall', 64).length, 2); assert.equal(sceneEnd(S, 16, 64.5), 32); assert.equal(S.length, 3); console.log('scene length OK');
