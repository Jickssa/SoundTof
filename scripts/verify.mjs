import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const file = path.resolve('dist/SoundTof-Standalone.html');
const html = fs.readFileSync(file, 'utf8');
const android = fs.readFileSync(path.resolve('android/app/src/main/java/org/soundtof/app/MainActivity.kt'), 'utf8');
const gradle = fs.readFileSync(path.resolve('android/app/build.gradle'), 'utf8');
const releaseWorkflow = fs.readFileSync(path.resolve('.github/workflows/release-android.yml'), 'utf8');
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
  ['accessible live status', /aria-live="polite"/.test(html)],
  ['offline network policy', /connect-src 'none'/.test(html) && /object-src 'none'/.test(html)],
  ['playback volume reaches Web Audio gain', /playbackGain\.gain\.value=state\.volume/.test(html)],
  ['stereo width affects rendered channels', /stereoWidthChannel\(left\/normalizationRows,right\/normalizationRows,settings\.width/.test(html)],
  ['pitched partials stay below Nyquist', /Math\.min\(SR\*\.49,frequency\*Math\.pow\(2,semitones\/12\)\)/.test(html)],
  ['CSV export has a bounded size', /const limit=64\*1024\*1024,parts=\[\]/.test(html)],
  ['Android WebView is restricted to local HTTPS assets', /uri\.scheme == "https"/.test(android) && /uri\.host == "appassets\.androidplatform\.net"/.test(android) && /uri\.path\?\.startsWith\("\/assets\/"\)/.test(android)],
  ['Android document export is streamed with a hard limit', /FileOutputStream\(file\)/.test(android) && /MAX_EXPORT_BYTES = 64L \* 1024L \* 1024L/.test(android) && /fun cancelSave\(\)/.test(android) && /SoundTofNative\.cancelSave\(\)/.test(html)],
  ['release build requires configured signing secrets', /validateReleaseSigning/.test(gradle) && /secrets\.ANDROID_KEYSTORE_BASE64/.test(releaseWorkflow) && /assembleRelease/.test(releaseWorkflow)]
];
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m=>m[1]).filter(s=>s.trim());
if (!scripts.length) throw new Error('No inline script block found');
for (let i=0;i<scripts.length;i++) new vm.Script(scripts[i], {filename:`SoundTof-inline-${i+1}.js`});
for (const [name, ok] of checks) console.log((ok?'PASS':'FAIL')+' '+name);
console.log('PASS '+scripts.length+' inline script block(s) syntax');
if (checks.some(([,ok])=>!ok)) process.exit(1);
