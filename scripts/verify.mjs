import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const file = path.resolve('dist/SoundTof-Standalone.html');
const html = fs.readFileSync(file, 'utf8');
const checks = [
  ['HTML5 document', /<!doctype html>/i.test(html)],
  ['language metadata', /<html lang="en">/.test(html)],
  ['no external CDN dependency', !/(https?:)?\/\/(unpkg|cdn\.jsdelivr|cdnjs)\.net/.test(html)],
  ['image input', /type="file" accept="image\/\*"/.test(html)],
  ['Web Audio engine', /AudioContext/.test(html)],
  ['WAV PCM encoder', /function wav\(/.test(html)],
  ['STFT analysis', /function stft\(/.test(html)],
  ['CSV export', /soundtof-spectrogram\.csv/.test(html)],
  ['PNG export', /soundtof-spectrogram\.png/.test(html)],
  ['project JSON export', /soundtof-project/.test(html)],
  ['project restoration', /projectFile/.test(html)],
  ['Android SAF bridge', /SoundTofNative\.openImagePicker/.test(html) && /receiveImage/.test(html)],
  ['real audio transport seek', /function pause\(/.test(html) && /currentPosition\(/.test(html)],
  ['accessible live status', /aria-live="polite"/.test(html)]
];
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m=>m[1]).filter(s=>s.trim());
if (!scripts.length) throw new Error('No inline script block found');
for (let i=0;i<scripts.length;i++) new vm.Script(scripts[i], {filename:`SoundTof-inline-${i+1}.js`});
for (const [name, ok] of checks) console.log((ok?'PASS':'FAIL')+' '+name);
console.log('PASS '+scripts.length+' inline script block(s) syntax');
if (checks.some(([,ok])=>!ok)) process.exit(1);
