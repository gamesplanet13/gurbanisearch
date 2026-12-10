import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=fileURLToPath(new URL('../',import.meta.url));
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  const path=resolve(root,'.'+decodeURIComponent(url.pathname));
  if(!path.startsWith(root))throw Error('invalid path');
  const body=await readFile(path);
  res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(body);
 }catch(_){res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const content={mode:'shabad',verse:'ਸਤਿ ਨਾਮੁ',activeIndex:0,ang:1,bookLines:['ਸਤਿ ਨਾਮੁ','ਕਰਤਾ ਪੁਰਖੁ'],scripts:{gurmukhi:'ਸਤਿ ਨਾਮੁ'},meanings:{punjabi:'TEST ARTH'},obsData:{sg:'ਸਤਿ ਨਾਮੁ',mp:'TEST ARTH'},lineData:[{ang:1,scripts:{gurmukhi:'ਸਤਿ ਨਾਮੁ'},meanings:{punjabi:'TEST ARTH'}},{ang:1,scripts:{gurmukhi:'ਕਰਤਾ ਪੁਰਖੁ'}}]};
const schedule=await readFile(resolve(root,'assets/poh/programs-2026.json'),'utf8');
const peerStub=`window.Peer=class Peer {
 constructor(id){this.id=id||'test-peer';this.open=false;this.handlers={};setTimeout(()=>{this.open=true;this.emit('open',this.id)},20)}
 on(name,fn){(this.handlers[name]??=[]).push(fn);return this}
 emit(name,value){for(const fn of this.handlers[name]||[])fn(value)}
 connect(id,opts){return {peer:id,metadata:opts?.metadata,open:false,on(){return this},send(){},close(){this.open=false}}}
 destroy(){this.destroyed=true;this.open=false}
 reconnect(){this.disconnected=false;this.open=true;this.emit('open',this.id)}
};`;
const failures=[];
try{
 for(const [width,height] of [[390,844],[844,390]]){
  for(const role of ['controller','searcher','book','projection','camera','sangat']){
   const context=await browser.newContext({viewport:{width,height},permissions:['camera'],serviceWorkers:'block'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const url=route.request().url();
    if(url.includes('/peerjs-1.5.5.min.js'))return route.fulfill({contentType:'application/javascript',body:peerStub});
    if(url.endsWith('/poh-samagam/programs-2026.js'))return route.fulfill({contentType:'application/javascript',body:'window.POH_INITIAL_PROGRAMS = '+schedule.trim().replace(/\]$/,'\n]')+';'});
    if(url.startsWith(base+'/'))return route.continue();
    return route.abort();
   });
   await page.addInitScript(({content})=>{
    localStorage.setItem('gb-offline-autodownload-paused','yes');
    localStorage.setItem('gb-book-slide',JSON.stringify({content}));
    localStorage.setItem('gb-projection-slide',JSON.stringify({content,settings:{verseSize:64,meaningSize:28,clock:false}}));
    localStorage.setItem('gb-book-await-selection','false');
    localStorage.setItem('gb-projection-await-selection','false');
    localStorage.setItem('gb-sangat-last-live-v1',JSON.stringify({revision:1,content}));
    Date.now=()=>Date.parse('2026-12-10T13:39:00+05:30');
   },{content});
   try{
    const file=role==='controller'?'index.html':role+'.html';
    await page.goto(base+'/'+file,{waitUntil:'domcontentloaded'});
    if(role==='searcher')await page.waitForURL(/view=searcher/);
    await page.waitForFunction(()=>typeof window.gbPopupBack==='function');
    const artwork=page.locator('.gb-approved-welcome > img');
    await artwork.waitFor({state:'visible'});
    const orientation=width>height?'landscape':'portrait';
    const imageName=(role==='book'?'granth_view':role)+'_'+orientation+'.png';
    assert.equal(await artwork.getAttribute('src'),base+'/assets/brand/welcome/'+imageName);
    await artwork.evaluate(img=>img.decode());
    assert.deepEqual(await artwork.evaluate(img=>[img.naturalWidth,img.naturalHeight]),width>height?[1920,1080]:[1080,1920]);
    await page.locator('.gb-app-splash').waitFor({state:'hidden'});
    if(await page.locator('#gbRespectContinue').isVisible())await page.locator('#gbRespectContinue').click();
    if(role==='controller'){
     await page.locator('#menuButton').click();assert.ok(await page.locator('#functionsMenu').isVisible());
     await page.locator('#gbBrowserReceiver summary').evaluate(el=>el.parentElement.open=true);
     assert.match(await page.locator('#gbReceiverUrl').inputValue(),/projection\.html\?controller=\d{5}$/);
     await page.locator('#gbReceiverView').selectOption('book');
     assert.match(await page.locator('#gbReceiverUrl').inputValue(),/book\.html\?controller=\d{5}$/);
     await page.locator('#gbThemeHub summary').first().click();
     await page.locator('#gbThemeHubEditor button').filter({hasText:'Enable golden corners'}).click();
     assert.equal(await page.locator('#gbThemeHubEditor-border').inputValue(),'gold');
     assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('gb-royal-defaults-v1')).book.border),'gold');
     assert.equal(await page.evaluate(()=>window.gbPopupBack()),true);
     await page.locator('#historyToggle').click();assert.ok(await page.locator('#historyCard').isVisible());assert.equal(await page.evaluate(()=>window.gbPopupBack()),true);
    }else if(role==='searcher'){
     assert.ok(await page.locator('#searcherToolbar').isVisible());
     await page.locator('#searcherPreferences').click();
     await page.locator('#searcherLibrary').click();
     assert.ok(await page.locator('#offlineToolsDetails').isVisible());assert.ok(await page.locator('#offlineDownload').isVisible());
     await page.locator('#searcherSearchOptions summary').click();
     assert.ok(await page.locator('.gb-search-mode-popup').isVisible());
     const r=await page.locator('.gb-search-mode-popup').boundingBox();assert.ok(r.x>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+1);
     assert.equal(await page.evaluate(()=>window.gbPopupBack()),true);
    }else if(role==='book'||role==='projection'){
     const menu=role==='book'?'#panel':'#setup';
     await page.locator('#menuButton').click();assert.ok(await page.locator(menu).isVisible());
     const mode=page.locator(menu+' select:has(option[value="book"]):has(option[value="projection"])').first();
     for(const view of ['book','projection']){
      await mode.evaluate((el,view)=>{el.value=view;el.dispatchEvent(new Event('change'));},view);
      await page.locator('#gbRoyalTheme summary').evaluate(el=>{el.parentElement.open=true});
      await page.locator('#gbRoyalTheme button').filter({hasText:'Enable golden corners'}).evaluate(el=>el.click());
      assert.equal(await page.locator('#gbRoyal-border').inputValue(),'gold');
      await page.locator('.gb-royal-frame').waitFor({state:'visible'});
      const rect=await page.locator('.gb-royal-frame').boundingBox();assert.ok(Math.abs(rect.x)<1&&Math.abs(rect.y)<1&&Math.abs(rect.width-width)<1&&Math.abs(rect.height-height)<1);
      assert.ok((await page.locator('.gb-royal-frame .tl').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('ref-rose-gold.svg'));
     }
     await mode.evaluate(el=>{el.value='projection';el.dispatchEvent(new Event('change'));});
     const only=page.locator(menu+' label').filter({hasText:'Pamphlet only'}).locator('input').first();
     await only.evaluate(el=>{el.checked=true;el.dispatchEvent(new Event('change'));});
     await page.locator('.gb-poh-pamphlet').waitFor({state:'visible'});
     await page.waitForFunction(()=>document.querySelector('.gb-poh-art')?.naturalWidth>0);
     assert.match(await page.locator('.gb-poh-art').getAttribute('src'),/home\.webp$/);
     await mode.evaluate(el=>{el.value='book';el.dispatchEvent(new Event('change'));});
     assert.equal(await page.locator('.gb-poh-pamphlet').isVisible(),false);
     assert.equal(await page.evaluate(()=>window.gbPopupBack()),true);
    }else if(role==='sangat'){
     assert.match(await page.locator('#lines').innerText(),/ਸਤਿ ਨਾਮੁ/);
     assert.doesNotMatch(await page.locator('#lines').innerText(),/TEST ARTH/);
     await page.locator('#sangatMenuButton').click();assert.ok(await page.locator('#sangatSettings').isVisible());assert.equal(await page.evaluate(()=>window.gbPopupBack()),true);
    }else if(role==='camera'){
     await page.locator('#startCamera').click();await page.waitForFunction(()=>!!document.querySelector('#preview')?.srcObject);
     await page.locator('#stopCamera').click();assert.equal(await page.evaluate(()=>!!document.querySelector('#preview').srcObject),false);
    }
    assert.deepEqual(errors,[]);
    console.log(role+' '+width+'x'+height+' passed');
   }catch(e){failures.push(role+' '+width+'x'+height+': '+e.message+' | page errors: '+errors.join('; '));}
   finally{await context.close();}
  }
 }
}finally{await browser.close();server.close();}
assert.deepEqual(failures,[]);
