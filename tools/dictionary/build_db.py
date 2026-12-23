import sqlite3, re, json, collections
c=sqlite3.connect('jamdict.db')
rows=json.load(open('rows.json')) if False else None
import subprocess, sys
exec(open('validate.py').read().split("print(len(rows)")[0])   # reuse parsing -> rows
kanji_by=collections.defaultdict(list); kana_by=collections.defaultdict(list)
for _,i,t in c.execute("select ID,idseq,text from Kanji"): kanji_by[i].append(t)
for _,i,t,nk in c.execute("select ID,idseq,text,nokanji from Kana"): kana_by[i].append(t)
pri=collections.defaultdict(set)
for i,t in c.execute("select k.idseq,p.text from Kanji k join KJP p on p.kid=k.ID"): pri[i].add(t)
for i,t in c.execute("select a.idseq,p.text from Kana a join KNP p on p.kid=a.ID"): pri[i].add(t)
senses=collections.defaultdict(list)
for sid,i in c.execute("select ID,idseq from Sense order by ID"): senses[i].append(sid)
gl=collections.defaultdict(list)
for sid,t in c.execute("select sid,text from SenseGloss where lang='eng' order by rowid"): gl[sid].append(t)
pos=collections.defaultdict(list); misc=collections.defaultdict(set)
for sid,t in c.execute("select sid,text from pos"): pos[sid].append(t)
for sid,t in c.execute("select sid,text from misc"): misc[sid].add(t)
def en_of(i, n_sense=2, n_gloss=3, maxlen=64):
    out=[]
    for s in senses[i][:n_sense]:
        out+=gl[s][:n_gloss]
    seen=[];[seen.append(x) for x in out if x not in seen]
    s='; '.join(seen)
    return s if len(s)<=maxlen else s[:maxlen].rsplit(';',1)[0] if ';' in s[:maxlen] else s[:maxlen]
def verbish(i):
    ps=[p for s in senses[i] for p in pos[s]]
    return any(('verb' in p.lower() and 'adverb' not in p.lower() and 'suru' not in p.lower()) or p.lower().startswith('godan') or p.lower().startswith('ichidan') for p in ps)
def adjish(i):
    ps=[p for s in senses[i] for p in pos[s]]
    return any(p.startswith('adjective (keiyoushi)') for p in ps)
CATMAP={'ppl':'people','place':'place','verb':'verb','qual':'adjective','num':'timenum','time':'timenum','wk':'timenum','nat':'nature','dir':'direction','obj':'object','-':'other'}
def poss(i): return [p for s in senses[i] for p in pos[s]]
def functional(i): return any(p in ('particle','conjunction','auxiliary','auxiliary verb') for p in poss(i))
def bcat(i):
    ps=poss(i)
    if verbish(i): return 'verb'
    if any(p.startswith('adjective (keiyoushi)') or p.startswith('adjectival nouns') or p=='pre-noun adjectival (rentaishi)' for p in ps): return 'adjective'
    if any(p in ('particle','conjunction','auxiliary','auxiliary verb','auxiliary adjective') for p in ps): return 'direction'
    if any(p in ('numeric','counter') for p in ps): return 'timenum'
    if any(p.startswith('noun') or p=='pronoun' for p in ps): return 'object'
    return 'other'
def grp(i, w):
    ps=poss(i) if i else []
    if any(p=='Godan verb - Iku/Yuku special class' for p in ps): return 'gi'
    if any(p.startswith('Kuru verb') for p in ps): return 'k'
    if any(p.startswith('suru verb') or p=='noun or participle which takes the aux. verb suru' for p in ps) and w.endswith('する'): return 's'
    if any(p.startswith('Ichidan verb') for p in ps): return 'i'
    if any(p.startswith('Godan verb') for p in ps): return 'g'
    if any(p=='adjective (keiyoushi) - yoi/ii class' for p in ps): return 'ay'
    if any(p=='adjective (keiyoushi)' for p in ps): return 'a'
    if w.endswith('する'): return 's'
    return ''
A=[]; keysA=set()
for r in rows:
    en=''
    if r['id']: en=en_of(r['id'])
    else:
        # する-verb: take noun entry
        if r['w'].endswith('する'):
            base=(r['w'][:-2],r['r'][:-2]); 
            i=kk.get(base)
            if i: en='to '+en_of(i,1,2,40).split(';')[0]
    acat=CATMAP.get(r['cat'],'other')
    if acat=='other' and r['id'] and functional(r['id']): acat='direction'
    g=grp(r['id'], r['w']) if acat in ('verb','adjective') else ''
    if acat=='verb' and not g and r['w'].endswith('する'): g='s'
    A.append([r['w'] if r['w']!=r['r'] else '', r['r'], r['ru'], acat, en] + ([g] if g else []))
    keysA.add((r['w'] if r['w']!=r['r'] else '', r['r']))
B=[]
for i in kana_by:
    p=pri.get(i,set())
    if not (p & {'ichi1','news1','spec1','gai1'}): continue
    ss=senses[i]
    if not ss or all(misc[s]&{'vulg','obs','arch','sl','derog','X'} for s in ss): continue
    ks=kanji_by.get(i,[])
    w=ks[0] if ks else ''
    rd=kana_by[i][0]
    if (w,rd) in keysA: continue
    cat=bcat(i)
    en=en_of(i,2,3,56)
    if not en: continue
    B.append([w,rd,en,cat]+([grp(i,w or rd)] if cat in ('verb','adjective') and grp(i,w or rd) else []))
print('A',len(A),'B',len(B))
json.dump({'a':A,'b':B},open('db.json','w'),ensure_ascii=False,separators=(',',':'))
import os; print(os.path.getsize('db.json')//1024,'KB')
print(A[100],A[400],B[10],B[3000])
