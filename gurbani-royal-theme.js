(function(){
'use strict';
const defaults={background:'default',text:'default',border:'default',design:'vine',scale:'medium',font:'default'};
const choices={
 background:[['default','ਮੌਜੂਦਾ · Original'],['blue','Golden Blue'],['black','Golden Black'],['red','Golden Red'],['orange','Golden Orange'],['gold','Golden'],['silver','Silver']],
 text:[['default','Auto / Original'],['gold','Golden'],['white','White'],['black','Black'],['silver','Silver']],
 border:[['default','Original / No added border'],['gold','Golden'],['silver','Silver'],['multi','Original multicolour']],
 design:[['vine','1 · Fine floral vines'],['rose','2 · Rose scrolls'],['scroll','3 · Classic ornamental scroll'],['colour','4 · Colourful floral vines'],['print','5 · Printed floral edge']],
 scale:[['small','Small'],['medium','Medium'],['large','Large']],
 font:[['default','ਮੌਜੂਦਾ · Original'],['sant','ਸੰਤ ਲਿਪੀ · Sant Lipi (traditional Gurbani)'],['tiro','ਪੁਰਾਤਨ ਛਪਾਈ · Tiro Gurmukhi (print style)']]
};
function normalize(raw){
 const result={...defaults};
 for(const key of Object.keys(defaults))if(choices[key].some(entry=>entry[0]===raw?.[key]))result[key]=raw[key];
 return result;
}
function install(container, role, surfaces, rerender){
 const prefix='gb-shahi-darbar-v1:'+role+':';
 const states={};for(const mode of ['book','projection']){try{states[mode]=normalize(JSON.parse(localStorage.getItem(prefix+mode)||'null'))}catch(_){states[mode]=normalize(null)}}
 let mode='book', active=null, pending=0;
 const panel=GurbaniDisplayMenu.category('ਸ਼ਾਹੀ ਦਰਬਾਰ · Shahi Darbar theme',[]);
 panel.id='gbRoyalTheme';
 const note=document.createElement('p');note.className='small';note.textContent='Settings are saved separately for Granth View and Projection. Only Gurbani is styled; pamphlets and camera remain unchanged.';
 const fields={};for(const [key,title] of [['background','ਪਿਛੋਕੜ · Background'],['design','ਕੋਨਿਆਂ ਦਾ ਡਿਜ਼ਾਈਨ · Border design'],['border','ਬਾਰਡਰ ਦਾ ਰੰਗ · Border colour'],['scale','ਕੋਨਿਆਂ ਦਾ ਆਕਾਰ · Corner size'],['text','ਅੱਖਰਾਂ ਦਾ ਰੰਗ · Text colour'],['font','ਗੁਰਮੁਖੀ ਫੌਂਟ · Gurbani font']]){
  const label=document.createElement('label');label.className='gb-royal-field';label.textContent=title;
  const select=document.createElement('select');select.id='gbRoyal-'+key;select.setAttribute('aria-label',title);
  for(const [value,text] of choices[key])select.add(new Option(text,value));
  select.onchange=()=>{states[mode][key]=select.value;save();apply();rerender();};
  label.append(select);panel.append(label);fields[key]=select;
 }
 const preview=document.createElement('div');preview.className='gb-royal-preview';
 const sample=document.createElement('span');sample.lang='pa';sample.textContent='ੴ ਸਤਿ ਨਾਮੁ';preview.append(sample,makeDecoration('gb-royal-preview-frame'));
 const reset=document.createElement('button');reset.type='button';reset.id='gbRoyalReset';reset.textContent='ਮੂਲ ਰੂਪ · Restore original theme';
 reset.onclick=()=>{states[mode]=normalize(null);save();apply();rerender();};
 panel.append(note,preview,reset);container.append(panel);
 const frame=makeDecoration('gb-royal-frame');frame.hidden=true;
 document.body.append(frame);
 function save(){try{localStorage.setItem(prefix+mode,JSON.stringify(states[mode]))}catch(_){}}
 function paint(el,config){for(const key of Object.keys(defaults))el.dataset['royal'+key[0].toUpperCase()+key.slice(1)]=config[key];}
 function clear(el){for(const key of Object.keys(defaults))delete el.dataset['royal'+key[0].toUpperCase()+key.slice(1)];el.classList.remove('gb-royal-surface');}
 function isVisible(el){return el&&!el.hidden&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'}
 function position(){
  pending=0;
  const config=states[mode],el=surfaces[mode];
  const blocked=['mainPairing','bookWaheguru','photoStage','sahibzaadeStage'].some(id=>isVisible(document.getElementById(id)))||
   (isVisible(document.getElementById('liveCameraStage'))&&!document.body.classList.contains('camera-horizontal')&&!document.body.classList.contains('camera-vertical'))||
   document.body.classList.contains('rainbow-mode')&&mode==='projection'||
   (!document.body.dataset.pohSplit&&isVisible(document.querySelector('.gb-poh-pamphlet')));
  if(config.border==='default'||!isVisible(el)||blocked){frame.hidden=true;return;}
  const rect=el.getBoundingClientRect(),left=Math.max(0,rect.left),top=Math.max(0,rect.top),right=Math.min(innerWidth,rect.right),bottom=Math.min(innerHeight,rect.bottom);
  if(right<=left||bottom<=top){frame.hidden=true;return;}
  frame.style.left=left+'px';frame.style.top=top+'px';frame.style.width=(right-left)+'px';frame.style.height=(bottom-top)+'px';
  frame.style.setProperty('--royal-corner',Math.max(16,Math.min(160,Math.min(right-left,bottom-top)*({small:.12,medium:.18,large:.25}[config.scale])))+'px');
  decorate(frame,config);frame.hidden=false;
 }
 function schedule(){if(!pending)pending=requestAnimationFrame(position);}
 function apply(){
  const config=states[mode],el=surfaces[mode];
  if(active&&active!==el)clear(active);active=el;
  if(el){el.classList.add('gb-royal-surface');paint(el,config);}
  paint(preview,config);decorate(preview.querySelector('.gb-royal-preview-frame'),config);for(const key of Object.keys(defaults))fields[key].value=config[key];
  schedule();
  if(config.font!=='default'&&document.fonts){document.fonts.load('400 24px "'+(config.font==='tiro'?'Tiro Gurbani Print':'Sant Lipi Gurbani')+'"','ੴ ਸਤਿ ਨਾਮੁ').then(()=>{window.dispatchEvent(new Event('resize'));schedule()}).catch(()=>{});}
 }
 window.addEventListener('resize',schedule);window.addEventListener('scroll',schedule,{passive:true});
 for(const el of Object.values(surfaces))if(el)el.addEventListener('scroll',schedule,{passive:true});
 const observer=new MutationObserver(schedule);
 observer.observe(document.body,{attributes:true,attributeFilter:['class','data-poh-split']});
 for(const el of ['mainPairing','bookWaheguru','photoStage','liveCameraStage','sahibzaadeStage'].map(id=>document.getElementById(id)).concat([document.querySelector('.gb-poh-pamphlet')],Object.values(surfaces)))if(el)observer.observe(el,{attributes:true,attributeFilter:['hidden','class','style']});
 return {sync(next){if(next!=='book'&&next!=='projection')return;const changed=mode!==next||!active;mode=next;if(changed)apply();else schedule();},receive(next,config){
  if(!['book','projection'].includes(next)||!config||typeof config!=='object')return false;
  const value=normalize(config);if(JSON.stringify(states[next])===JSON.stringify(value))return true;
  states[next]=value;try{localStorage.setItem(prefix+next,JSON.stringify(value))}catch(_){}
  if(mode===next){apply();rerender();}return true;
 }};
}
function makeDecoration(className){
 const frame=document.createElement('div');frame.className=className;frame.setAttribute('aria-hidden','true');
 for(const pos of ['tl','tr','bl','br']){const el=document.createElement('i');el.className='gb-royal-corner '+pos;frame.append(el)}
 for(const pos of ['top','right','bottom','left']){const el=document.createElement('i');el.className='gb-royal-edge '+pos;frame.append(el)}
 return frame;
}
function decorate(frame,config){
 if(!frame)return;
 frame.dataset.royalBorder=config.border;frame.dataset.royalDesign=config.design;frame.dataset.royalScale=config.scale;
 frame.style.setProperty('--royal-art','url("assets/brand/floral/'+config.design+'-'+config.border+'.svg")');
 frame.style.setProperty('--royal-flower','url("assets/brand/floral/print-'+config.border+'.svg")');
}
function controllerEditor(container,raw,onChange){
 let value=normalize(raw);
 const panel=document.createElement('details');panel.className='gb-menu-category';panel.id='gbControllerRoyalTheme';
 const title=document.createElement('summary');title.textContent='ਸ਼ਾਹੀ ਦਰਬਾਰ · Theme for this screen';panel.append(title);
 const note=document.createElement('p');note.className='small';note.textContent='Only this screen and its selected view will change. Saved automatically.';panel.append(note);
 const fields={};
 const names={background:'Background · ਪਿਛੋਕੜ',design:'Border design · ਵੇਲਾਂ',border:'Border colour · ਰੰਗ',scale:'Corner size · ਆਕਾਰ',text:'Text colour · ਅੱਖਰਾਂ ਦਾ ਰੰਗ',font:'Gurbani font · ਲਿਪੀ'};
 for(const key of ['background','design','border','scale','text','font']){
  const label=document.createElement('label');label.className='gb-royal-field';label.textContent=names[key];
  const select=document.createElement('select');select.setAttribute('aria-label',names[key]);select.id='gbControllerRoyal-'+key;
  for(const [v,name] of choices[key])select.add(new Option(name,v));
  select.onchange=()=>{value=normalize({...value,[key]:select.value,...(key==='design'&&value.border==='default'?{border:'gold'}:{})});sync();onChange(value)};
  label.append(select);panel.append(label);fields[key]=select;
 }
 const preview=document.createElement('div');preview.className='gb-royal-preview gb-controller-theme-preview';const text=document.createElement('span');text.lang='pa';text.textContent='ੴ ਸਤਿ ਨਾਮੁ ਕਰਤਾ ਪੁਰਖੁ';const frame=makeDecoration('gb-royal-preview-frame');preview.append(text,frame);panel.append(preview);
 const reset=document.createElement('button');reset.type='button';reset.textContent='Restore original theme';reset.onclick=()=>{value=normalize(null);sync();onChange(value)};panel.append(reset);
 function sync(){for(const key of Object.keys(defaults)){fields[key].value=value[key];preview.dataset['royal'+key[0].toUpperCase()+key.slice(1)]=value[key]}decorate(frame,value)}
 sync();container.append(panel);return panel;
}
window.GurbaniRoyalTheme={install,normalize,choices,controllerEditor};
})();
