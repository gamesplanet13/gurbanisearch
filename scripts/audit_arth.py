import tomllib, collections, json, sys
from pathlib import Path
root=Path(sys.argv[1])
def read(p):return tomllib.loads(p.read_text())
def ids(kind,i):
 p=root/kind/i[0]/i[:2]/(i+".toml") if kind=="lines" else root/kind/i[0]/(i+".toml")
 return read(p if p.exists() else root/kind/(i+".toml"))
def report(lines):
 counts=collections.Counter()
 for i in set(lines):
  d=ids('lines',i)
  keys=set()
  for x in d['content']:
   if x['type']=='translation' and x.get('data'):
    keys.add(x.get('language',x.get('lang','?')))
    keys.update(x.get('assets',[]))
  counts.update(keys)
 return {'total':len(set(lines)),**dict(counts)}
for p in sorted((root/'sources').glob('*.toml')):
 ls=[i for s in read(p)['sections'] for g in ids('sections',s).get('lineGroups',[]) for i in ids('line-groups',g).get('lines',[])]
 print(p.stem,json.dumps(report(ls)),flush=True)
for p in sorted((root/'banis').glob('*.toml')):
 ls=[i for s in read(p)['sections'] for i in s['lines']]
 print(p.stem,json.dumps(report(ls)),flush=True)
