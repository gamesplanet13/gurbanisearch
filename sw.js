/* Games Planet Gurbani — offline app shell. Search corpus stored in IndexedDB by Controller. */
const VERSION='gurbani-shell-20261280-text-edition';
const CORE=[
 './gurbani-controller-group.js',
 './assets/brand/welcome/controller_portrait.png','./assets/brand/welcome/controller_landscape.png','./assets/brand/welcome/searcher_portrait.png','./assets/brand/welcome/searcher_landscape.png','./assets/brand/welcome/granth_view_portrait.png','./assets/brand/welcome/granth_view_landscape.png','./assets/brand/welcome/projection_portrait.png','./assets/brand/welcome/projection_landscape.png','./assets/brand/welcome/camera_portrait.png','./assets/brand/welcome/camera_landscape.png','./assets/brand/welcome/sangat_portrait.png','./assets/brand/welcome/sangat_landscape.png',
 './gurbani-controller-compact.css',
 './theme-preview.html',
 './assets/brand/floral/ref-vine-gold.svg','./assets/brand/floral/ref-vine-silver.svg','./assets/brand/floral/ref-vine-multi.svg','./assets/brand/floral/ref-rose-gold.svg','./assets/brand/floral/ref-rose-silver.svg','./assets/brand/floral/ref-rose-multi.svg','./assets/brand/floral/ref-scroll-gold.svg','./assets/brand/floral/ref-scroll-silver.svg','./assets/brand/floral/ref-scroll-multi.svg','./assets/brand/floral/ref-colour-gold.svg','./assets/brand/floral/ref-colour-silver.svg','./assets/brand/floral/ref-colour-multi.svg','./assets/brand/floral/ref-print-gold.svg','./assets/brand/floral/ref-print-silver.svg','./assets/brand/floral/ref-print-multi.svg',
 './assets/brand/floral/vine-gold.svg','./assets/brand/floral/vine-silver.svg','./assets/brand/floral/vine-multi.svg','./assets/brand/floral/rose-gold.svg','./assets/brand/floral/rose-silver.svg','./assets/brand/floral/rose-multi.svg','./assets/brand/floral/scroll-gold.svg','./assets/brand/floral/scroll-silver.svg','./assets/brand/floral/scroll-multi.svg','./assets/brand/floral/colour-gold.svg','./assets/brand/floral/colour-silver.svg','./assets/brand/floral/colour-multi.svg','./assets/brand/floral/print-gold.svg','./assets/brand/floral/print-silver.svg','./assets/brand/floral/print-multi.svg',
 './assets/fonts/TiroGurmukhi-Regular.ttf',
 './gurbani-royal-theme.js','./gurbani-royal-theme.css','./assets/brand/royal-corner.svg','./assets/fonts/SantLipi-VF.woff2',
 './gurbani-popup.js',
 './assets/brand/app-icons/controller.png','./assets/brand/app-icons/book.png','./assets/brand/app-icons/projection.png','./assets/brand/app-icons/camera.png','./assets/brand/app-icons/searcher.png','./assets/brand/app-icons/sangat.png',
 './assets/brand/obs.svg','./assets/brand/monitor.svg',
 './assets/brand/functions/search.svg','./assets/brand/functions/menu.svg','./assets/brand/functions/back.svg','./assets/brand/functions/next.svg','./assets/brand/functions/connect.svg','./assets/brand/functions/stop.svg','./assets/brand/functions/close.svg','./assets/brand/functions/refresh.svg','./assets/brand/functions/camera.svg','./assets/brand/functions/book.svg','./assets/brand/functions/screen.svg','./assets/brand/functions/history.svg','./assets/brand/functions/download.svg','./assets/brand/functions/settings.svg','./assets/brand/functions/record.svg','./assets/brand/functions/image.svg','./assets/brand/functions/star.svg','./assets/brand/functions/play.svg','./assets/brand/functions/copy.svg','./assets/brand/functions/swap.svg','./assets/brand/functions/default.svg','./assets/brand/functions/calendar.svg','./assets/brand/functions/fullscreen.svg','./assets/brand/functions/update.svg','./assets/brand/functions/users.svg','./assets/brand/functions/keyboard.svg','./assets/brand/functions/power.svg','./assets/brand/functions/save.svg','./assets/brand/functions/exit.svg','./assets/brand/functions/check.svg','./assets/brand/functions/link.svg','./assets/brand/functions/layout.svg','./assets/brand/functions/wifi.svg','./assets/brand/functions/font.svg','./assets/brand/functions/trash.svg',
 './gurbani-brand.css','./gurbani-brand.js','./assets/brand/controller.svg','./assets/brand/projection.svg','./assets/brand/book.svg','./assets/brand/camera.svg','./assets/brand/searcher.svg','./assets/brand/sangat.svg',
 './','./index.html','./gurbani-display-menu.js','./gurbani-display-menu.css','./gurbani-poh-view.js','./searcher.html','./sangat.html','./sangat.js','./sangat-control.js','./gurbani-searcher.css','./gurbani-searcher-sync.js','./projection.html','./book.html','./obs.html','./camera.html',
 './gurbani-display-reading.js','./monitor.html','./vendor/html2canvas-1.4.1.min.js','./vendor/fflate-0.8.2.min.js','./gurbani-desktop-preview.js','./gurbani-desktop-fullscreen.js','./gurbani-screen-preview.js','./gurbani-waheguru-wide.js','./gurbani-updates.js','./gurbani-camera.js','./gurbani-layout.js','./gurbani-text-edition.js','./gurbani-bundled-text.js','./gurbani-book-motion.js','./gurbani-peer-manager.js','./gurbani-nearby.js','./peerjs-1.5.5.min.js',
 './data/banis/anand-six.json','./data/banis/sukhmani-sahib.json',
 './data/anand-ending-salok.json','./assets/sahibzaade-family.webp',
 './assets/searcher/ang.png','./assets/searcher/favorites.png','./assets/searcher/history.png','./assets/searcher/initials.png','./assets/searcher/brand.svg','./assets/searcher/next-off.png','./assets/searcher/next.png','./assets/searcher/previous.png','./assets/searcher/search-mode.png','./assets/searcher/search.png','./assets/searcher/settings.png','./assets/searcher/waheguru.png','./assets/searcher/word.png',
 './assets/poh/programs-2026.json','./assets/poh/projection-gurdwara.webp','./assets/poh/projection-home.webp','./assets/poh/projection-amrit-vela.webp','./assets/poh/projection-kalgidhar-sahib.webp','./assets/poh/gurdwara.webp','./assets/poh/home.webp','./assets/poh/amrit-vela.webp','./assets/poh/kalgidhar-sahib.webp','./assets/poh/rain-sabai.webp',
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
 if(url.pathname.startsWith(scopePath+'data/offline-packs/')||url.pathname.startsWith(scopePath+'data/bundled-gurbani/'))return;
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

