#!/usr/bin/env python3
"""Audit generated text vs an authorized legacy SQLite reference (read-only).
Counts exact normalized matches; mismatches can be alternate readings, segmentation,
legacy encoding differences, or missing coverage. Never autocorrect them.
"""
import argparse, json, sqlite3
from collections import Counter, defaultdict
from pathlib import Path
from import_legacy_arth import decode, key, load_rows, SOURCE


def audit(db, corpus):
    reference, current = defaultdict(Counter), defaultdict(Counter)
    manifest=json.loads((corpus/'index.json').read_text(encoding='utf-8'))
    with sqlite3.connect(db.resolve().as_uri()+'?mode=ro',uri=True) as conn:
        for source, page, text in conn.execute('SELECT scripture,page,gurmukhi FROM scriptures ORDER BY _id'):
            src=SOURCE.get(source)
            if not src: continue
            index=(src,page if src=='G' else None)
            reference[index][key(decode(text))]+=1
    for row in load_rows(corpus):
        src=row['source']['sourceId']
        if src=='S':src='B'
        index=(src,row.get('pageNo') if src=='G' else None)
        text=row['verse']['unicode']
        current[index][key(text)]+=1
    stats=defaultdict(Counter); discrepancies=[]
    for index in sorted(reference.keys() | current.keys()):
        src,page=index; a,b=reference[index],current[index]
        match=sum((a&b).values()); match-=min(a.get('',0),b.get('',0))
        total_a,total_b=sum(a.values()),sum(b.values())
        stats[src].update({'reference_lines':total_a,'current_lines':total_b,'exact_normalized_matches':match,'reference_unmatched':total_a-match,'current_unmatched':total_b-match})
        if total_a!=match or total_b!=match:
            discrepancies.append({'source':src,'ang':page,'reference_unmatched':total_a-match,'current_unmatched':total_b-match})
    return {'reference':'User-supplied gurbani-searcher-master.zip (2015), resources/gurbani.db','edition':manifest.get('textEdition'), 'method':'Multiset exact normalized match after legacy character decoding; SGGS compared within each Ang. Other sources compared by source, with BGS grouped with BGV. Unmatched is NOT proof of an error. No automatic substitution.', 'sources':dict(stats), 'groups_with_unmatched':discrepancies}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('database',type=Path);p.add_argument('corpus',type=Path);p.add_argument('report',type=Path);a=p.parse_args()
    report=audit(a.database,a.corpus);a.report.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(report['sources'],indent=2))
