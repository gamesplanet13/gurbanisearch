(function(){
'use strict';
const defaults={background:'default',text:'default',border:'default',design:'vine',scale:'medium',size:29,font:'default'};
const choices={
 background:[['default','ਮੌਜੂਦਾ · Original'],['blue','Golden Blue'],['black','Golden Black'],['red','Golden Red'],['orange','Golden Orange'],['gold','Golden'],['silver','Silver'],['paper','Original paper']],
 text:[['default','Auto / Original'],['gold','Golden'],['white','White'],['black','Black'],['silver','Silver'],['navy','Navy Blue']],
 border:[['default','Original / No added border'],['gold','Golden'],['silver','Silver'],['multi','Original multicolour']],
 design:[['ref-vine','1 · Reference floral vines'],['ref-rose','2 · Reference rose scrolls'],['ref-scroll','3 · Reference heavy scroll'],['ref-colour','4 · Reference floral artwork'],['ref-print','5 · Reference printed flowers'],['vine','6 · Classic fine vines'],['rose','7 · Classic roses'],['scroll','8 · Classic scroll'],['colour','9 · Classic flowers'],['print','10 · Classic printed edge']],
 scale:[['small','Small'],['medium','Medium'],['large','Large']],
 font:[['default','ਮੌਜੂਦਾ · Original'],['sant','ਸੰਤ ਲਿਪੀ · Sant Lipi (traditional Gurbani)'],['tiro','ਪੁਰਾਤਨ ਛਪਾਈ · Tiro Gurmukhi (print style)']]
};
function normalize(raw){
 const result={...defaults};
 for(const key of Object.keys(choices))if(choices[key].some(entry=>entry[0]===raw?.[key]))result[key]=raw[key];
 const sizes={small:18,medium:29,large:40};
 result.size=typeof raw?.size==='number'&&Number.isFinite(raw.size)?Math.max(10,Math.min(45,Math.round(raw.size))):(sizes[result.scale]||29);
 return result;
}
function install(container, role, surfaces, rerender){
 const prefix='gb-shahi-darbar-v1:'+role+':';
 const states={};for(const mode of ['book','projection']){try{states[mode]=normalize(JSON.parse(localStorage.getItem(prefix+mode)||'null'))}catch(_){states[mode]=normalize(null)}}
 let mode='book', active=null, pending=0;
 const panel=GurbaniDisplayMenu.category('ਸ਼ਾਹੀ ਦਰਬਾਰ · Granth / Projection Themes',[]);
 panel.id='gbRoyalTheme';
 const note=document.createElement('p');note.className='small';note.textContent='Settings are saved separately for Granth View and Projection. Only Gurbani is styled; pamphlets and camera remain unchanged.';
 const fields={};for(const [key,title] of [['background','ਪਿਛੋਕੜ · Background'],['design','ਕੋਨਿਆਂ ਦਾ ਡਿਜ਼ਾਈਨ · Border design'],['border','ਬਾਰਡਰ ਦਾ ਰੰਗ · Border colour'],['scale','ਕੋਨਿਆਂ ਦਾ ਆਕਾਰ · Corner size'],['text','ਅੱਖਰਾਂ ਦਾ ਰੰਗ · Text colour'],['font','ਗੁਰਮੁਖੀ ਫੌਂਟ · Gurbani font']]){
  const label=document.createElement('label');label.className='gb-royal-field';label.textContent=title;
  const select=document.createElement('select');select.id='gbRoyal-'+key;select.setAttribute('aria-label',title);
  for(const [value,text] of choices[key])select.add(new Option(text,value));
  select.onchange=()=>{states[mode][key]=select.value;if(key==='design'&&states[mode].border==='default')states[mode].border='gold';if(key==='scale')states[mode].size={small:18,medium:29,large:40}[select.value];save();apply();rerender();};
  label.append(select);panel.append(label);fields[key]=select;
 }
 const sizeWrap=document.createElement('label');sizeWrap.className='gb-royal-field';sizeWrap.textContent='Corner size % · ਆਕਾਰ ';
 const sizeLabel=document.createElement('output'),sizeSlider=document.createElement('input');sizeSlider.type='range';sizeSlider.min='10';sizeSlider.max='45';sizeSlider.step='1';
 sizeSlider.oninput=()=>{states[mode].size=Number(sizeSlider.value);save();apply();rerender();};sizeWrap.append(sizeLabel,sizeSlider);panel.append(sizeWrap);
 const preview=document.createElement('div');preview.className='gb-royal-preview';
 const sample=document.createElement('span');sample.lang='pa';sample.textContent='ੴ ਸਤਿ ਨਾਮੁ';preview.append(sample,makeDecoration('gb-royal-preview-frame'));
 const reset=document.createElement('button');reset.type='button';reset.id='gbRoyalReset';reset.textContent='ਮੂਲ ਰੂਪ · Restore original theme';
 reset.onclick=()=>{states[mode]=normalize(null);save();apply();rerender();};
 const preset=document.createElement('button');preset.type='button';preset.textContent='Enable golden corners';
 preset.onclick=()=>{states[mode]=normalize({background:'blue',border:'gold',design:'ref-rose',text:'gold',font:'sant',size:25});save();apply();rerender()};
 panel.insertBefore(note,panel.children[1]);panel.insertBefore(preset,panel.children[2]);panel.append(preview,reset);container.prepend(panel);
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
  const rect=el.getBoundingClientRect();
  const split=!!document.body.dataset.pohSplit||document.body.classList.contains('camera-horizontal')||document.body.classList.contains('camera-vertical');
  const left=split?Math.max(0,rect.left):0,top=split?Math.max(0,rect.top):0,right=split?Math.min(innerWidth,rect.right):innerWidth,bottom=split?Math.min(innerHeight,rect.bottom):innerHeight;
  if(right<=left||bottom<=top){frame.hidden=true;return;}
  frame.style.left=left+'px';frame.style.top=top+'px';frame.style.width=(right-left)+'px';frame.style.height=(bottom-top)+'px';
  const shortSide=Math.min(right-left,bottom-top);
  frame.style.setProperty('--royal-corner',Math.max(1,shortSide*config.size/100)+'px');
  frame.style.setProperty('--royal-tile',Math.max(8,shortSide*config.size/400)+'px');
  decorate(frame,config);frame.hidden=false;
 }
 function schedule(){if(!pending)pending=requestAnimationFrame(position);}
 function apply(){
  const config=states[mode],el=surfaces[mode];
  if(active&&active!==el)clear(active);active=el;
  if(el){el.classList.add('gb-royal-surface');paint(el,config);}
  paint(preview,config);decorate(preview.querySelector('.gb-royal-preview-frame'),config);for(const key of Object.keys(choices))fields[key].value=config[key];sizeSlider.value=config.size;sizeLabel.textContent=config.size+'%';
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
 frame.style.setProperty('--royal-size',config.size+'%');
 if(frame.classList.contains('gb-royal-preview-frame')){
  const resize=()=>{const rect=frame.getBoundingClientRect();if(rect.width&&rect.height){const shortSide=Math.min(rect.width,rect.height);frame.style.setProperty('--royal-preview-size',shortSide*config.size/100+'px');frame.style.setProperty('--royal-tile',Math.max(8,shortSide*config.size/400)+'px')}};
  frame._royalResize=resize;resize();
  if(!frame._royalObserved&&typeof ResizeObserver!=='undefined'){frame._royalObserved=new ResizeObserver(()=>frame._royalResize?.());frame._royalObserved.observe(frame)}
  if(!frame._royalResizeListener){frame._royalResizeListener=true;window.addEventListener('resize',()=>{if(frame.isConnected)frame._royalResize?.()});frame.closest('details')?.addEventListener('toggle',()=>frame._royalResize?.())}
 }
 frame.style.setProperty('--royal-art',config.border==='default'?'none':'url("assets/brand/floral/'+config.design+'-'+config.border+'.svg")');
 frame.style.setProperty('--royal-flower',config.border==='default'?'none':'url("assets/brand/floral/'+(config.design==='ref-print'?'ref-print':'print')+'-'+config.border+'.svg")');
 frame.dataset.royalPrinted=String(['print','ref-print'].includes(config.design));
}
function controllerEditor(container,raw,onChange,options={}){
 let value=normalize(raw);
 const panel=document.createElement('details');panel.className='gb-menu-category';panel.id=options.id||'gbControllerRoyalTheme';
 const title=document.createElement('summary');title.textContent=options.title||'ਸ਼ਾਹੀ ਦਰਬਾਰ · Theme for this screen';panel.append(title);
 const note=document.createElement('p');note.className='small';note.textContent=options.note||'Only this screen and its selected view will change. Saved automatically.';panel.append(note);
 const preset=document.createElement('button');preset.type='button';preset.textContent='Enable golden corners';
 preset.onclick=()=>{value=normalize({background:'blue',border:'gold',design:'ref-rose',text:'gold',font:'sant',size:25});sync();onChange(value)};panel.append(preset);
 const fields={};
 const names={background:'Background · ਪਿਛੋਕੜ',design:'Border design · ਵੇਲਾਂ',border:'Border colour · ਰੰਗ',scale:'Corner size · ਆਕਾਰ',text:'Text colour · ਅੱਖਰਾਂ ਦਾ ਰੰਗ',font:'Gurbani font · ਲਿਪੀ'};
 for(const key of ['background','design','border','scale','text','font']){
  const label=document.createElement('label');label.className='gb-royal-field';label.textContent=names[key];
  const select=document.createElement('select');select.setAttribute('aria-label',names[key]);select.id=panel.id+'-'+key;
  for(const [v,name] of choices[key])select.add(new Option(name,v));
  select.onchange=()=>{value=normalize({...value,[key]:select.value,...(key==='scale'?{size:{small:18,medium:29,large:40}[select.value]}:{}),...(key==='design'&&value.border==='default'?{border:'gold'}:{})});sync();onChange(value)};
  label.append(select);panel.append(label);fields[key]=select;
 }
 const sizeWrap=document.createElement('label');sizeWrap.className='gb-royal-field';sizeWrap.textContent='Corner size % · ਆਕਾਰ ';
 const sizeLabel=document.createElement('output'),sizeSlider=document.createElement('input');sizeSlider.type='range';sizeSlider.min='10';sizeSlider.max='45';sizeSlider.step='1';sizeSlider.id=panel.id+'-size';
 sizeSlider.oninput=()=>{value=normalize({...value,size:Number(sizeSlider.value)});sync()};sizeSlider.onchange=()=>onChange(value);sizeWrap.append(sizeLabel,sizeSlider);panel.append(sizeWrap);
 const preview=document.createElement('div');preview.className='gb-royal-preview gb-controller-theme-preview';preview.dataset.orientation='landscape';
 const text=document.createElement('span');text.lang='pa';text.className='gb-royal-sample';
 for(const line of ['ੴ','ਸਤਿ ਨਾਮੁ ਕਰਤਾ ਪੁਰਖੁ','ਨਿਰਭਉ ਨਿਰਵੈਰੁ','ਅਕਾਲ ਮੂਰਤਿ ਅਜੂਨੀ ਸੈਭੰ','ਗੁਰ ਪ੍ਰਸਾਦਿ ॥']){const row=document.createElement('span');row.textContent=line;text.append(row)}
 const frame=makeDecoration('gb-royal-preview-frame');preview.append(text,frame);
 const toolbar=document.createElement('div');toolbar.className='gb-theme-orientation';
 const orientation=document.createElement('select');orientation.id=panel.id+'-orientation';orientation.setAttribute('aria-label','Preview orientation');orientation.add(new Option('Landscape · ਆੜੀ','landscape'));orientation.add(new Option('Portrait · ਖੜ੍ਹੀ','portrait'));
 orientation.onchange=()=>{preview.dataset.orientation=orientation.value;frame._royalResize?.()};
 const full=document.createElement('button');full.type='button';full.textContent='Full screen preview';
 full.onclick=async()=>{try{const fn=preview.requestFullscreen||preview.webkitRequestFullscreen;if(fn){await fn.call(preview);return}}catch(_){}const url=new URL('theme-preview.html',location.href);url.searchParams.set('theme',JSON.stringify(value));url.searchParams.set('orientation',orientation.value);location.href=url.href;};
 toolbar.append(orientation,full);panel.append(toolbar,preview);
 const reset=document.createElement('button');reset.type='button';reset.textContent='Restore original theme';reset.onclick=()=>{value=normalize(null);sync();onChange(value)};panel.append(reset);
 function sync(){for(const key of Object.keys(choices)){fields[key].value=value[key];preview.dataset['royal'+key[0].toUpperCase()+key.slice(1)]=value[key]}sizeSlider.value=value.size;sizeLabel.textContent=value.size+'%';decorate(frame,value)}
 sync();container.append(panel);panel.open=!!options.open;return panel;
}
window.GurbaniRoyalTheme={install,normalize,choices,controllerEditor};
})();
