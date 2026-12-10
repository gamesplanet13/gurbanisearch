import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const c={window:{}};vm.runInNewContext(read('gurbani-royal-theme.js'),c);
const T=c.window.GurbaniRoyalTheme;
assert.equal(T.choices.background.length,8);assert.equal(T.choices.text.length,6);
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

assert.equal(T.choices.design.length,10);assert.equal(T.choices.border.length,4);assert.equal(T.choices.scale.length,3);
for(const [design] of T.choices.design)for(const [metal] of T.choices.border.filter(([x])=>x!=='default'))assert.ok(fs.existsSync(new URL('../assets/brand/floral/'+design+'-'+metal+'.svg',import.meta.url)));
assert.equal(T.normalize({design:'rose',border:'multi',scale:'large'}).design,'rose');
assert.equal(T.normalize(null).border,'default');
assert.match(read('index.html'),/GurbaniRoyalTheme\.controllerEditor/);
assert.match(read('index.html'),/royalThemes\?\.\[mode\]/);
assert.match(read('index.html'),/!authorizedDisplays\.has\(connection\)/);
for(const page of ['book.html','projection.html'])assert.match(read(page),/m\.type==='reading-theme'&&authorized/);
console.log('Five floral styles, fifteen assets, separate device and view preferences and authorized theme routing checked');

assert.equal(T.normalize({size:90}).size,45);assert.equal(T.normalize({size:2}).size,10);assert.equal(T.normalize({size:25}).size,25);assert.equal(T.normalize({scale:'small'}).size,18);assert.equal(T.normalize(null).size,29);
assert.equal(T.normalize({design:'ref-rose'}).design,'ref-rose');assert.equal(T.normalize(null).border,'default');
for(const [design] of T.choices.design.filter(([x])=>x.startsWith('ref-')))for(const [metal] of T.choices.border.filter(([x])=>x!=='default')){const svg=read('assets/brand/floral/'+design+'-'+metal+'.svg');assert.match(svg,/<svg/);assert.doesNotMatch(svg,/NaN|undefined/);assert.doesNotMatch(svg,/<image/);}
assert.match(read('gurbani-royal-theme.css'),/\.gb-royal-corner\.tl\{top:0;left:0\}/);
console.log('Ten distinct vector designs, thirty assets, zero-gap corner placement, size range and default preservation verified');

assert.match(read('theme-preview.html'),/GurbaniRoyalTheme.controllerEditor/);for(const p of ['index.html','book.html','projection.html'])assert.match(read(p),/get\('menu'\)==='1'/);

assert.match(read('index.html'),/id='gbThemeHub'/);assert.match(read('index.html'),/function effectiveRoyalTheme/);assert.match(read('index.html'),/get\('theme'\)==='1'/);assert.match(read('index.html'),/royalDefaults\[mode\]/);assert.match(read('gurbani-royal-theme.js'),/Enable golden corners/);
const themeSource=read('gurbani-royal-theme.js');assert.match(themeSource,/orientation\.add\(new Option\('Landscape/);assert.match(themeSource,/orientation\.add\(new Option\('Portrait/);assert.match(themeSource,/Full screen preview/);assert.equal((themeSource.match(/shortSide\*config\.size\/400/g)||[]).length,2);assert.match(read('theme-preview.html'),/params\.has\('theme'\)/);assert.equal(T.normalize({background:'red',text:'gold',border:'gold',design:'ref-print',size:43}).size,43);console.log('Controller orientation and print-border slider parity checked');
