/* Games Planet Gurbani — offline app shell. Search corpus stored in IndexedDB by Controller. */
const VERSION='gurbani-shell-2026-12-09-display-pairing-v1';
const CORE=[
 './assets/brand/approved/apps/controller.png','./assets/brand/approved/apps/projection.png','./assets/brand/approved/apps/book.png','./assets/brand/approved/apps/camera.png','./assets/brand/approved/apps/searcher.png','./assets/brand/approved/apps/sangat.png','./assets/brand/approved/apps/obs.png','./assets/brand/approved/apps/monitor.png','./assets/brand/approved/functions/add.png','./assets/brand/approved/functions/ardas.png','./assets/brand/approved/functions/audio.png','./assets/brand/approved/functions/back.png','./assets/brand/approved/functions/book.png','./assets/brand/approved/functions/calendar.png','./assets/brand/approved/functions/camera.png','./assets/brand/approved/functions/connect.png','./assets/brand/approved/functions/customize.png','./assets/brand/approved/functions/dasam.png','./assets/brand/approved/functions/database.png','./assets/brand/approved/functions/download.png','./assets/brand/approved/functions/edit.png','./assets/brand/approved/functions/exit.png','./assets/brand/approved/functions/font.png','./assets/brand/approved/functions/foursahibzaade.png','./assets/brand/approved/functions/fullscreen.png','./assets/brand/approved/functions/granth.png','./assets/brand/approved/functions/history.png','./assets/brand/approved/functions/home.png','./assets/brand/approved/functions/info.png','./assets/brand/approved/functions/keyboard.png','./assets/brand/approved/functions/layout.png','./assets/brand/approved/functions/moolmantar.png','./assets/brand/approved/functions/more.png','./assets/brand/approved/functions/move.png','./assets/brand/approved/functions/next.png','./assets/brand/approved/functions/nitnem.png','./assets/brand/approved/functions/obs.png','./assets/brand/approved/functions/panjpyare.png','./assets/brand/approved/functions/play.png','./assets/brand/approved/functions/projection.png','./assets/brand/approved/functions/record.png','./assets/brand/approved/functions/refresh.png','./assets/brand/approved/functions/remove.png','./assets/brand/approved/functions/salokmahalla9.png','./assets/brand/approved/functions/save.png','./assets/brand/approved/functions/screen.png','./assets/brand/approved/functions/search.png','./assets/brand/approved/functions/settings.png','./assets/brand/approved/functions/star.png','./assets/brand/approved/functions/stop.png','./assets/brand/approved/functions/sync.png','./assets/brand/approved/functions/tenpatshahian.png','./assets/brand/approved/functions/update.png','./assets/brand/approved/functions/users.png','./assets/brand/approved/functions/visibility.png','./assets/brand/approved/functions/wifi.png',
 './gurbani-kirtan-match.js',
 './assets/brand/obs.svg','./assets/brand/monitor.svg',
 './assets/brand/functions/search.svg','./assets/brand/functions/menu.svg','./assets/brand/functions/back.svg','./assets/brand/functions/next.svg','./assets/brand/functions/connect.svg','./assets/brand/functions/stop.svg','./assets/brand/functions/close.svg','./assets/brand/functions/refresh.svg','./assets/brand/functions/camera.svg','./assets/brand/functions/book.svg','./assets/brand/functions/screen.svg','./assets/brand/functions/history.svg','./assets/brand/functions/download.svg','./assets/brand/functions/settings.svg','./assets/brand/functions/record.svg','./assets/brand/functions/image.svg','./assets/brand/functions/star.svg','./assets/brand/functions/play.svg','./assets/brand/functions/copy.svg','./assets/brand/functions/swap.svg','./assets/brand/functions/default.svg','./assets/brand/functions/calendar.svg','./assets/brand/functions/fullscreen.svg','./assets/brand/functions/update.svg','./assets/brand/functions/users.svg','./assets/brand/functions/keyboard.svg','./assets/brand/functions/power.svg','./assets/brand/functions/save.svg','./assets/brand/functions/exit.svg','./assets/brand/functions/check.svg','./assets/brand/functions/link.svg','./assets/brand/functions/layout.svg','./assets/brand/functions/wifi.svg','./assets/brand/functions/font.svg','./assets/brand/functions/trash.svg',
 './gurbani-brand.css','./gurbani-brand.js','./assets/brand/controller.svg','./assets/brand/projection.svg','./assets/brand/book.svg','./assets/brand/camera.svg','./assets/brand/searcher.svg','./assets/brand/sangat.svg',
 './','./index.html','./gurbani-pairing-approval.js','./gurbani-display-menu.js','./gurbani-display-menu.css','./gurbani-poh-view.js','./searcher.html','./sangat.html','./sangat.js','./sangat-control.js','./gurbani-searcher.css','./gurbani-searcher-sync.js','./projection.html','./book.html','./obs.html','./camera.html',
 './gurbani-display-reading.js','./monitor.html','./vendor/html2canvas-1.4.1.min.js','./vendor/fflate-0.8.2.min.js','./gurbani-desktop-preview.js','./gurbani-desktop-fullscreen.js','./gurbani-screen-preview.js','./gurbani-waheguru-wide.js','./gurbani-updates.js','./gurbani-camera.js','./gurbani-layout.js','./gurbani-book-motion.js','./gurbani-peer-manager.js','./gurbani-nearby.js','./peerjs-1.5.5.min.js',
 './data/banis/anand-six.json','./data/banis/sukhmani-sahib.json',
 './data/anand-ending-salok.json','./assets/sahibzaade-family.webp',
 './assets/searcher/ang.png','./assets/searcher/favorites.png','./assets/searcher/history.png','./assets/searcher/initials.png','./assets/searcher/brand.svg','./assets/searcher/next-off.png','./assets/searcher/next.png','./assets/searcher/previous.png','./assets/searcher/search-mode.png','./assets/searcher/search.png','./assets/searcher/settings.png','./assets/searcher/waheguru.png','./assets/searcher/word.png',
 './assets/poh/programs-2026.json','./assets/poh/gurdwara.webp','./assets/poh/home.webp','./assets/poh/amrit-vela.webp','./assets/poh/kalgidhar-sahib.webp','./assets/poh/rain-sabai.webp',
 './assets/splash-portrait.svg','./assets/splash-landscape.svg'
];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(VERSION);
  await Promise.allSettled(CORE.map(async path=>{
   try{const response=await fetch(path,{cache:'reload'});if(response.ok)await cache.put(path,response)}catch(_){}
  }));
  if(!(await cache.match('./index.html')))throw Error('Controller shell could not be cached');
  await self.skipWaiting()
 })())
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('gurbani-shell-')&&k!==VERSION).map(k=>caches.delete(k)));
  await self.clients.claim()
 })())
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 const scopePath=new URL('./',self.location.href).pathname;
 if(!url.pathname.startsWith(scopePath))return;
 // Corpus chunks are verified and stored in IndexedDB; do not duplicate them in Cache Storage.
 if(url.pathname.startsWith(scopePath+'data/offline-packs/'))return;
 event.respondWith((async()=>{
  const cache=await caches.open(VERSION);
  const cached=await cache.match(request,{ignoreSearch:true});
  const abort=cached?new AbortController():null;
  const timer=abort?setTimeout(()=>abort.abort(),3000):null;
  try{
   const response=await fetch(request,abort?{signal:abort.signal}:undefined);
   if(response.status>=500&&cached)return cached;
   if(response.ok&&response.type==='basic')await cache.put(request,response.clone()).catch(()=>{});
   return response
  }catch(error){
   if(cached)return cached;
   throw error
  }finally{if(timer!==null)clearTimeout(timer)}
 })())
});
