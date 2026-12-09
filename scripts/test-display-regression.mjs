import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=new URL('../',import.meta.url);
const read=p=>fs.readFileSync(new URL(p,root),'utf8');
const layout={window:{}};
vm.runInNewContext(read('gurbani-layout.js'),layout);
const defaults=layout.window.GurbaniLayout.defaultLanguages;
assert.equal(defaults.sg,true);
for(const key of ['mp','mh','me'])assert.equal(defaults[key],false);
const poh=read('gurbani-poh-view.js');
const fn=poh.slice(poh.indexOf('  function sceneFor(event)'),poh.indexOf('  function create(container'));
const artwork=poh.slice(poh.indexOf('  const approvedArtwork'),poh.indexOf('  // Percent bounds'));
const scene=vm.runInNewContext(artwork+fn+'sceneFor');
assert.equal(scene({id:'poster2026-1212-17',occasionPa:'ਰੈਣ ਸਬਾਈ'}),'rain-sabai');
assert.equal(scene({id:'poster2026-1220-25',occasionPa:'ਅੰਮ੍ਰਿਤ ਵੇਲਾ'}),'amrit-vela');
assert.equal(scene({id:'poster2026-1225-31',occasionPa:'ਅੰਮ੍ਰਿਤ ਵੇਲਾ'}),'kalgidhar-sahib');
assert.equal(scene({occasionPa:'ਰੈਣਿ ਸਬਾਈ'}),'rain-sabai');
assert.equal(scene({titleEn:'Rain Sabai'}),'rain-sabai');
assert.match(poh,/ਅਕਾਲ ਜੀ ਸਹਾਇ/);
for(const page of ['book.html','projection.html']){
 assert.match(read(page),/const viewLocked=false/);
 assert.match(read(page),/GurbaniDisplayAutoAccept/);
}
assert.match(read('gurbani-pairing-approval.js'),/read\(key, true\)/);
assert.match(read('index.html'),/sendOneDeviceSettings\(key,restore\)/);
console.log('Display regression checks passed');
