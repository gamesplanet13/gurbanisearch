import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const c={window:{}};vm.runInNewContext(read('gurbani-royal-theme.js'),c);
const T=c.window.GurbaniRoyalTheme;
assert.equal(T.choices.background.length,7);assert.equal(T.choices.text.length,5);
assert.equal(T.normalize({background:'blue',text:'silver',border:'gold',font:'sant'}).font,'sant');
assert.equal(T.normalize({background:'bogus',text:'bad'}).background,'default');
for(const p of ['book.html','projection.html']){const html=read(p);assert.match(html,/GurbaniRoyalTheme\.install/);assert.match(html,/royalTheme\?\.sync\(mode\)/);}
assert.match(read('gurbani-brand.js'),/gb-splash-onkar','pa','ੴ'/);
assert.equal(fs.readFileSync(new URL('../assets/fonts/SantLipi-VF.woff2',import.meta.url)).subarray(0,4).toString(),'wOF2');
assert.match(read('assets/fonts/SantLipi-LICENSE.txt'),/SIL OPEN FONT LICENSE/);
console.log('Royal theme options, default restoration, Unicode splash and offline font verified');

assert.equal(T.normalize({font:'tiro'}).font,'tiro');
assert.equal(T.choices.font.length,3);
assert.ok(fs.existsSync(new URL('../assets/fonts/TiroGurmukhi-Regular.ttf',import.meta.url)));
assert.match(read('assets/fonts/TiroGurmukhi-OFL.txt'),/SIL OPEN FONT LICENSE/);
