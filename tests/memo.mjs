// 메모장 글: 악보에 적은 글이 앱으로 그대로 가는지
import assert from 'node:assert'; const out = []; globalThis.chrome = { webview: { postMessage: m => out.push(m), addEventListener() {} } };
const { Stunts, MEMO } = await import('../web/js/stunts.js'), { sanitize, chartProject } = await import('../web/js/project.js');
const run = fx => { out.length = 0; const p = sanitize({ bpm: 120, dur: 40, charts: [Array.from({ length: 40 }, (_, i) => ({ b: i, lane: i % 4, len: 0 }))], fx }), c = chartProject(p, 0), S = new Stunts(c, { c: { style: {} }, v: {} }, 'song', {}); for (const n of c.notes) { S.tick(n.t); S.hit(n.lane, false, n.t); } return out.filter(m => m.startsWith('type|')).map(m => decodeURIComponent(m.slice(5))).join(''); };
const a = '첫 줄 | <b>\n둘째 줄'; assert.equal(run([{ type: 'memo', b: 2, len: 8, text: a }]), a); assert.equal(run([{ type: 'memo', b: 2, len: 8 }]), MEMO); assert.equal(run([{ type: 'memo', b: 2, len: 8, text: '하나' }, { type: 'memo', b: 14, len: 8, text: '둘' }]), '하나\n\n둘');
assert.equal(sanitize({ charts: [], fx: [{ type: 'memo', b: 0, len: 4, text: 'x'.repeat(5000) }] }).fx[0].text.length, 1000); console.log('memo OK');
