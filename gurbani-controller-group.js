/* Independent, read-only group distribution over the existing Controller peer.
 A group is a star: one master, several followers. Never relay from follower to master. */
(function(root){
'use strict';
const PREFIX='gurbani-control-v1-', GROUP='gurbani-controller-group-v1', OBS='gurbani-obs-reader-v1';
const validCode=v=>typeof v==='string'&&/^\d{5}$/.test(v);
const validIdentity=v=>typeof v==='string'&&/^[a-f0-9]{24}$/.test(v);
function safeSend(c,m){try{if(c?.open){c.send(m);return true}}catch(_){}return false}
function validContent(v){return v===null||!!v&&typeof v==='object'&&typeof v.verse==='string'&&v.verse.length<=20000&&(!v.bookLines||Array.isArray(v.bookLines)&&v.bookLines.length<=10000)}
function create(o){
 let target=validCode(o.savedTarget)&&o.savedTarget!==o.code()?o.savedTarget:'',up=null,accepted=false,receivedAt=0,openedAt=0;
 const followers=new Map(),readers=new Set(),pending=new Set();
 function state(){o.changed?.({target,linked:accepted,followers:[...followers.keys()],obs:readers.size})}
 function close(c){try{c?.close()}catch(_){}}
 function dropUp(){const c=up;up=null;accepted=false;receivedAt=0;close(c);state()}
 function snapshot(c){const v=o.current();safeSend(c,{type:'group-content',content:validContent(v)?v:null})}
 function obsSnapshot(c){const v=o.current();safeSend(c,{type:'obs-content',content:validContent(v)?v:null,settings:o.obsSettings()})}
 function sendContent(v){if(target||!validContent(v))return 0;let n=0;for(const c of followers.values())if(safeSend(c,{type:'group-content',content:v}))n++;for(const c of readers)if(safeSend(c,{type:'obs-content',content:v,settings:o.obsSettings()}))n++;return n}
 function refreshObs(v=o.current()){for(const c of readers)safeSend(c,{type:'obs-content',content:validContent(v)?v:null,settings:o.obsSettings()})}
 function attachInbound(c,kind){
  if(pending.size+followers.size+readers.size>=32){close(c);return}
  pending.add(c);let approved=false,code='',last=Date.now();
  const drop=()=>{pending.delete(c);readers.delete(c);if(followers.get(code)===c)followers.delete(code);state()};
  c.on('close',drop);c.on('error',()=>{drop();close(c)});
  c.on('data',m=>{
   if(!m||typeof m!=='object')return;last=Date.now();c.gbGroupLast=last;
   if(!approved){
    if(kind===GROUP){
     code=c.peer?.startsWith(PREFIX)?c.peer.slice(PREFIX.length):'';
     if(m.type!=='group-join'||target||!validCode(code)||code===o.code()||!validIdentity(m.identity)||!o.approve(code,m.identity)){
      safeSend(c,{type:'group-rejected'});setTimeout(()=>close(c),150);return
     }
     const old=followers.get(code);if(old&&old!==c)close(old);
     followers.set(code,c);approved=true;pending.delete(c);safeSend(c,{type:'group-accepted'});snapshot(c);state();
    }else if(m.type==='obs-join'){
     approved=true;pending.delete(c);readers.add(c);obsSnapshot(c);state();
    }
    return;
   }
   if(m.type==='group-ping'||m.type==='obs-ping')safeSend(c,{type:'group-pong'});
   else if(kind===GROUP&&m.type==='group-snapshot')snapshot(c);
   else if(kind===OBS&&m.type==='obs-snapshot')obsSnapshot(c);
   // No incoming selection, settings or screen-control command is accepted.
  });
  setTimeout(()=>{if(!approved)close(c)},20000);
 }
 function accept(c){const kind=c.metadata?.type;if(kind!==GROUP&&kind!==OBS)return false;attachInbound(c,kind);return true}
 function connect(){
  if(!target||target===o.code()||up)return;
  const p=o.peer();if(!p?.open||p.disconnected||p.destroyed)return;
  attachUp(p.connect(PREFIX+target,{reliable:true,metadata:{type:GROUP}}));
 }
 function attachUp(c){
  up=c;openedAt=Date.now();state();
  const lost=()=>{if(up===c)dropUp()};
  c.on('close',lost);c.on('error',lost);
  const join=()=>safeSend(c,{type:'group-join',identity:o.identity});
  c.on('open',join);if(c.open)join();
  c.on('data',m=>{
   if(up!==c||!m||typeof m!=='object')return;
   receivedAt=Date.now();
   if(m.type==='group-rejected'){target='';o.save('');dropUp();o.status?.('Master declined linking.');return}
   if(m.type==='group-accepted'){accepted=true;state();return}
   if(!accepted)return;
   if(m.type==='group-content'&&validContent(m.content)){
    o.receive(m.content);refreshObs(m.content);
   }
  });
 }
 function tick(){
  const now=Date.now();
  if(up&&(!accepted&&now-openedAt>25000||accepted&&now-receivedAt>26000))dropUp();
  if(up?.open&&accepted)safeSend(up,{type:'group-ping'});
  if(!up)connect();
  for(const c of [...followers.values(),...readers])if(!c.open||now-(c.gbGroupLast||now)>35000)close(c);
 }
 return {accept,connect,tick,isFollower:()=>!!target,send:sendContent,refreshObs,
  follow(code){
   if(!validCode(code)||code===o.code()){o.status?.('Enter a different 5-digit Master Controller code.');return false}
   if(followers.size){o.status?.('Remove linked controllers before joining another master.');return false}
   if(target===code){connect();return true}
   target=code;o.save(target);dropUp();connect();return true
  },
  nearby(c,code,incoming){
   if(incoming){attachInbound(c,GROUP);return}
   if(!validCode(code)||code===o.code()||followers.size){close(c);return}
   target=code;o.save(code);dropUp();attachUp(c);
  },
  leave(){target='';o.save('');dropUp()},
  remove(code){const c=followers.get(code);if(c){safeSend(c,{type:'group-rejected'});followers.delete(code);setTimeout(()=>close(c),150);state()}},
  changed:state,
  unavailable(error){if(up&&!up.nearby&&String(error?.message||'').includes(PREFIX+target))dropUp()},
  counts:()=>({followers:followers.size,obs:readers.size})
 };
}
root.GurbaniControllerGroup={create,PREFIX,GROUP,OBS,validCode,validContent};
})(typeof window==='undefined'?globalThis:window);
