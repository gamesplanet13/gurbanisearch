/* Plain scripture reading: retain word/vowel signs and Gurbani danda, not editorial vishraam.
 * The explicit variant below is a user-supplied reference transcription, Vaar 41, Pauri 2.
 * It does not establish textual authority for other manuscripts or editions. */
(function(root){
  const corrections = /* EDITION_DATA_BEGIN */ [
    {"id":"RLR6","group":"D45","before":"ਸਚਾ ਅਮਰ ਗੋਬਿੰਦ ਕਾ; ਸੁਣ ਗੁਰੂ ਪਿਆਰੇ ॥","after":"ਸਚਾ ਅਮਰ ਗੋਬਿੰਦ ਦਾ ਸੁਣ ਗੁਰੂ ਪਿਆਰੇ ॥"},
    {"id":"B439","group":"D45","before":"ਗੁਰਮੁਖਿ ਮਥੇ ਉਜਲੇ; ਸਚੇ ਦਰਬਾਰੇ ॥","after":"ਗੁਰਸਿਖਾਂ ਮਥੇ ਉਜਲੇ ਸਚੇ ਦਰਬਾਰੇ ॥"},
    {"id":"46S3","group":"D45","before":"ਹਰਿ ਗੁਰੁ ਗੋਬਿੰਦ ਧਿਆਈਐ; ਸਚਿ ਅੰਮ੍ਰਿਤ ਵੇਲਾ ॥","after":"ਹਰਿ ਗੁਰੂ ਗੋਬਿੰਦ ਧਿਆਈਐ ਸਚਿ ਅੰਮ੍ਰਿਤ ਵੇਲਾ ॥"},
    {"id":"C2N5","group":"D45","before":"ਵਾਹ ਵਾਹ ਗੋਬਿੰਦ ਸਿੰਘ; ਆਪੇ ਗੁਰੁ ਚੇਲਾ ॥੨॥","after":"ਵਾਹ ਵਾਹ ਗੋਬਿੰਦ ਸਿੰਘ ਆਪੇ ਗੁਰ ਚੇਲਾ ॥੨॥"}
  ] /* EDITION_DATA_END */;
  const plain = value => String(value||'').replace(/[;,\.](?=\s|$)/gu,'').replace(/\s+/gu,' ').trim();
  const key = value => plain(value).normalize('NFC').replace(/\s/g,'');
  const byText = new Map(corrections.map(row=>[key(row.before),row]));
  function variant(value,row){
    const match=byText.get(key(value));
    if(!match)return null;
    // Only a full-line match: never replace words elsewhere in Gurbani.
    const group=row?.shabadId;
    if(group==='D45' || String(row?.verseId||'')===match.id)return match;
    const source=String(row?.source?.sourceId||'');
    if(source && !['B','S'].includes(source))return null;
    return match;
  }
  function text(value,row){return variant(value,row)?.after||plain(value)}
  const api={text,plain,variant,corrections};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.GurbaniTextEdition=api;
})(typeof window!=='undefined'?window:null);
