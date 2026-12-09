(function(){
'use strict';
var path=location.pathname.split('/').pop()||'index.html';
var roles={'index.html':'controller','searcher.html':'searcher','projection.html':'projection','book.html':'book','camera.html':'camera','sangat.html':'sangat','monitor.html':'monitor','obs.html':'obs'};
var role=new URLSearchParams(location.search).get('view')==='searcher'?'searcher':roles[path]||'controller';
document.documentElement.classList.add('gb-'+role);
if(role==='searcher')document.documentElement.classList.add('gb-controller');
if(role==='searcher'){
 var icon=document.querySelector('link[rel="icon"]');
 if(icon)icon.href='assets/brand/app-icons/searcher.png';
}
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
 controller:['ਗੁਰਬਾਣੀ ਕੰਟਰੋਲਰ','Gurbani Controller','ਜੁੜੀਆਂ ਸਕ੍ਰੀਨਾਂ ’ਤੇ ਗੁਰਬਾਣੀ ਚਲਾਓ'],
 searcher:['ਗੁਰਬਾਣੀ ਖੋਜ','Gurbani Searcher','ਗੁਰਬਾਣੀ ਵਿੱਚੋਂ ਸ਼ਬਦ ਲੱਭੋ ਅਤੇ ਪੜ੍ਹੋ'],
 projection:['ਗੁਰਬਾਣੀ ਪ੍ਰੋਜੈਕਸ਼ਨ','Gurbani Projection','ਸੰਗਤ ਲਈ ਗੁਰਬਾਣੀ ਪ੍ਰੋਜੈਕਸ਼ਨ'],
 book:['ਗ੍ਰੰਥ ਦਰਸ਼ਨ','Granth View','ਸ਼ਬਦ ਦੀਆਂ ਪੰਕਤੀਆਂ ਦਾ ਗ੍ਰੰਥ ਵਿਊ'],
 camera:['ਗੁਰਬਾਣੀ ਖੋਜ ਕੈਮਰਾ','Gurbani Searching Camera','ਕੀਰਤਨ ਦਾ ਕੈਮਰਾ ਦ੍ਰਿਸ਼ ਸਾਂਝਾ ਕਰੋ'],
 sangat:['ਸੰਗਤ ਵਿਊ','Sangat View','ਆਪਣੇ ਫ਼ੋਨ ’ਤੇ ਜੁੜਿਆ ਸ਼ਬਦ ਪੜ੍ਹੋ']
};
function showAppSplash(){
 var labels=splashTitles[role],params=new URLSearchParams(location.search);
 if(!labels||window.parent!==window||params.has('displaySearch')||params.has('localControl')){
  showRespectWelcome();return;
 }
 var key='gb-splash-20261243-'+role;
 try{if(sessionStorage.getItem(key)){showRespectWelcome();return;}sessionStorage.setItem(key,'shown');}catch(_){}
 var splash=document.createElement('div');
 splash.className='gb-app-splash';
 splash.setAttribute('role','status');
 var card=document.createElement('div');card.className='gb-app-splash-card';
 var picture=document.createElement('img');
 picture.src='assets/brand/app-icons/'+role+'.png';picture.alt='';picture.width=288;picture.height=288;
 var details=document.createElement('div');
 var heading=document.createElement('h1');heading.lang='pa';heading.textContent=labels[0];
 var english=document.createElement('p');english.lang='en';english.className='gb-splash-english';english.textContent=labels[1];
 var purpose=document.createElement('p');purpose.lang='pa';purpose.className='gb-splash-purpose';purpose.textContent=labels[2];
 details.append(heading,english,purpose);
 card.append(picture,details);splash.append(card);
 document.body.append(splash);
 window.setTimeout(function(){splash.remove();showRespectWelcome();},2100);
}
showAppSplash();
})();
