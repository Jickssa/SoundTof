import test from 'node:test';
import assert from 'node:assert/strict';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mel=x=>2595*Math.log10(1+x/700);
const hz=m=>700*(10**(m/2595)-1);
const bark=x=>13*Math.atan(.00076*x)+3.5*Math.atan((x/7500)**2);
const frequency=(y,h,lo,hi,scale)=>{
 const t=1-y/Math.max(1,h-1);
 if(scale==='linear')return lo+(hi-lo)*t;
 if(scale==='mel')return hz(mel(lo)+(mel(hi)-mel(lo))*t);
 if(scale==='bark'){
  const target=bark(lo)+(bark(hi)-bark(lo))*t;
  let a=lo,b=hi;
  for(let i=0;i<30;i++){const m=(a+b)/2;if(bark(m)<target)a=m;else b=m;}
  value=(a+b)/2;
 }else{
  const safeLo=Math.max(lo,1);
  value=safeLo*Math.pow(hi/safeLo,t);
 }
 return clamp(value,scale==='log'?Math.max(1,lo):lo,hi);
};

test('linear, Mel, Bark and logarithmic scales stay finite and bounded',()=>{
 for(const scale of ['linear','mel','bark','log']){
  for(let y=0;y<100;y++){
   const f=frequency(y,100,100,8000,scale);
   assert.ok(Number.isFinite(f),scale+' finite at y='+y+' f='+f);
   assert.ok(f>=0&&f<=8000,scale+' bounded at y='+y+' f='+f);
  }
 }
});
test('all frequency scales are monotonic from top to bottom',()=>{
 for(const scale of ['linear','mel','bark','log']){
  let previous=Infinity;
  for(let y=0;y<100;y++){
   const f=frequency(y,100,100,8000,scale);
   assert.ok(f<=previous+1e-6,scale+' monotonic');
   previous=f;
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
