/* Connection lifecycle shared by controller, projection and book view. */
(function () {
  'use strict';
  // Open Relay publishes this static-auth secret for its free TURN service.
  // TURN credentials expire; WebRTC data remain end-to-end encrypted.
  async function iceConfig() {
    const iceServers = [
      {urls: 'stun:stun.l.google.com:19302'},
      {urls: 'stun:stun.cloudflare.com:3478'}
    ];
    try {
      if (!window.crypto || !window.crypto.subtle) return {iceServers};
      const username = String(Math.floor(Date.now() / 1000) + 86400) + ':gurbanisearch';
      const enc = new TextEncoder();
      const key = await window.crypto.subtle.importKey('raw', enc.encode('openrelayprojectsecret'), {name:'HMAC', hash:'SHA-1'}, false, ['sign']);
      const bytes = new Uint8Array(await window.crypto.subtle.sign('HMAC', key, enc.encode(username)));
      let raw = ''; for (const byte of bytes) raw += String.fromCharCode(byte);
      const credential = btoa(raw);
      iceServers.push({urls:[
        'turn:staticauth.openrelay.metered.ca:80?transport=udp',
        'turn:staticauth.openrelay.metered.ca:80?transport=tcp',
        'turn:staticauth.openrelay.metered.ca:443?transport=tcp',
        'turns:staticauth.openrelay.metered.ca:443?transport=tcp'
      ], username, credential});
    } catch (_) {} // Retain ordinary STUN connections if secure crypto is unavailable.
    return {iceServers};
  }
  const directManager = {
    start: function (options) {
      let current = null, timer = null, attempts = 0, opened = false, creating = false;
      const setStatus = message => options.onStatus(message);
      function schedule(delay) {
        if (timer) return;
        timer = setTimeout(() => { timer = null; retry(); }, delay);
      }
      function retry() {
        if (navigator.onLine === false) {
          setStatus('No internet — reconnecting automatically');
          schedule(5000); return;
        }
        if (current && !current.destroyed && current.open && !current.disconnected) return;
        if (current && !current.destroyed && current.disconnected && opened) {
          try { current.reconnect(); setStatus('Reconnecting…'); schedule(12000); return; }
          catch (_) { current.destroy(); }
        }
        if (current && !current.destroyed) current.destroy();
        create();
      }
      async function create() {
        if (creating) return;
        if (typeof window.RTCPeerConnection !== 'function') { setStatus('WebRTC unavailable. Update Android System WebView.'); return; }
        if (typeof Peer === 'undefined') { setStatus('Connection library unavailable — reopen app online'); schedule(10000); return; }
        setStatus('Connecting…'); opened = false; creating = true;
        const config = await iceConfig();
        creating = false;
        if (current && !current.destroyed) return;
        let p;
        try {
          p = current = new Peer(options.id(), config ? {debug: 0, secure:true, config} : {debug: 0, secure:true});
        } catch (error) {
          setStatus('Pairing could not start: ' + error.message);
          schedule(10000);
          return;
        }
        options.onPeer(p);
        p.on('open', () => {
          if (p !== current) return;
          opened = true; attempts = 0;
          if (timer) { clearTimeout(timer); timer = null; }
          options.onOpen();
        });
        p.on('connection', conn => { if (p === current) options.onConnection(conn); });
        p.on('disconnected', () => {
          if (p !== current) return;
          setStatus('Connection offline — reconnecting automatically'); schedule(1500);
        });
        p.on('close', () => {
          if (p !== current) return;
          setStatus('Connection closed — reconnecting automatically'); schedule(2500);
        });
        p.on('error', e => {
          if (p !== current) return;
          if (e.type === 'unavailable-id') {
            current = null; p.destroy(); options.onCollision(); schedule(7000); return;
          }
          if (e.type === 'peer-unavailable') {
            options.onTargetUnavailable(e); return;
          }
          if (e.type === 'network' || e.type === 'socket-error' || e.type === 'socket-closed' || e.type === 'server-error') {
            current = null; p.destroy();
            setStatus('Connection server unavailable — retrying; check internet');
            schedule(Math.min(30000, 3000 * Math.pow(2, Math.min(attempts++, 3))));
          } else if (e.type === 'browser-incompatible') {
            if (timer) { clearTimeout(timer); timer = null; }
            setStatus('WebRTC unavailable. Update Android System WebView.');
          } else {
            setStatus('Connection error: ' + (e.message || e.type || 'unknown'));
          }
        });
        schedule(15000); // Recover a signalling attempt that never reports success or failure.
      }
      addEventListener('online', () => { if (timer) {clearTimeout(timer); timer = null} retry(); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden && (!current || current.disconnected || current.destroyed)) retry(); });
      create();
      return {retry};
    }
  };

  // HTTPS mailbox is independent of WebRTC/NAT. It carries data only;
  // media calls remain on PeerJS. Nearby and system casting are unchanged.
  const relayUrl='https://sangat-view-live.gamesplanet.chatgpt.site/pairing-relay/v1';
  const relayId=/^gurbani-(control|projection)-v1-\d{5}$/;
  const hex=n=>Array.from(window.crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
  function hybrid(options){
    const id=options.id();
    let proof=hex(32);
    try { const key='gb-relay-proof-'+id; proof=localStorage.getItem(key)||proof; localStorage.setItem(key,proof); }catch(_){}
    let raw=null,relayReady=false,lastPoll=0,ready=false,ack=0,polling=false;
    const links=new Map(),events=new Map();
    const dispatch=(map,k,v)=>{for(const f of map.get(k)||[])try{f(v)}catch(e){console.error(e)}};
    const add=(map,k,f)=>{if(!map.has(k))map.set(k,[]);map.get(k).push(f)};
    async function request(body){
      const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),5000);
      try {
        const r=await fetch(relayUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,proof,...body}),signal:abort.signal,cache:'no-store'});
        if(!r.ok)throw Error('Relay '+r.status);
        return await r.json();
      }finally{clearTimeout(timer)}
    }
    function online(){
      const now=!!(relayReady||raw?.open&&!raw.disconnected&&!raw.destroyed);
      if(now&&!ready){ready=true;options.onOpen()}
      else if(!now&&ready){ready=false;options.onStatus('Offline — reconnecting automatically')}
    }
    const facade={
      get open(){return relayReady||!!raw?.open&&!raw.disconnected&&!raw.destroyed},
      get disconnected(){return !this.open}, get destroyed(){return false}, id,
      on(k,f){add(events,k,f)},
      connect(target,opt={}){
        if(!relayId.test(target)||target.split('-')[1]===id.split('-')[1])return raw?.connect(target,opt)||failed(target,opt);
        const link=make(target,hex(16),opt.metadata);
        links.set(link.connectionId,link);
        if(relayReady) {
          link.transmit('offer',opt.metadata||{}).then(()=>{
            if(link.destroyed)return;
            link.deadline=setTimeout(()=>{if(!link.open&&!link.destroyed)link.direct(opt)},6500);
          }).catch(()=>link.direct(opt));
        } else link.direct(opt);
        return link;
      },
      call(...args){return raw?.open&&!raw.disconnected?raw.call(...args):null}
    };
    function failed(target,opt){const c=make(target,hex(16),opt.metadata);setTimeout(()=>c.fail('Connection server unavailable'),0);return c}
    function make(target,connectionId,metadata){
      const h=new Map();let chain=Promise.resolve(),direct=null,mode='relay',waiting=[];
      const c={peer:target,connectionId,metadata:metadata||{},open:false,destroyed:false,relay:true,
        on(k,f){add(h,k,f)}, emit(k,v){dispatch(h,k,v)},buffer(data){if(waiting.length<32)waiting.push(data)},
        transmit(kind,payload){return request({action:'send',to:target,link:connectionId,kind,payload})},
        opened(){if(this.destroyed||this.open)return;clearTimeout(this.deadline);this.open=true;this.emit('open');for(const data of waiting.splice(0))this.emit('data',data)},
        direct(opt){
          if(this.destroyed||this.open||direct)return;
          clearTimeout(this.deadline);links.delete(connectionId);mode='direct';this.relay=false;
          // Cancel any pending remote relay offer before switching transports.
          this.transmit('close',null).catch(()=>{});
          if(!raw?.open||raw.disconnected){this.fail('Target not reachable — check both devices');return}
          try{direct=raw.connect(target,opt)}catch(e){this.fail(e.message);return}
          direct.on('open',()=>this.opened());direct.on('data',m=>this.emit('data',m));
          direct.on('close',()=>this.finish());direct.on('error',e=>this.fail(e.message));
        },
        send(payload){
          if(!this.open||this.destroyed)return;
          if(mode==='direct'){direct?.send(payload);return}
          chain=chain.then(()=>this.transmit('data',payload)).catch(e=>this.fail(e.message));
        },
        fail(message){if(this.destroyed)return;this.emit('error',{message});this.finish()},
        finish(){if(this.destroyed)return;this.destroyed=true;this.open=false;clearTimeout(this.deadline);links.delete(connectionId);try{direct?.close()}catch(_){}this.emit('close')},
        close(){if(this.destroyed)return;if(mode==='relay')chain.then(()=>this.transmit('close',null)).catch(()=>{});this.finish()}
      };
      return c;
    }
    function receive(m){
      let c=links.get(m.link);
      if(m.kind==='offer'){
        if(c||!relayId.test(m.sender)||links.size>=32)return;
        let metadata;try{metadata=JSON.parse(m.payload)}catch{return}
        c=make(m.sender,m.link,metadata);links.set(m.link,c);
        options.onConnection(c);
        c.transmit('accept',null).then(()=>c.opened()).catch(e=>c.fail(e.message));
      }else if(c&&c.peer===m.sender){
        if(m.kind==='accept')c.opened();
        else if(m.kind==='close')c.finish();
        else if(m.kind==='data'){try{const data=JSON.parse(m.payload);if(c.open)c.emit('data',data);else c.buffer(data)}catch(_){}}
      }
    }
    async function poll(){
      if(polling)return;polling=true;
      try{
        const r=await request({action:'poll',ack});lastPoll=Date.now();relayReady=true;online();
        for(const m of r.messages||[]){if(m.seq<=ack)continue;receive(m);ack=m.seq}
      }catch(_){
        if(Date.now()-lastPoll>12000){relayReady=false;for(const c of [...links.values()])c.finish();online()}
      }finally{polling=false;setTimeout(poll,links.size?700:1800)}
    }
    options.onPeer(facade);
    const direct=directManager.start({...options,
      onPeer:p=>{raw=p;p.on('call',c=>dispatch(events,'call',c));},
      onOpen:()=>{const already=ready;online();if(already)options.onOpen()},
      onStatus:m=>{online();if(!relayReady)options.onStatus(m)},
      onCollision:()=>{if(!relayReady)options.onStatus('Code busy — retrying; choose a new code if needed')},
      onTargetUnavailable:e=>options.onTargetUnavailable(e)
    });
    poll();
    addEventListener('online',poll);
    return {retry(){direct.retry();poll()}};
  }
  window.GurbaniPeer={start(options){
    if(relayId.test(options.id())&&window.crypto?.getRandomValues&&typeof fetch==='function')return hybrid(options);
    return directManager.start(options);
  }};

})();

