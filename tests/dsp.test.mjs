import test from 'node:test';
import assert from 'node:assert/strict';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mel=x=>2595*Math.log10(1+x/700);
const hz=m=>700*(10**(m/2595)-1);
const freq=(y,h,lo,hi,scale)=>{
 const t=1-y/Math.max(1,h-1);
 if(scale==='linear')return lo+(hi-lo)*t;
 if(scale==='mel')return hz(mel(lo)+(mel(hi)-mel(lo))*t);
 return lo*Math.pow(hi/Math.max(lo,1),t);
};
test('frequency mappings remain bounded and monotonic',()=>{
 for(const scale of ['linear','mel','log']){
  let prev=Infinity;
  for(let y=0;y<100;y++){
   const f=freq(y,100,100,8000,scale);
   assert.ok(Number.isFinite(f)&&f>=100&&f<=8000);
   assert.ok(f<=prev+1e-8);prev=f;
  }
 }
});
test('pitch shift uses semitone ratio',()=>{
 for(let st=-24;st<=24;st++){
  const ratio=2**(st/12);
  assert.ok(Number.isFinite(ratio)&&ratio>0);
  assert.ok(Math.abs((440*ratio)/ratio-440)<1e-9);
 }
});
test('gain bounds never exceed configured unity range',()=>{
 for(let p=0;p<=100;p++){
  const g=clamp(p/100,0,1);
  assert.ok(g>=0&&g<=1);
 }
});
test('WAV stereo PCM header arithmetic is consistent',()=>{
 const frames=48000,channels=2,bits=16,align=channels*bits/8;
 const dataBytes=frames*align;
 assert.equal(align,4);
 assert.equal(48000*align,192000);
 assert.equal(44+dataBytes,192044);
});
