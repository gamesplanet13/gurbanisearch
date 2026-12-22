const assert=require('assert'),fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const code=fs.readFileSync(require('node:path').join(__dirname,'../gurbani-peer-manager.js'),'utf8');
class FakePeer{constructor(id,opts){this.id=id;this.opts=opts;this.destroyed=false;this.open=false;this.disconnected=false;this.handlers={};FakePeer.last=this}on(k,f){this.handlers[k]=f}destroy(){this.destroyed=true}}
const ctx={window:{crypto:crypto.webcrypto,RTCPeerConnection:function(){}},crypto:crypto.webcrypto,Peer:FakePeer,TextEncoder,Uint8Array,Promise,Math,Date,String,btoa:s=>Buffer.from(s,'binary').toString('base64'),navigator:{onLine:true},addEventListener(){},document:{addEventListener(){}},setTimeout(){return 1},clearTimeout(){},console};vm.createContext(ctx);vm.runInContext(code,ctx);
const directTest=(async()=>{let opened=0;ctx.window.GurbaniPeer.start({id:()=> 'gurbani-projection-v1-12345',onStatus(){},onPeer(){},onOpen(){opened++},onConnection(){},onCollision(){},onTargetUnavailable(){}});for(let i=0;i<100&&!FakePeer.last;i++)await new Promise(r=>setTimeout(r,5));assert(FakePeer.last,'peer created');const turn=FakePeer.last.opts.config.iceServers.find(x=>x.username);assert(turn);assert(turn.urls.some(x=>x.startsWith('turns:')));const expected=crypto.createHmac('sha1','openrelayprojectsecret').update(turn.username).digest('base64');assert.equal(turn.credential,expected);FakePeer.last.handlers.open();assert.equal(opened,1);console.log('Relay credentials, ICE configuration, peer startup passed')})();

async function hybridTest(){
 const peers=new Map(),mail=new Map();let seq=0;
 const fetch=async(_url,o)=>{
  const b=JSON.parse(o.body);
  if(b.action==='poll'){
   peers.set(b.id,true);
   const rows=(mail.get(b.id)||[]).filter(x=>x.seq>b.ack);mail.set(b.id,rows);
   return {ok:true,json:async()=>({messages:rows})};
  }
  if(!peers.has(b.to))return {ok:false,status:404};
  const rows=mail.get(b.to)||[];rows.push({seq:++seq,sender:b.id,link:b.link,kind:b.kind,payload:JSON.stringify(b.payload??null)});mail.set(b.to,rows);return {ok:true,json:async()=>({ok:true})};
 };
 const timers=new Set();
 function make(id,receive){
  let result;
  const window={crypto:crypto.webcrypto,RTCPeerConnection:function(){}};
  const sandbox={...ctx,window,fetch,AbortController,localStorage:{getItem(){},setItem(){}},setTimeout(fn,ms){const t=setTimeout(()=>{timers.delete(t);fn()},Math.max(1,Math.floor(ms/20)));timers.add(t);return t},clearTimeout(t){timers.delete(t);clearTimeout(t)}};
  vm.createContext(sandbox);vm.runInContext(code,sandbox);
  sandbox.window.GurbaniPeer.start({id:()=>id,onStatus(){},onPeer:p=>result=p,onOpen(){},onConnection:receive,onCollision(){},onTargetUnavailable(){}});
  return ()=>result;
 }
 const wait=async(fn)=>{for(let i=0;i<200;i++){if(fn())return;await new Promise(r=>setTimeout(r,5))}throw Error('hybrid test timeout')};
 try{
  const a=make('gurbani-control-v1-12345',()=>{});
  let got;
  const b=make('gurbani-projection-v1-54321',c=>{c.on('data',m=>{got=m;c.send({type:'pong'})})});
  await wait(()=>a()?.open&&b()?.open);
  const link=a().connect('gurbani-projection-v1-54321',{metadata:{controller:'12345'}});
  let pong=false;link.on('data',m=>{pong=m.type==='pong'});link.on('open',()=>link.send({type:'project',content:{verse:'ੴ'}}));
  await wait(()=>pong);assert.equal(got.content.verse,'ੴ');assert.equal(link.relay,true);
  link.close();console.log('HTTPS data-channel pairing and bidirectional data passed without WebRTC');
 }finally{for(const t of timers)clearTimeout(t)}
}
directTest.then(hybridTest).catch(e=>{console.error(e);process.exitCode=1});
