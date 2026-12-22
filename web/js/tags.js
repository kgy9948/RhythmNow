// 음악 파일에 적힌 원곡명과 제작자 (MP3 ID3 · FLAC · OGG · M4A). 못 읽으면 빈 값.
const str = (b, enc) => { try { return new TextDecoder(enc).decode(b).split('\0')[0].trim(); } catch { return ''; } };
const utf = b => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b).replace(/\0.*$/s, '').trim(); } catch { return str(b, 'euc-kr'); } };   // 옛 파일은 표시와 달리 한글 코드로 적힌 것이 많다
function id3(d) {
  const v = d[3], sync = i => d[i] << 21 | d[i + 1] << 14 | d[i + 2] << 7 | d[i + 3], end = Math.min(d.length, 10 + sync(6)), o = {}; let i = 10; if (d[5] & 64) i += v === 4 ? sync(10) : 4 + (d[10] << 24 | d[11] << 16 | d[12] << 8 | d[13]);
  const old = v === 2, H = old ? 6 : 10; while (i + H < end && d[i]) {
    const id = String.fromCharCode(...d.subarray(i, i + (old ? 3 : 4))), n = old ? d[i + 3] << 16 | d[i + 4] << 8 | d[i + 5] : v === 4 ? sync(i + 4) : (d[i + 4] << 24 | d[i + 5] << 16 | d[i + 6] << 8 | d[i + 7]) >>> 0; if (!n || n > end) break; const k = { TIT2: 'title', TT2: 'title', TPE1: 'artist', TP1: 'artist' }[id];
    if (k) { const e = d[i + H], b = d.subarray(i + H + 1, i + H + n); o[k] = e === 1 ? str(b, b[0] === 0xFE ? 'utf-16be' : 'utf-16le') : e === 2 ? str(b, 'utf-16be') : e === 3 ? str(b, 'utf-8') : utf(b); } i += H + n;
  } return o;
}
function vorbis(d) {   // KEY=값 이 길이와 함께 줄지어 있다
  const o = {}, V = new DataView(d.buffer, d.byteOffset, d.length); for (const [k, key] of [['TITLE=', 'title'], ['ARTIST=', 'artist']]) for (let i = 4; i + k.length < d.length; i++) { let j = 0; while (j < k.length && (d[i + j] & 0xDF) === (k.charCodeAt(j) & 0xDF)) j++; if (j < k.length) continue; const n = V.getUint32(i - 4, true); if (n < k.length || n > 2000 || i + n > d.length) continue; o[key] = str(d.subarray(i + k.length, i + n), 'utf-8'); break; } return o;
}
function mp4(d) {
  const o = {}, V = new DataView(d.buffer, d.byteOffset, d.length); for (const [c, key] of [['nam', 'title'], ['ART', 'artist']]) for (let i = 4; i + 24 < d.length; i++) if (d[i] === 0xA9 && c.split('').every((x, j) => d[i + 1 + j] === x.charCodeAt(0)) && String.fromCharCode(...d.subarray(i + 8, i + 12)) === 'data') { const n = V.getUint32(i + 4); if (n > 16 && n < 4000) o[key] = str(d.subarray(i + 20, i + 4 + n), 'utf-8'); break; } return o;
}
export async function readTags(blob) {
  const get = async (a, n) => new Uint8Array(await blob.slice(a, a + n).arrayBuffer()); let o = {}; try {
    const h = await get(0, 12), s = String.fromCharCode(...h); if (s.startsWith('ID3')) o = id3(await get(0, Math.min(2 ** 24, 10 + (h[6] << 21 | h[7] << 14 | h[8] << 7 | h[9])))); else if (s.startsWith('fLaC') || s.startsWith('OggS')) o = vorbis(await get(0, 2 ** 19));
    else if (s.slice(4, 8) === 'ftyp') { let i = 0; for (let k = 0; k < 50 && i + 8 < blob.size; k++) { const b = await get(i, 16), V = new DataView(b.buffer), n = V.getUint32(0), t = String.fromCharCode(...b.subarray(4, 8)), len = n === 1 ? Number(V.getBigUint64(8)) : n || blob.size - i; if (t === 'moov') { o = mp4(await get(i, Math.min(len, 2 ** 25))); break; } if (len < 8) break; i += len; } }
  } catch (e) { console.warn('tags', e); } return { title: (o.title || '').slice(0, 80), artist: (o.artist || '').slice(0, 60) };
}
/** 원곡명 - 제작자. 곡 정보가 없으면 파일 이름 그대로 */
export const nameOf = (t, file) => t.title ? t.artist && !t.title.includes(t.artist) ? `${t.title} - ${t.artist}` : t.title : file;
