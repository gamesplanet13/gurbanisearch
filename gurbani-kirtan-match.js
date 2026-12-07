/* First-pass live Kirtan matching. Transcripts are never projected without selection. */
(function(root){
'use strict';
function normalize(text){
 return String(text||'').normalize('NFC').replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/[^\u0A00-\u0A7F\s]/g,' ').replace(/[੦-੯]/g,' ').replace(/\s+/g,' ').trim();
}
function phrases(text){
 const words=normalize(text).split(' ').filter(Boolean).slice(-18);
 if(words.length<4)return [];
 const out=[];
 // Mix long and short windows so a single misheard word cannot block every query.
 for(const size of [...new Set([Math.min(words.length,8),4,6])]){
  if(size>words.length)continue;
  const offsets=[words.length-size,0,Math.floor((words.length-size)/2)];
  for(const i of offsets){
   const q=words.slice(i,i+size).join(' ');
   if(!out.includes(q))out.push(q);
  }
 }
 return out;
}
function rank(text,row){
 const a=normalize(text).split(' ').filter(Boolean), b=normalize(row).split(' ').filter(Boolean);
 let best=0;
 for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
  let n=0;while(i+n<a.length&&j+n<b.length&&a[i+n]===b[j+n])n++;
  if(n>best)best=n;
 }
 return best>=4?best*10+Math.min(a.length,b.length):0;
}
root.GurbaniKirtanMatch={normalize,phrases,rank};
if(typeof module==='object'&&module.exports)module.exports=root.GurbaniKirtanMatch;
})(typeof window==='undefined'?globalThis:window);
