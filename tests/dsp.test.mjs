import test from 'node:test';
import assert from 'node:assert/strict';
import {
  freqMap,renderAudio,encodeWav,fftRadix2,analyzeStft,createSonificationState
} from '../src/dsp.js';

const settings=(overrides={})=>({
 mode:'spectral',scale:'linear',duration:1,fmin:100,fmax:8000,contrast:1,gamma:1,
 gain:.8,pitch:0,volume:.85,spatial:'stereo',width:1,orbit:0,...overrides
});
function image(width=16,height=8,fn=(x,y)=>[180,150,110,255]){
 const data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(fn(x,y),(y*width+x)*4);
 return {width,height,data};
}
function rms(a){let s=0;for(const x of a)s+=x*x;return Math.sqrt(s/a.length)}
function peak(a){let p=0;for(const x of a)p=Math.max(p,Math.abs(x));return p}

test('frequency mapping production implementation: finite, bounded, monotonic',()=>{
 for(const scale of ['linear','log','mel','bark']){
  let prev=Infinity;
  for(let y=0;y<100;y++){
   const f=freqMap(y,100,{fmin:0,fmax:8000,scale});
   assert.ok(Number.isFinite(f));assert.ok(f>= (scale==='log'?1:0)&&f<=8000);
   assert.ok(f<=prev+1e-8);prev=f;
  }
 }
 assert.equal(freqMap(0,100,{fmin:100,fmax:9000,scale:'linear'}),9000);
 assert.equal(freqMap(99,100,{fmin:100,fmax:9000,scale:'linear'}),100);
});

test('renderAudio rejects invalid shapes and unsafe parameters',async()=>{
 const im=image();
 await assert.rejects(()=>renderAudio({imageData:im.data,width:im.width,height:im.height+1,options:settings()}),/dimensions/);
 await assert.rejects(()=>renderAudio({imageData:im.data,width:im.width,height:im.height,options:settings({fmax:30000})}),/24000 Hz/);
 assert.throws(()=>createSonificationState(settings({mode:'ghost'})),/mode/);
});

test('renderer produces finite bounded PCM at exact duration',async()=>{
 const im=image();
 const result=await renderAudio({imageData:im.data,width:im.width,height:im.height,options:settings(),sampleRate:8000});
 assert.equal(result.left.length,8000);assert.equal(result.right.length,8000);
 assert.ok(peak(result.left)<=1);assert.ok(peak(result.right)<=1);
 assert.ok([...result.left,...result.right].every(Number.isFinite));
});

test('vertical spectrum and spatial sweep use distinct production render paths',async()=>{
 const im=image(24,12,(x,y)=>[40+y*15,80+x*5,130,255]);
 const common=settings({duration:1,spatial:'orbit'});
 const spectral=await renderAudio({imageData:im.data,width:24,height:12,options:common,sampleRate:8000});
 const vertical=await renderAudio({imageData:im.data,width:24,height:12,options:{...common,mode:'vertical'},sampleRate:8000});
 const sweep=await renderAudio({imageData:im.data,width:24,height:12,options:{...common,mode:'vo'},sampleRate:8000});
 const energy=a=>rms(a.left)+rms(a.right);
 assert.notEqual(energy(spectral),energy(vertical));
 assert.notEqual(energy(spectral),energy(sweep));
});

test('stereo width changes side energy while retaining stereo output',async()=>{
 const im=image(20,12,(x,y)=>[80+x*7,90+y*9,130,255]);
 const zero=await renderAudio({imageData:im.data,width:20,height:12,options:settings({width:0,spatial:'stereo',orbit:0}),sampleRate:8000});
 const wide=await renderAudio({imageData:im.data,width:20,height:12,options:settings({width:2,spatial:'stereo',orbit:0}),sampleRate:8000});
 const difference=({left,right})=>{let e=0;for(let i=0;i<left.length;i++)e+=(right[i]-left[i])**2;return e};
 const energy=({left,right})=>{let e=0;for(let i=0;i<left.length;i++)e+=left[i]*left[i]+right[i]*right[i];return e};
 assert.ok(energy(wide)>0&&energy(zero)>0);
 assert.ok(Math.abs(difference(wide)-difference(zero))>1e-6);
});

test('WAV encoder writes valid stereo PCM16 RIFF header and samples',()=>{
 const wav=encodeWav(new Float32Array([-1,0,1]),new Float32Array([1,0,-1]),48000);
 const v=new DataView(wav);
 assert.equal(wav.byteLength,56);
 const tag=o=>String.fromCharCode(...new Uint8Array(wav,o,4));
 assert.equal(tag(0),'RIFF');assert.equal(tag(8),'WAVE');assert.equal(tag(36),'data');
 assert.equal(v.getUint32(4,true),48);assert.equal(v.getUint32(40,true),12);
 assert.equal(v.getUint32(24,true),48000);assert.equal(v.getUint16(22,true),2);
 assert.equal(v.getInt16(44,true),-32768);assert.equal(v.getInt16(46,true),32767);
});

test('radix-2 FFT places a unit cosine at its expected bin',()=>{
 const n=256,k=13,re=new Float64Array(n),im=new Float64Array(n);
 for(let i=0;i<n;i++)re[i]=Math.cos(2*Math.PI*k*i/n);
 fftRadix2(re,im);
 let max=0,index=-1;
 for(let i=0;i<n/2;i++){const m=Math.hypot(re[i],im[i]);if(m>max){max=m;index=i}}
 assert.equal(index,k);assert.ok(Math.abs(max-n/2)<1e-6);
});

test('STFT preserves every positive-frequency bin up to Nyquist',()=>{
 const n=4096,pcm=new Float32Array(12000);
 for(let i=0;i<pcm.length;i++)pcm[i]=Math.sin(2*Math.PI*18000*i/48000);
 const out=analyzeStft(pcm,pcm,4096,48000);
 assert.equal(out.rows,2049);assert.equal(out.rows-1,2048);
 assert.equal((out.rows-1)*48000/4096,24000);
 assert.equal(out.nyquist,24000);
 assert.equal(out.arr.length,out.rows*out.frames);
});

test('STFT handles buffers shorter than one window without NaN',()=>{
 const pcm=new Float32Array(80);pcm[20]=1;
 const out=analyzeStft(pcm,pcm,256,48000);
 assert.equal(out.frames,1);assert.equal(out.rows,129);
 assert.ok([...out.arr].every(Number.isFinite));
});

test('STFT analysis includes right-only stereo content',()=>{
 const n=1024,bin=128,left=new Float32Array(n),right=new Float32Array(n);
 for(let i=0;i<n;i++)right[i]=Math.sin(2*Math.PI*bin*i/n);
 const out=analyzeStft(left,right,n,48000);
 let peakBin=-1,peakValue=-1;
 for(let k=0;k<out.rows;k++){const value=out.arr[k];if(value>peakValue){peakValue=value;peakBin=k}}
 assert.equal(peakBin,bin);
 assert.ok(peakValue>0);
});
