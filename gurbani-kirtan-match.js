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
 for(const size of [Math.min(words.length,8),6,4]){
  if(size>words.length)continue;
  for(let i=words.length-size;i>=0&&out.length<12;i--){
   const q=words.slice(i,i+size).join(' ');
   if(!out.includes(q))out.push(q);
   if(size===8&&out.length>=3)break;
   if(size===6&&out.length>=6)break;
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
