import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const file = path.resolve('dist/SoundTof-Standalone.html');
const html = fs.readFileSync(file, 'utf8');
const checks = [
  ['HTML5 document', /<!doctype html>/i.test(html)],
  ['English/French content metadata', /<html lang="en">/.test(html)],
  ['offline/no CDN runtime', !/(https?:)?\/\/(unpkg|cdn\.jsdelivr|cdnjs)\.net/.test(html)],
  ['image input', /type="file" accept="image\/\*"/.test(html)],
  ['Web Audio engine', /AudioContext/.test(html)],
  ['WAV PCM encoder', /function wav\(/.test(html)],
  ['STFT analysis', /function stft\(/.test(html)],
  ['CSV export', /soundtof-spectrogram\.csv/.test(html)],
  ['PNG export', /soundtof-spectrogram\.png/.test(html)],
  ['project JSON', /soundtof-project/.test(html)],
  ['accessible live status', /aria-live="polite"/.test(html)]
];
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).join('\n');
new vm.Script(script, {filename:'SoundTof-inline.js'});
for (const [name, ok] of checks) console.log((ok?'PASS':'FAIL')+' '+name);
if (checks.some(([,ok])=>!ok)) process.exit(1);
console.log('PASS inline JavaScript syntax');
