// Renders the pieces in compose.js to .mp3 in a real browser: node bake.mjs [name ...]
// Needs ffmpeg and Playwright (set PLAYWRIGHT to its index.mjs if it is not installed beside this).
// "after" is written 90 seconds long and played with one verse (48.7 to 63.7) left out: the game's endings are timed to the 75 that remain.
// A looping piece gets half a second of its end in front and half a second of its start behind, so that
// the game can loop from .5 to .5 + length and never touch the silence an mp3 adds.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright'), here = import.meta.dirname, br = await chromium.launch(), p = await br.newPage(); p.setDefaultTimeout(0); p.on('pageerror', e => console.log(e.message));
await p.route('http://bake/**', r => new URL(r.request().url()).pathname === '/compose.js' ? r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(here, 'compose.js')) }) : r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>bake</title>' })); await p.goto('http://bake/');
for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['wait', 'faster', 'past', 'moment', 'after']) {
  const { rate, secs, data } = await p.evaluate(async name => {
    const { PIECES } = await import('/compose.js'), { make, loop } = PIECES[name], b = await make(), n = b.length, half = loop ? b.sampleRate / 2 : 0, L = b.getChannelData(0), R = b.getChannelData(1), o = new Int16Array((n + 2 * half) * 2);
    for (let i = 0; i < n + 2 * half; i++) { const k = (i - half + n) % n; o[i * 2] = L[k] * 32767; o[i * 2 + 1] = R[k] * 32767; }
    const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { rate: b.sampleRate, secs: n / b.sampleRate, data: btoa(s) };
  }, name);
  const raw = path.join(os.tmpdir(), `${name}.raw`); fs.writeFileSync(raw, Buffer.from(data, 'base64')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', rate, '-ac', 2, '-i', raw, ...(name === 'after' ? ['-filter_complex', '[0:a]atrim=0:48.70,asetpts=PTS-STARTPTS[a];[0:a]atrim=63.65,asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=0.1:c1=tri:c2=tri'] : []), '-c:a', 'libmp3lame', '-b:a', '112k', path.join(here, `${name}.mp3`)]); console.log(name, secs.toFixed(3) + 's');
}
await br.close();
