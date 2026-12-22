import fs from 'node:fs/promises';
const source = await fs.readFile(new URL('../src/dsp.js', import.meta.url), 'utf8');
if (!source.startsWith('// Shared DSP implementation.')) throw new Error('Unexpected DSP source header');
const browser = source
  .replace('// Shared DSP implementation. This file is also transformed into the browser bundle by scripts/build-dsp.mjs.', '// Generated from src/dsp.js. Do not edit by hand.')
  .replace(/^export /gm, '')
  + '\n;globalThis.SoundTofDSP={freqMap,renderAudio,encodeWav,fftRadix2,analyzeStft,createSonificationState,DEFAULT_SAMPLE_RATE};\n';
for (const path of ['../src/dsp-browser.js','../dist/SoundTof-DSP.js']) {
  await fs.writeFile(new URL(path, import.meta.url), browser);
}
console.log('Generated browser DSP runtime and standalone companion asset');
