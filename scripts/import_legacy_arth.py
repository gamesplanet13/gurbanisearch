#!/usr/bin/env python3
"""Convert an existing, authorised user-supplied 2015 scriptures SQLite DB into exact-ID offline Arth JSON.
No network requests, no fuzzy translations, no editing of original Gurbani.
"""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
import sqlite3
import unicodedata

# Legacy GurbaniAkhar character encodings follow the Shabad OS gurmukhi-utils
# mapping (https://github.com/shabados/gurmukhi-utils/blob/main/src/unicode.rs).
ASCII = dict(zip("abcdefghijklmnopqrstuvwxyz", "ੳਬਚਦੲਡਗਹਿਜਕਲਮਨੋਪਤਰਸਟੁਵਾਣੇਜ਼"))
ASCII.update(dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ", "ਅਭਛਧਓਢਘਹੀਝਖਲ਼ੰਂੌਫਥਰਸ਼ਠੂੜਾਂਯੈਗ਼")))
ASCII.update({'H':'੍ਹ','R':'੍ਰ','W':'ਾਂ','X':'ਯ','Y':'ੈ','Z':'ਗ਼','\\':'ਞ','|':'ਙ','`':'ੱ','~':'ੱ','@':'ੑ','^':'ਖ਼','&':'ਫ਼','†':'੍ਟ','ü':'ੁ','®':'੍ਰ','´':'ੵ','¨':'ੂ','µ':'ੰ','æ':'਼','¡':'ੴ','ƒ':'ਨੂੰ','œ':'੍ਤ','Í':'੍ਵ','Ï':'ੵ','Ò':'॥','Ú':'ਃ','ˆ':'ਂ','˜':'੍ਨ','§':'੍ਹੂ','¤':'ੱ','ç':'੍ਚ','Î':'੍ਯ','ï':'ਯ','î':'੍ਯ','Æ':'','Ø':'','ÿ':'','Œ':'','‰':'','Ó':'','Ô':'','[':'।',']':'॥'})
ASCII.update({str(i):chr(0x0a66+i) for i in range(10)})

def decode(text):
    text=re.sub(r'i([a-zA-Z|^&Îîï])',r'\1i',text)
    text=text.replace('<>','ੴ').replace('<','ੴ').replace('Åå','ੴ').replace('Å','ੴ').replace('å','ੴ')
    return ''.join(ASCII.get(ch,ch) for ch in text)

def key(text):
    # Ignore publication punctuation, whitespace, variation selectors and line numbers,
    # not the actual consonants or vowel signs. Reject unfamiliar textual characters.
    for a,b in [('ੳੁ','ਉ'),('ੳੂ','ਊ'),('ੳੋ','ਓ'),('ੲਿ','ਇ'),('ੲੀ','ਈ'),('ੲੇ','ਏ'),('ਅਾ','ਆ'),('ਅੈ','ਐ'),('ਅੌ','ਔ'),('︀︁ਯ','੍ਯ'),('︀ਯ','੍ਯ'),('︁ਯ','ਯ')]:
        text=text.replace(a,b)
    text=unicodedata.normalize('NFC',text)
    out=[]
    for ch in text:
        o=ord(ch)
        if 0x0a00<=o<=0x0a7f and not 0x0a66<=o<=0x0a6f:
            out.append(ch)
        elif ch.isspace() or ch.isdecimal() or unicodedata.category(ch)[0] in 'PZS' or ch in '\u200c\u200d\ufe00\ufe01':
            continue
        else:
            return ''
    return ''.join(out)

SOURCE={'sggs':'G','dgs':'D','bgv':'B','kbg':'B','bnl':'N','misc':'P'}

def load_rows(root):
    for f in sorted(root.glob('*/*.json')):
        if f.parent.name in ('search','banis'):continue
        doc=json.loads(f.read_text(encoding='utf-8'))
        if f.parent.name=='G':
            for rows in doc.values():
                yield from rows
        else:
            yield from doc['lines']

def build(db,root):
    canonical=defaultdict(list)
    for row in load_rows(root):
        source=row['source']['sourceId']
        if source=='S':source='B'
        text=row['verse']['unicode']; k=key(text)
        if len(k)<5:continue
        canonical[(source,row.get('pageNo') if source=='G' else None,k)].append(row)
    matches=defaultdict(set)
    stats=Counter()
    connection=sqlite3.connect(db.resolve().as_uri()+'?mode=ro',uri=True)
    for source,page,text,arth in connection.execute("SELECT scripture,page,gurmukhi,translation FROM scriptures WHERE trim(coalesce(translation,''))<>''"):
        source=SOURCE.get(source)
        k=key(decode(text)); lookup=(source,page if source=='G' else None,k)
        if len(k)<5 or not source:continue
        rows=canonical.get(lookup,[])
        if not rows:continue
        stats['matched_legacy_rows']+=1
        for row in rows:matches[row['verseId']].add(arth.strip())
    output=[];seen=set()
    for row in load_rows(root):
        i=row['verseId']
        if i in seen:continue
        seen.add(i)
        values=matches.get(i,set())
        if len(values)!=1:continue
        output.append({'verseId':i,'text':row['verse']['unicode'],'translation':{'english':next(iter(values))},'sources':{'english':'User-supplied gurbani-searcher 2015 SQLite database'}})
        stats[row['source']['sourceId']]+=1
    return {'schema':'gurbani-arth-v1','citation':'User-supplied gurbani-searcher-master.zip (2015), resources/gurbani.db', 'rows':output,'coverage':{'english':len(output)},'matched_sources':dict(stats)}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('database',type=Path);p.add_argument('bundled_corpus',type=Path);p.add_argument('output',type=Path)
    a=p.parse_args()
    result=build(a.database,a.bundled_corpus)
    a.output.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(result['coverage'], result['matched_sources'])
