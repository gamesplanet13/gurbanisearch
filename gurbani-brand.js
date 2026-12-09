(function(){
'use strict';
var path=location.pathname.split('/').pop()||'index.html';
var roles={'index.html':'controller','searcher.html':'searcher','projection.html':'projection','book.html':'book','camera.html':'camera','sangat.html':'sangat','monitor.html':'monitor','obs.html':'obs'};
var role=new URLSearchParams(location.search).get('view')==='searcher'?'searcher':roles[path]||'controller';
document.documentElement.classList.add('gb-'+role);
if(role==='searcher')document.documentElement.classList.add('gb-controller');
if(role==='searcher'){
 var icon=document.querySelector('link[rel="icon"]');
 if(icon)icon.href='assets/brand/approved/apps/searcher.png';
}
function decorate(button){
 if(button.id==='gbRespectContinue'||button.classList.contains('item')||button.classList.contains('historyItem')||(button.closest('#lines,#results,#historyList,#alternateLines,.searcher-continuous')&&!button.classList.contains('markMain')))return;
 var label=(button.getAttribute('aria-label')||button.title||button.textContent||'').trim(), id=button.id||'', name=(id+' '+label).toLowerCase();
 var spec=['default','purple'];
 var exact={moolMantar:'moolmantar',salokMahalla9:'salokmahalla9',tenPatshahian:'tenpatshahian',fourSahibzaade:'foursahibzaade',panjPyare:'panjpyare',nitnem:'nitnem',ardas:'ardas',waheguru:'moolmantar',gbBaniMore:'more',gbBaniCustomize:'customize',gbBaniReset:'refresh',gbBaniSave:'save',allOfflineBaniInstall:'download',allOfflineBaniOpen:'book',kirtanListenStart:'record',kirtanListenStop:'stop'};
 if(button.dataset.gbApproved){button.dataset.gbIcon=button.dataset.gbApproved;button.dataset.gbTone=button.dataset.gbTone||'amber';return}
 if(exact[id]){button.dataset.gbIcon=exact[id];button.dataset.gbTone='amber';return}
 if(/delete|trash/.test(name))spec=['trash','red'];
 else if(/fullscreen/.test(name))spec=['fullscreen','blue'];
 else if(/update/.test(name))spec=['update','purple'];
 else if(/kirtanlistenstart/.test(name))spec=['record','green'];
 else if(/keyboard/.test(name))spec=['keyboard','teal'];
 else if(/poh|pamphlet|program|samagam/.test(name))spec=['calendar','amber'];
 else if(/history/.test(name))spec=['history','purple'];
 else if(/favorite|mainline|markmain/.test(name))spec=['star','green'];
 else if(/tenpatshahian|foursahibzaade|panjpyare/.test(name))spec=['users','amber'];
 else if(/moolmantar|salokmahalla9/.test(name))spec=['book','amber'];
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
scan(document);
showRespectWelcome();
var observer=new MutationObserver(function(records){records.forEach(function(r){if(r.type==='characterData'){var b=r.target.parentElement&&r.target.parentElement.closest('button');if(b)decorate(b);}else{if(r.target.matches&&r.target.matches('button'))decorate(r.target);Array.prototype.forEach.call(r.addedNodes,scan);}});});
observer.observe(document.body,{childList:true,subtree:true,characterData:true});
})();
