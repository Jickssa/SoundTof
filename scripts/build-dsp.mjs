import fs from 'node:fs/promises';
const source = await fs.readFile(new URL('../src/dsp.js', import.meta.url), 'utf8');
if (!source.startsWith('// Shared DSP implementation.')) throw new Error('Unexpected DSP source header');
const browser = source
  .replace('// Shared DSP implementation. This file is also transformed into the browser bundle by scripts/build-dsp.mjs.', '// Generated from src/dsp.js. Do not edit by hand.')
  .replace(/if\(typeof module!=='undefined'&&module\.exports\)module\.exports=api;/, '')
  .replace(/if\(typeof globalThis!=='undefined'\)globalThis\.SoundTofDSP=api;/, 'globalThis.SoundTofDSP=api;');
await fs.writeFile(new URL('../src/dsp-browser.js', import.meta.url), browser);
console.log('Generated src/dsp-browser.js from src/dsp.js');
