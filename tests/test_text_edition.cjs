const assert = require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'gurbani-text-edition.js'),'utf8'),ctx);
const e=ctx.window.GurbaniTextEdition;
const expected=[
'ਸਚਾ ਅਮਰ ਗੋਬਿੰਦ ਦਾ ਸੁਣ ਗੁਰੂ ਪਿਆਰੇ ॥',
'ਸਤਿ ਸੰਗਤਿ ਮੇਲਾਪ ਕਰਿ ਪੰਚ ਦੂਤ ਸੰਘਾਰੇ ॥',
'ਵਿਚਿ ਸੰਗਤਿ ਢੋਈ ਨਾ ਲਹਨਿ ਜੋ ਖਸਮੁ ਵਿਸਾਰੇ ॥',
'ਗੁਰਸਿਖਾਂ ਮਥੇ ਉਜਲੇ ਸਚੇ ਦਰਬਾਰੇ ॥',
'ਹਰਿ ਗੁਰੂ ਗੋਬਿੰਦ ਧਿਆਈਐ ਸਚਿ ਅੰਮ੍ਰਿਤ ਵੇਲਾ ॥',
'ਵਾਹ ਵਾਹ ਗੋਬਿੰਦ ਸਿੰਘ ਆਪੇ ਗੁਰ ਚੇਲਾ ॥੨॥'];
for(const item of e.corrections){assert.equal(e.text(item.before,{verseId:item.id,shabadId:'D45'}),item.after);assert.equal(e.text(item.after),item.after);assert.equal(e.text(item.before,{source:{sourceId:'G'}}),e.plain(item.before));}
assert.equal(e.text('ਗੁਰਮੁਖਿ; ਬਾਣੀ ਅਘੜੁ. ਘੜਾਵੈ ॥'),'ਗੁਰਮੁਖਿ ਬਾਣੀ ਅਘੜੁ ਘੜਾਵੈ ॥');
assert.equal(e.text('ਗੁਰਮੁਖਿ ਰੋਮਿ ਰੋਮਿ ਹਰਿ ਧਿਆਵੈ ॥'),'ਗੁਰਮੁਖਿ ਰੋਮਿ ਰੋਮਿ ਹਰਿ ਧਿਆਵੈ ॥');
const bundle=path.join(root,'data/bundled-gurbani');
if(fs.existsSync(path.join(bundle,'index.json'))){
 const read=p=>JSON.parse(fs.readFileSync(path.join(bundle,p),'utf8'));
 const manifest=read('index.json');assert.equal(manifest.pages,1430);
 const refs=read('shabads.json');const group=read(refs.D45).lines.filter(r=>r.shabadId==='D45');assert.deepEqual(group.map(r=>r.verse.unicode),expected);
 for(const row of group.filter(r=>r.originalVerse))assert.ok(!row.translation&&!row.transliteration);
 const page=read('G/941.json')['941'];assert.ok(page.some(r=>r.verse.unicode==='ਗੁਰਮੁਖਿ ਬਾਣੀ ਅਘੜੁ ਘੜਾਵੈ ॥'));assert.ok(page.some(r=>r.verse.unicode==='ਗੁਰਮੁਖਿ ਰੋਮਿ ਰੋਮਿ ਹਰਿ ਧਿਆਵੈ ॥'));
 for(const [source,count] of Object.entries(manifest.sources)){
  const records=read(`search/${source}.json`);assert.equal(records.length,count);const parts=new Map();
  for(const [line,ref,index] of records){const part=source==='G'?`G/${1+20*Math.floor((ref-1)/20)}.json`:ref.slice('bundled:'.length);if(!parts.has(part))parts.set(part,read(part));const doc=parts.get(part);const row=source==='G'?doc[ref][index]:doc.lines[index];assert.equal(line,row.verse.unicode);assert.ok(line.trim());}
 }
 console.log('Every generated search reference matches its stored scripture line');
}
console.log('Both screenshot examples and scoped plain reading passed');
