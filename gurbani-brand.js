(function(){
'use strict';
var path=location.pathname.split('/').pop()||'index.html';
var roles={'index.html':'controller','searcher.html':'controller','projection.html':'projection','book.html':'book','camera.html':'camera','sangat.html':'sangat','monitor.html':'monitor','obs.html':'obs'};
document.documentElement.classList.add('gb-'+(roles[path]||'controller'));
function decorate(button){
 // Controller uses the original functional symbols and flat button styling.
 // Do not decorate Searcher, TV or other apps differently.
 if(document.documentElement.classList.contains('gb-plain-controller')){
  delete button.dataset.gbTone;delete button.dataset.gbIcon;delete button.dataset.gbIconOnly;return;
 }
 if(button.id==='gbRespectContinue'||button.classList.contains('item')||button.classList.contains('historyItem')||(button.closest('#lines,#results,#historyList,#alternateLines,.searcher-continuous')&&!button.classList.contains('markMain')))return;
 var label=(button.getAttribute('aria-label')||button.title||button.textContent||'').trim(), id=button.id||'', name=(id+' '+label).toLowerCase();
 var spec=['default','purple'];
 if(/delete|trash/.test(name))spec=['trash','red'];
 else if(/fullscreen/.test(name))spec=['fullscreen','blue'];
 else if(/update/.test(name))spec=['update','purple'];
 else if(/keyboard/.test(name))spec=['keyboard','teal'];
 else if(/poh|pamphlet|program|samagam/.test(name))spec=['calendar','amber'];
 else if(/history/.test(name))spec=['history','purple'];
 else if(/favorite|mainline|markmain/.test(name))spec=['star','green'];
 else if(/sangat|users/.test(name))spec=['users','teal'];
 else if(/projectionSwitch|power/i.test(name))spec=['power','green'];
 else if(/layout|split/.test(name))spec=['layout','purple'];
 else if(/save/.test(name)&&!/stop/.test(name))spec=['save','green'];
 else if(/wifi|wireless/.test(name)&&!/stop|disconnect/.test(name))spec=['wifi','blue'];
 else if(/exit/.test(name))spec=['exit','red'];
 else if(/font|reader setting/.test(name))spec=['font','purple'];
 else if(/delete|resetpair|unpair|remove|disconnect|stop|clear|hide|close|cancel|unlink/.test(name))spec=[/stop/.test(name)?'stop':'close','red'];
 else if(/previous|prev|back/.test(name))spec=['back','teal'];
 else if(/next|forward/.test(name))spec=['next','teal'];
 else if(/menu|preferences|setting/.test(name))spec=[/menu/.test(name)?'menu':'settings','purple'];
 else if(/record/.test(name))spec=['record','red'];
 else if(/search|find/.test(name))spec=['search','blue'];
 else if(/update|download|install/.test(name))spec=['download','blue'];
 else if(/refresh|reload|reconnect/.test(name))spec=['refresh','teal'];
 else if(/flip|switch camera|swap/.test(name))spec=['swap','purple'];
 else if(/connect|pair|join|link/.test(name))spec=['connect','green'];
 else if(/camera/.test(name))spec=['camera','teal'];
 else if(/projection|screen|fullscreen|display|preview|obs/.test(name))spec=['screen','blue'];
 else if(/poh|pamphlet|picture|photo|sahibzaade/.test(name))spec=['image','amber'];
 else if(/history/.test(name))spec=['history','purple'];
 else if(/favorite|mainline|markmain/.test(name))spec=['star','pink'];
 else if(/copy/.test(name))spec=['copy','teal'];
 else if(/nitnem|japji|jaap|bani|anand|rehras|sohila|ardas|sukhmani|sehaj|pauri|salok|waheguru|ang|granth|book|tavprasad|deenan|chaupai|asavar|aapesangat/.test(name))spec=['book','amber'];
 else if(/start|play|save|apply|send|open|use/.test(name))spec=['play','green'];
 button.dataset.gbTone=spec[1];button.dataset.gbIcon=spec[0];
 var glyph=(button.textContent||'').trim();
 var only=/^[☰✕×↻⇄⛶■⏺⚙⌕←→‹›❮❯★☆]+$/.test(glyph)&&!!label;
 if(only){if(!button.hasAttribute('aria-label'))button.setAttribute('aria-label',button.title||label);button.dataset.gbIconOnly='true';}
 else delete button.dataset.gbIconOnly;
}
function scan(root){if(root.nodeType!==1&&root.nodeType!==9)return;if(root.matches&&root.matches('button'))decorate(root);if(root.querySelectorAll)Array.prototype.forEach.call(root.querySelectorAll('button'),decorate);}
function showRespectWelcome(){
 var dialog=document.getElementById('gbRespectWelcome'), proceed=document.getElementById('gbRespectContinue');
 var params=new URLSearchParams(location.search);
 if(!dialog||!proceed||window.parent!==window||params.get('view')==='searcher'||params.has('displaySearch')||params.has('localControl'))return;
 if(document.documentElement.classList.contains('searcher'))return;
 var prior=document.activeElement;
 dialog.hidden=false;
 document.body.classList.add('gb-respect-open');
 var siblings=Array.prototype.filter.call(document.body.children,function(el){return el!==dialog&&el.tagName!=='SCRIPT'&&el.tagName!=='STYLE';});
 var original=siblings.map(function(el){return {el:el,inert:el.inert,aria:el.getAttribute('aria-hidden')};});
 original.forEach(function(item){if('inert' in item.el)item.el.inert=true;item.el.setAttribute('aria-hidden','true');});
 proceed.addEventListener('click',function(){
  dialog.hidden=true;document.body.classList.remove('gb-respect-open');
  original.forEach(function(item){if('inert' in item.el)item.el.inert=item.inert;if(item.aria===null)item.el.removeAttribute('aria-hidden');else item.el.setAttribute('aria-hidden',item.aria);});
  if(prior&&prior!==document.body&&prior.focus)prior.focus();
 },{once:true});
 dialog.addEventListener('keydown',function(event){if(event.key==='Tab'){event.preventDefault();proceed.focus();}});
 proceed.focus();
}
var splashTitles={
 controller:['ਗੁਰਬਾਣੀ ਕੰਟਰੋਲਰ','Gurbani Controller','ਗੁਰਬਾਣੀ ਅਤੇ ਡਿਸਪਲੇ ਦਾ ਮੁੱਖ ਕੰਟਰੋਲ','Control Gurbani and connected displays'],
 searcher:['ਗੁਰਬਾਣੀ ਖੋਜ','Gurbani Searcher','ਗੁਰਬਾਣੀ ਵਿੱਚੋਂ ਸ਼ਬਦ ਲੱਭੋ ਅਤੇ ਪੜ੍ਹੋ','Search and read Gurbani'],
 book:['ਗ੍ਰੰਥ ਦਰਸ਼ਨ','Granth View','ਗੁਰਬਾਣੀ ਦੀਆਂ ਪੰਕਤੀਆਂ ਦਾ ਗ੍ਰੰਥ ਦਰਸ਼ਨ','Read and follow the selected Shabad'],
 projection:['ਗ੍ਰੰਥ ਪ੍ਰੋਜੈਕਸ਼ਨ','Granth Projection','ਸੰਗਤ ਲਈ ਗੁਰਬਾਣੀ ਅਤੇ ਸਮਾਗਮਾਂ ਦਾ ਪ੍ਰੋਜੈਕਸ਼ਨ','Display Gurbani and samagam information'],
 camera:['ਗੁਰਬਾਣੀ ਖੋਜ ਕੈਮਰਾ','Gurbani Searching Camera','ਕੀਰਤਨ ਦਾ ਲਾਈਵ ਕੈਮਰਾ ਦ੍ਰਿਸ਼ ਸਾਂਝਾ ਕਰੋ','Share a live camera feed'],
 sangat:['ਸੰਗਤ ਦਰਸ਼ਨ','Sangat View','ਆਪਣੇ ਫ਼ੋਨ ਉੱਤੇ ਚੱਲ ਰਿਹਾ ਸ਼ਬਦ ਪੜ੍ਹੋ','Follow the live Shabad on your phone']
};
function showAppSplash(){
 var params=new URLSearchParams(location.search);
 var splashRole=params.get('view')==='searcher'||path==='searcher.html'?'searcher':roles[path]||(path==='index.html'?'controller':'');
 var labels=splashTitles[splashRole];
 if(splashRole==='searcher'){
  var favicon=document.querySelector('link[rel="icon"]');
  if(favicon)favicon.href='assets/brand/app-icons/searcher.png';
 }
 if(!labels||window.parent!==window||params.has('displaySearch')||params.has('localControl')||params.has('wireless')||params.get('display')==='tv'&&params.has('wirelessId')||path==='searcher.html'){
  showRespectWelcome();return;
 }
 var key='gb-splash-approved-v1-'+splashRole;
 try{if(sessionStorage.getItem(key)){showRespectWelcome();return;}sessionStorage.setItem(key,'shown');}catch(_){}
 var splash=document.createElement('div');splash.className='gb-app-splash';splash.setAttribute('role','status');splash.setAttribute('aria-label','Welcome · '+labels[1]);
 var frame=document.createElement('div');frame.className='gb-splash-frame';
 var welcome=document.createElement('div');welcome.className='gb-splash-welcome';
 function txt(tag,klass,lang,value){var n=document.createElement(tag);n.className=klass;n.lang=lang;n.textContent=value;return n;}
 welcome.append(txt('p','gb-splash-welcome-pa','pa','ਜੀ ਆਇਆਂ ਨੂੰ ਜੀ'),txt('p','gb-splash-welcome-en','en','WELCOME'));
 var art=document.createElement('img');art.className='gb-splash-art';art.src='assets/brand/app-icons/'+splashRole+'.png';art.alt='';
 if(splashRole==='projection'){
  var projectionArt=document.createElement('div');projectionArt.className='gb-splash-projection-art';
  var screen=document.createElement('div');screen.className='gb-splash-projection-screen';
  screen.lang='pa';screen.append(txt('span','gb-splash-onkar','pa','ੴ'),txt('span','gb-splash-projection-verse','pa','ਸਤਿ ਨਾਮੁ ਕਰਤਾ ਪੁਰਖੁ'));
  projectionArt.append(art,screen);art=projectionArt;
 }
 var details=document.createElement('div');details.className='gb-splash-details';
 var title=document.createElement('div');title.className='gb-splash-name';
 title.append(txt('h1','gb-splash-pa','pa',labels[0]),txt('p','gb-splash-en','en',labels[1]));
 details.append(title,txt('p','gb-splash-purpose-pa','pa',labels[2]),txt('p','gb-splash-purpose-en','en',labels[3]));
 frame.append(welcome,art,details);splash.append(frame);document.body.append(splash);
 // The approved PNGs are full artwork, not launcher icons. Preserve every pixel and
 // select the dedicated orientation, including rotation during the launch screen.
 var artworkName=splashRole==='book'?'granth_view':splashRole;
 var approved=document.createElement('div');approved.className='gb-approved-welcome';
 var fullImage=document.createElement('img');fullImage.alt='';fullImage.decoding='async';
 approved.append(fullImage);splash.append(approved);
 var correction=null;
 if(splashRole==='projection'){
  correction=document.createElement('div');correction.className='gb-approved-projection-correction';correction.lang='pa';
  for(var line of ['ੴ ਸਤਿ ਨਾਮੁ','ਕਰਤਾ ਪੁਰਖੁ','ਨਿਰਭਉ ਨਿਰਵੈਰੁ ॥']){var part=document.createElement('span');part.textContent=line;correction.append(part);}
  approved.append(correction);
 }
 var orientation=window.matchMedia('(orientation: landscape)');
 var generation=0,shown=false,closed=false,endTimer;
 function finish(){if(closed)return;closed=true;clearTimeout(endTimer);orientation.removeEventListener?.('change',selectArtwork);splash.remove();showRespectWelcome();}
 function selectArtwork(){
  var stamp=++generation,landscape=orientation.matches,orientationName=landscape?'landscape':'portrait';
  var image=new Image();image.onload=function(){
   if(closed||stamp!==generation)return;
   var valid=landscape?image.naturalWidth===1920&&image.naturalHeight===1080:image.naturalWidth===1080&&image.naturalHeight===1920;
   if(!valid)return;
   approved.dataset.orientation=orientationName;fullImage.src=image.src;
   splash.classList.add('gb-approved-ready');
   if(!shown){shown=true;clearTimeout(endTimer);endTimer=setTimeout(finish,2100);}
  };
  image.onerror=function(){if(stamp===generation)splash.classList.remove('gb-approved-ready');};
  image.src='assets/brand/welcome/'+artworkName+'_'+orientationName+'.png';
 }
 orientation.addEventListener?.('change',selectArtwork);
 endTimer=setTimeout(finish,2100);selectArtwork();
}
scan(document);
showAppSplash();
var observer=new MutationObserver(function(records){records.forEach(function(r){if(r.type==='characterData'){var b=r.target.parentElement&&r.target.parentElement.closest('button');if(b)decorate(b);}else{if(r.target.matches&&r.target.matches('button'))decorate(r.target);Array.prototype.forEach.call(r.addedNodes,scan);}});});
observer.observe(document.body,{childList:true,subtree:true,characterData:true});
})();
