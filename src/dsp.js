// Shared DSP implementation. This file is also transformed into the browser bundle by scripts/build-dsp.mjs.
const DEFAULT_SAMPLE_RATE = 48000;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function freqMap(y,h,{fmin=110,fmax=6000,scale='log'}={}){let t=1-y/Math.max(1,h-1);const lo=fmin,hi=Math.max(lo+1,fmax);let value;if(scale==='linear')value=lo+(hi-lo)*t;else if(scale==='mel'){const mel=x=>2595*Math.log10(1+x/700),hz=m=>700*(10**(m/2595)-1);value=hz(mel(lo)+(mel(hi)-mel(lo))*t)}else if(scale==='bark'){const bark=x=>13*Math.atan(.00076*x)+3.5*Math.atan((x/7500)**2);let a=lo,b=hi,target=bark(lo)+(bark(hi)-bark(lo))*t;for(let i=0;i<30;i++){const m=(a+b)/2;if(bark(m)<target)a=m;else b=m}value=(a+b)/2}else{const safeLo=Math.max(lo,1);value=safeLo*Math.pow(hi/safeLo,t)}return clamp(value,scale==='log'?Math.max(1,lo):lo,hi)}
function luminance(r,g,b){return(.2126*r+.7152*g+.0722*b)/255}
freqMap(y,h,{fmin=110,fmax=6000,scale='log'}={}){let t=1-y/Math.max(1,h-1);const lo=fmin,hi=Math.max(lo+1,fmax);let value;if(scale==='linear')value=lo+(hi-lo)*t;else if(scale==='mel'){const mel=x=>2595*Math.log10(1+x/700),hz=m=>700*(10**(m/2595)-1);value=hz(mel(lo)+(mel(hi)-mel(lo))*t)}else if(scale==='bark'){const bark=x=>13*Math.atan(.00076*x)+3.5*Math.atan((x/7500)**2);let a=lo,b=hi,target=bark(lo)+(bark(hi)-bark(lo))*t;for(let i=0;i<30;i++){const m=(a+b)/2;if(bark(m)<target)a=m;else b=m}value=(a+b)/2}else{const safeLo=Math.max(lo,1);value=safeLo*Math.pow(hi/safeLo,t)}return clamp(value,scale==='log'?Math.max(1,lo):lo,hi)}
function createSonificationState(options){
 const state={...options};
 const required=['duration','fmin','fmax','contrast','gamma','gain','pitch','volume','spatial','width','orbit','mode','scale'];
 for(const key of required)if(['spatial','mode','scale'].includes(key)){if(typeof state[key]!=='string'||!state[key])throw new RangeError('Invalid setting: '+key)}else if(!Number.isFinite(Number(state[key])))throw new RangeError('Invalid setting: '+key);
 const low=Number(state.fmin),high=Number(state.fmax);
 if(low<0||high<=low||high>24000)throw new RangeError('Frequency range must satisfy 0 ≤ minimum < maximum ≤ 24000 Hz');
 if(Number(state.volume)<0||Number(state.volume)>1)throw new RangeError('Playback volume must be between 0 and 1');
 state.duration=clamp(Number(state.duration),1,60);state.contrast=clamp(Number(state.contrast),.25,3);state.gamma=clamp(Number(state.gamma),.3,3);state.gain=clamp(Number(state.gain),0,1);state.pitch=clamp(Number(state.pitch),-24,24);state.width=clamp(Number(state.width),0,2);state.orbit=clamp(Number(state.orbit),-100,100);
 if(!['spectral','vertical','rgb','contour','vo','music'].includes(state.mode))throw new RangeError('Unsupported sonification mode');
 if(!['linear','log','mel','bark'].includes(state.scale))throw new RangeError('Unsupported frequency scale');
 if(!['stereo','orbit','binaural'].includes(state.spatial))throw new RangeError('Unsupported spatial mode');
 return state;
}
async function renderAudio({imageData, width, height, options, sampleRate=48000, onProgress=()=>{}, yieldControl=()=>Promise.resolve()}){
 const state=createSonificationState(options); const cols=width, rows=height, data=imageData; const SR=sampleRate;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||!imageData||imageData.length!==width*height*4)throw new RangeError('Image data dimensions do not match RGBA buffer');
 if(!Number.isInteger(SR)||SR<8000||SR>192000)throw new RangeError('Unsupported render sample rate');
 if(!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>192000)throw new RangeError('Unsupported render sample rate');
 if(!Number.isInteger(SR)||SR<8000||SR>192000)throw new RangeError('Unsupported render sample rate');
 const duration=state.duration;
 const samples=Math.round(duration*SR);
 const L=new Float32Array(samples),R=new Float32Array(samples);
 const phase=new Float64Array(rows);
 const freqs=Array.from({length:rows},(_,y)=>Math.min(SR/2,freqMap(y,rows,state)*Math.pow(2,state.pitch/12)));
 const inc=freqs.map(f=>2*Math.PI*f/SR);
 const samplesPerColumn=Math.ceil(samples/cols);
 try{
  for(let x=0;x<cols;x++){
   const xNorm=x/(cols-1);
   const pan=state.spatial==='orbit'
    ? Math.sin(xNorm*Math.PI*2+state.orbit*Math.PI/100)
    : state.orbit/100;
   for(let local=0;local<samplesPerColumn;local++){
    const n=x*samplesPerColumn+local;
    if(n>=samples)break;
    let sum=0,left=0,right=0;
    for(let y=0;y<rows;y++){
     const p=(y*cols+x)*4;
     const r=data[p],g=data[p+1],b=data[p+2];
     let amp=luminance(r,g,b);
     amp=clamp((amp-.5)*state.contrast+.5,0,1);
     amp=Math.pow(amp,state.gamma);
     if(state.mode==='rgb')amp*=.4+.3*r/255+.3*g/255;
     if(state.mode==='vertical')amp*=.5+.5*(1-y/Math.max(1,rows-1));
     if(state.mode==='vo')amp*=.5+.5*Math.sin(2*Math.PI*xNorm);
     if(state.mode==='contour'){
      const yp=Math.max(0,y-1),yn=Math.min(rows-1,y+1);
      const p0=(yp*cols+x)*4,p1=(yn*cols+x)*4;
      const l0=luminance(data[p0],data[p0+1],data[p0+2]);
      const l1=luminance(data[p1],data[p1+1],data[p1+2]);
      amp=clamp(Math.abs(l1-l0)*4,0,1);
     }
     if(state.mode==='music')amp=Math.round(amp*4)/4;
     const value=amp*Math.sin(phase[y]);
     phase[y]+=inc[y];
     if(phase[y]>Math.PI*2)phase[y]-=Math.PI*2;
     sum+=value;
     left+=value*(1-pan)/2;
     right+=value*(1+pan)/2;
    }
    const mono=Math.tanh(sum/rows*2.7)*state.gain;
    if(state.spatial==='stereo'){
     const mid=(left+right)/(2*rows),side=(right-left)/(2*rows)*(state.width??1);
     L[n]=Math.tanh((mid-side*.5)*5)*state.gain;
     R[n]=Math.tanh((mid+side*.5)*5)*state.gain;
    }else{
     L[n]=mono; R[n]=mono;
    }
   }
   if(x%8===0){
    onProgress((x+1)/cols); await yieldControl();
   }
  }
  if(state.spatial==='binaural'){
   const delay=Math.round(Math.abs(state.orbit)/100*.00065*SR);
   const side=state.orbit>=0?R:L;
   if(delay>0){
    for(let i=side.length-1;i>=delay;i--)side[i]=side[i-delay];
    for(let i=0;i<delay;i++)side[i]=0;
   }
   const attenuation=1-Math.abs(state.orbit)/100*.35;
   for(let i=0;i<side.length;i++)side[i]*=attenuation;
  }
  let peak=0;
  for(let i=0;i<samples;i++)peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
  if(peak>1)for(let i=0;i<samples;i++){L[i]/=peak;R[i]/=peak;}
  return {left:L,right:R,sampleRate:SR};
 }catch(error){
  throw error;
 }
}
export function encodeWav(left,right,sampleRate=DEFAULT_SAMPLE_RATE){
 if(!left||!right||left.length!==right.length)throw new RangeError('Stereo PCM channels must have the same length');
 if(!Number.isInteger(sampleRate)||sampleRate<=0||sampleRate>192000)throw new RangeError('Invalid sample rate');
 const n=left.length,bytes=44+n*4;
 if(bytes-8>0xffffffff)throw new RangeError('WAV exceeds RIFF size limit');
 const buffer=new ArrayBuffer(bytes),view=new DataView(buffer);
 const write=(offset,value)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i))};
 write(0,'RIFF');view.setUint32(4,bytes-8,true);write(8,'WAVE');write(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*4,true);view.setUint16(32,4,true);view.setUint16(34,16,true);write(36,'data');view.setUint32(40,n*4,true);
 let offset=44;for(let i=0;i<n;i++)for(const sample of [left[i],right[i]]){const value=clamp(Number.isFinite(sample)?sample:0,-1,1);view.setInt16(offset,value<0?value*32768:value*32767,true);offset+=2}
 return buffer;
}
export function fftRadix2(real,imag){
 const n=real.length;if(n<2||(n&(n-1))!==0||imag.length!==n)throw new RangeError('FFT buffers must have equal power-of-two lengths');
 let j=0;for(let i=1;i<n;i++){let bit=n>>1;while(j&bit){j^=bit;bit>>=1;}j^=bit;if(i<j){let t=real[i];real[i]=real[j];real[j]=t;t=imag[i];imag[i]=imag[j];imag[j]=t;}}
 for(let len=2;len<=n;len<<=1){const angle=-2*Math.PI/len,stepR=Math.cos(angle),stepI=Math.sin(angle),half=len>>1;for(let base=0;base<n;base+=len){let wr=1,wi=0;for(let k=0;k<half;k++){const even=base+k,odd=even+half,vr=real[odd]*wr-imag[odd]*wi,vi=real[odd]*wi+imag[odd]*wr,ur=real[even],ui=imag[even];real[even]=ur+vr;imag[even]=ui+vi;real[odd]=ur-vr;imag[odd]=ui-vi;const nextR=wr*stepR-wi*stepI;wi=wr*stepI+wi*stepR;wr=nextR;}}}
 return {real,imag};
}
export function analyzeStft(left,right,fftSize,sampleRate=DEFAULT_SAMPLE_RATE){
 if(!left||!right||left.length!==right.length)throw new RangeError('Stereo PCM channels must have the same length');
 if(![256,1024,4096].includes(fftSize))throw new RangeError('Unsupported FFT size');
 if(!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>192000)throw new RangeError('Invalid STFT sample rate');
 const n=fftSize,hop=n>>2,frames=Math.max(1,Math.ceil(Math.max(1,left.length-n)/hop)+1),rows=n>>1,values=new Float32Array(rows*frames),real=new Float64Array(n),imag=new Float64Array(n);
 for(let frame=0;frame<frames;frame++){const start=frame*hop;for(let i=0;i<n;i++){const window=.5-.5*Math.cos(2*Math.PI*i/(n-1));real[i]=(left[start+i]||0)*window;imag[i]=0;}fftRadix2(real,imag);for(let bin=0;bin<rows;bin++)values[frame*rows+bin]=Math.log1p(Math.hypot(real[bin],imag[bin])/n);}
 return {N:n,hop,frames,rows,arr:values,sampleRate,nyquist:sampleRate/2};
}

const api={freqMap,renderAudio,encodeWav,fftRadix2,analyzeStft,createSonificationState,DEFAULT_SAMPLE_RATE};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof globalThis!=='undefined')globalThis.SoundTofDSP=api;
