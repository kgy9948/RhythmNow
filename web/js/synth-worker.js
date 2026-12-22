import { render } from './synth.js';
import { analyze } from './analyze.js';
onmessage = e => {
  const { id, song, sr, pcm } = e.data, progress = p => postMessage({ id, progress: p });
  try {
    if (song) { const r = render(song, sr, progress); postMessage({ id, r }, [...r.back, ...r.lead].map(a => a.buffer)); }
    else postMessage({ id, r: analyze(pcm, sr, progress) });
  } catch (err) { postMessage({ id, error: String(err.message || err) }); }
};
