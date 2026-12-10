/* Dismiss transient UI through its existing handlers, never reset a connection. */
(function(){
 'use strict';
 const byId=id=>document.getElementById(id);
 function visible(el){return !!el&&!el.hidden&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';}
 function closeByClick(panel,button){if(!visible(byId(panel))||!byId(button))return false;byId(button).click();return true;}
 function closeDetails(id){const el=byId(id);if(!visible(el)||!el.open)return false;el.open=false;const summary=el.querySelector('summary');if(summary)summary.focus();return true;}
 function popupBack(){
  // First close a nested popup/keyboard in a display search, then the search itself.
  const search=document.querySelector('.gb-display-search:not([hidden])');
  if(visible(search)){
   try{const frame=search.querySelector('iframe');if(frame?.contentWindow?.gbPopupBack?.())return true;}catch(_){}
   const close=search.querySelector('button');if(close){close.click();return true;}
  }
  if(closeByClick('gbMultiViewPopup','gbMultiViewClose'))return true;
  if(byId('controllerPopup')?.open){byId('controllerPopupClose')?.click();return true;}
  if(closeByClick('searcherWaheguru','searcherWaheguruClose'))return true;
  if(closeDetails('searcherSettings')||closeDetails('searcherSearchOptions'))return true;
  if(closeByClick('onscreenKeyboard','keyboardHide')){byId('query')?.blur();return true;}
  if(closeByClick('historyCard','historyClose'))return true;
  if(closeByClick('desktopPreview','desktopPreviewToggle'))return true;
  if(closeByClick('functionsMenu','closeMenu')||closeByClick('panel','closeMenu')||closeByClick('setup','closeMenu')||closeByClick('sangatSettings','sangatClose'))return true;
  if(typeof window.gbSearcherBack==='function'&&window.gbSearcherBack())return true;
  return false;
 }
 window.gbPopupBack=popupBack;
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&popupBack()){event.preventDefault();event.stopImmediatePropagation();}
 },true);
 const selectors=['searcherSettings','searcherSearchOptions'];
 function position(el){
  const summary=el.querySelector('summary');if(!summary)return;
  const rect=summary.getBoundingClientRect(),height=window.visualViewport?.height||innerHeight;
  const top=rect.bottom+5;
  el.style.setProperty('--gb-popup-top',Math.round(top>height-140?8:Math.max(8,top))+'px');
 }
 for(const id of selectors){
  const el=byId(id);if(!el)continue;
  el.addEventListener('toggle',()=>{
   if(!el.open)return;
   for(const other of selectors)if(other!==id&&byId(other))byId(other).open=false;
   if(visible(byId('onscreenKeyboard')))byId('keyboardHide')?.click();
   position(el);
  });
 }
 function reposition(){for(const id of selectors){const el=byId(id);if(el?.open)position(el);}}
 window.addEventListener('resize',reposition);
 window.visualViewport?.addEventListener('resize',reposition);
 document.addEventListener('pointerdown',event=>{
  const target=event.target;
  if(!target?.closest)return;
  for(const id of selectors){
   const el=byId(id);if(!el?.open)continue;
   if(!target.closest('#'+id)&&!(id==='searcherSettings'&&target.closest('#searcherPreferences')))el.open=false;
  }
  const sangat=byId('sangatSettings');
  if(visible(sangat)&&!target.closest('#sangatSettings,#sangatMenuButton'))byId('sangatClose')?.click();
 });
})();
