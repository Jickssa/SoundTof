import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const html=fs.readFileSync(path.resolve('dist/SoundTof-Standalone.html'),'utf8');
const read=p=>fs.readFileSync(path.resolve(p),'utf8');
const runtime=read('dist/SoundTof-DSP.js');
const checks=[
 ['HTML5 document',/<!doctype html>/i.test(html)],
 ['no external CDN dependency',!/(https?:)?\/\/(unpkg|cdn\.jsdelivr|cdnjs)\.net/.test(html)],
 ['Web Audio engine',/AudioContext/.test(html)],
 ['WAV delegates to canonical encoder',/encodeWav\(pcmL,pcmR,SR\)/.test(html)],
 ['STFT delegates to canonical analysis',/analyzeStft\(pcmL,pcmR,N,SR\)/.test(html)],
 ['all positive FFT bins exported',/const n=fftSize,hop=n>>2,[^;]*rows=\(n>>1\)\+1/.test(read('src/dsp-browser.js'))],
 ['shared renderer is used by UI',/renderAudio\(\{/.test(html)],
 ['playback gain node is retained and controlled',/playbackGain=audioCtx\.createGain\(\)/.test(html)&&/playbackGain\.gain\.setTargetAtTime/.test(html)],
 ['stereo width is used in renderer',/state\.width\?\?1/.test(read('src/dsp-browser.js'))],
 ['Android WebView bridge exists',/SoundTofNative\.openImagePicker/.test(html)&&/receiveImage/.test(html)],
 ['local DSP runtime loads before app initialization',html.indexOf('src="SoundTof-DSP.js"')<html.indexOf("(()=>{'use strict';")],
 ['runtime file is present and non-empty',runtime.length>1000],
 ['runtime includes production renderer',runtime.includes('function renderAudio')],
 ['frequency readout follows selected mapping',html.includes('freqMap(y,100,state)')],
 ['project JSON restore remains available',/projectFile/.test(html)]
];
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m=>m[1]).filter(x=>x.trim());
for(let i=0;i<scripts.length;i++)new vm.Script(scripts[i],{filename:'SoundTof-inline-'+(i+1)+'.js'});
for(const [name,ok] of checks)console.log((ok?'PASS ':'FAIL ')+name);
console.log('PASS '+scripts.length+' inline script syntax');
if(checks.some(([,ok])=>!ok))process.exit(1);
