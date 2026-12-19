import fs from 'node:fs';
fs.mkdirSync('android/app/src/main/assets',{recursive:true});
fs.copyFileSync('dist/SoundTof-Standalone.html','android/app/src/main/assets/SoundTof-Standalone.html');
console.log('Android WebView asset synchronized.');
