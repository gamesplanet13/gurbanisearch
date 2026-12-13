import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {transform} from 'esbuild';
const root=new URL('../',import.meta.url),read=p=>fs.readFileSync(new URL(p,root),'utf8');
const load=(p,extra={})=>{const c={window:{},...extra};vm.runInNewContext(read(p),c);return c.window};
const json=x=>JSON.parse(JSON.stringify(x));
const P=load('gurbani-poh-view.js',{URL,URLSearchParams,location:{search:''},document:{baseURI:'https://example.test/book.html'},localStorage:{getItem:()=>null}}).GurbaniPohView;
const events=JSON.parse(read('assets/poh/programs-2026.json'));
const expected={0:'home',1:'home',2:'gurdwara',3:'home',4:'home',5:'home',6:'home',7:'gurdwara',8:'home',9:'home',10:'home',11:'home',12:'home',13:'home',14:'home',15:'home',16:'home',17:'gurdwara',18:'home',19:'gurdwara',20:'gurdwara',21:'home',22:'home',23:'home',25:'amrit-vela',26:'home',27:'home',28:'gurdwara',29:'home',30:'home',31:'kalgidhar-sahib',32:'home',33:'home',34:'home',35:'home',36:'home',37:'home',38:'gurdwara',39:'gurdwara',40:'gurdwara',41:'gurdwara',42:'gurdwara',43:'gurdwara'};
assert.equal(events.length,44);
assert.equal(new Set(events.map(e=>e.id)).size,events.length);
for(const event of events){
 const index=Number(event.id.split('-').at(-1));
 const start=P.clock(event.date,event.time);
 assert.ok(Number.isFinite(start),event.id);
 assert.equal(P.isUpcoming(event,start),false,event.id+' already started');
 assert.equal(P.isUpcoming(event,start-1),!event.noProgram,event.id+' upcoming');
 if(!event.noProgram){assert.equal(P.sceneFor(event),expected[index],event.id+' artwork');assert.ok(fs.existsSync(new URL('assets/poh/'+P.sceneFor(event)+'.webp',root)));}
}
assert.equal(P.sceneFor({occasionPa:'ਰੈਣਿ ਸਬਾਈ',titleEn:'Amrit Vela'}),'home');
assert.equal(P.sceneFor({occasionEn:'Rein Sabai',address:'Gurdwara Kalgidhar Sahib'}),'gurdwara');
assert.equal(P.sceneFor({titleEn:'At home',address:'near Gurdwara Kalgidhar Sahib'}),'home');
const state={only:false,layout:'normal',enabled:true,publicEnabled:false,override:null,projection:true,busy:false,splitAllowed:true};
assert.equal(P.canShowPamphlet(state),true);
assert.equal(P.canShowPamphlet({...state,busy:true}),false);
assert.equal(P.canShowPamphlet({...state,only:true,override:false}),false);
assert.equal(P.canShowPamphlet({...state,only:true,projection:false}),false);
assert.equal(P.canShowPamphlet({...state,layout:'left',busy:true}),true);
assert.equal(P.canShowPamphlet({...state,layout:'left',splitAllowed:false}),false);
assert.equal(P.canShowPamphlet({...state,enabled:false}),false);
const L=load('gurbani-layout.js').GurbaniLayout;
const R=load('gurbani-display-reading.js').GurbaniDisplayReading;
const sample={mode:'shabad',verse:'ੴ',bookLines:['ੴ','ਸਤਿ ਨਾਮੁ'],lineData:[{scripts:{gurmukhi:'ੴ'}},{ang:1,scripts:{gurmukhi:'ਸਤਿ ਨਾਮੁ'},meanings:{punjabi:'ਅਰਥ'}}],obsData:{sg:'ੴ',mp:'ਅਰਥ',mh:'Hindi',me:'English'}};
assert.equal(R.isGurbani(sample),true);assert.equal(R.isGurbani({mode:'waheguru',verse:'ਵਾਹਿਗੁਰੂ'}),false);assert.equal(R.lineAt(sample,1).verse,'ਸਤਿ ਨਾਮੁ');assert.equal(R.lineAt(sample,99),null);
const choices=L.languageContent(sample,{sg:true,mp:false,mh:false,me:false,sh:false,se:false});
assert.equal(choices.verse,'ੴ');assert.equal(choices.meanings.punjabi,'');assert.equal(L.languageContent(sample,{sg:true,mp:true}).meanings.punjabi,'ਅਰਥ');
assert.deepEqual(json(L.languagePatch({sg:true,mp:false,me:'yes',bad:true})),{sg:true,mp:false});
const selection={id:'a'.repeat(24),time:10};
assert.equal(L.compareSelections(selection,null),1);assert.equal(L.compareSelections(selection,{time:2}),1);assert.equal(L.compareSelections(selection,selection),0);
let received=[];const a={open:true,send:m=>received.push(m)},b={open:true,send:m=>received.push(m)};
L.relaySelection(new Map([[a,'one'],[b,'two']]),a,selection,sample);assert.equal(received.length,1);assert.equal(received[0].token,'two');
let constraints,stopped=0;const stream={getTracks:()=>[{stop:()=>stopped++}]};
const C=load('gurbani-camera.js',{navigator:{mediaDevices:{enumerateDevices:async()=>[{kind:'audioinput',deviceId:'a'},{kind:'videoinput',deviceId:'rear',label:''}],getUserMedia:async x=>{constraints=x;return stream;}}}}).GurbaniCamera;
assert.deepEqual(json(await C.devices()),[{id:'rear',name:'Camera 1'}]);assert.equal(await C.start('rear'),stream);assert.equal(constraints.video.deviceId.exact,'rear');assert.equal(constraints.audio,false);C.stop(stream);assert.equal(stopped,1);
const video={style:{}};C.frame(video,{zoom:99,x:-5,y:110,fit:'cover'});assert.equal(video.style.transform,'scale(4)');assert.equal(video.style.objectPosition,'0% 100%');C.frame(video,null);assert.equal(video.style.transform,'scale(1)');
const sync=load('gurbani-searcher-sync.js',{setTimeout:()=>0}).GurbaniSearcherSync;
const packets=[],listeners={};const link={open:true,peer:'gurbani-control-v1-12345',metadata:{type:'gurbani-searcher-sync-v1'},on:(k,fn)=>listeners[k]=fn,send:m=>packets.push(m),close:()=>{link.open=false;}};
const S=sync({isSearcher:false,peer:()=>null,savedCode:'',identity:'',saveCode:()=>{},approve:()=>true,status:()=>{},receive:x=>received.push(x),current:()=>null});
assert.equal(S.accept(link),true);listeners.data({type:'searcher-sync-request',identity:'b'.repeat(24)});assert.equal(packets[0].type,'searcher-sync-accepted');assert.equal(S.send(sample),true);assert.equal(packets.at(-1).content.verse,'ੴ');listeners.data({type:'searcher-sync-shabad',content:sample});assert.equal(received.at(-1).verse,'ੴ');S.disconnect();assert.equal(S.send(sample),false);
const pages=['index.html','searcher.html','book.html','projection.html','camera.html','sangat.html','monitor.html','obs.html'];
const deps=new Set();
for(const page of pages){
 const html=read(page);
 for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  const src=match[1].match(/\bsrc="([^"?]+)(?:\?[^"]*)?"/);
  if(src){if(/^[\w.-]+\.js$/.test(src[1]))deps.add(src[1]);}
  else await transform(match[2],{loader:'js',target:'chrome66',sourcefile:page});
 }
}
for(const dep of deps)await transform(read(dep),{loader:'js',target:'chrome66',sourcefile:dep});
assert.match(read('sangat.js'),/defaults=\{sg:true,sh:false,se:false,mp:false,mh:false,me:false/);
assert.match(read('index.html'),/function pohAllowed\(key\).*pohEnabled/);
assert.match(read('book.html'),/const viewLocked=false/);assert.match(read('projection.html'),/const viewLocked=false/);
console.log('44 schedule entries, artwork, time boundaries, display-mode rules, Gurbani rendering, selection relay, mocked camera and Searcher link, and all page script syntax checked');

assert.match(read('index.html'),/if\(!isSearcher\)\{\s*\$\('menuDatabaseHost'\)\.append/);
assert.match(read('index.html'),/offlineTools\.append\(\.\.\.Array\.from\(databasePanel\.children\)/);
assert.match(read('projection.html'),/slide\.languages=\{sg:true,sh:false,se:false,mp:false,mh:false,me:false/);
console.log('Searcher offline library preservation and projection default-language checks passed');
