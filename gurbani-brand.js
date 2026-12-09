(function(){
'use strict';
var path=location.pathname.split('/').pop()||'index.html';
var roles={'index.html':'controller','searcher.html':'searcher','projection.html':'projection','book.html':'book','camera.html':'camera','sangat.html':'sangat','monitor.html':'monitor','obs.html':'obs'};
var role=new URLSearchParams(location.search).get('view')==='searcher'?'searcher':roles[path]||'controller';
document.documentElement.classList.add('gb-'+role);
if(role==='searcher')document.documentElement.classList.add('gb-controller');
if(role==='searcher'){
 var icon=document.querySelector('link[rel="icon"]');
 if(icon)icon.href='assets/brand/searcher.svg';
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
showRespectWelcome();
})();
