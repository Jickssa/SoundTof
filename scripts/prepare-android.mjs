import fs from 'node:fs';
import path from 'node:path';
fs.mkdirSync('android/app/src/main/assets',{recursive:true});
for (const name of ['SoundTof-Standalone.html','SoundTof-DSP.js']) {
  const source=path.join('dist',name);
  if (!fs.existsSync(source)) throw new Error('Missing generated asset: '+source);
  fs.copyFileSync(source,path.join('android/app/src/main/assets',name));
}
console.log('Android WebView HTML and DSP runtime synchronized.');
