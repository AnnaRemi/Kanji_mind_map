import sqlite3, glob, re, collections, json, sys
c=sqlite3.connect('jamdict.db')
# index: (kanji,kana)->idseq ; kana-only
kk={}; kana_only={}
kanji_by=collections.defaultdict(list); kana_by=collections.defaultdict(list)
for _,i,t in c.execute("select ID,idseq,text from Kanji"): kanji_by[i].append(t)
for _,i,t,nk in c.execute("select ID,idseq,text,nokanji from Kana"): kana_by[i].append(t)
for i in kana_by:
    for r in kana_by[i]:
        for k in kanji_by.get(i,[]): kk.setdefault((k,r),i)
        kana_only.setdefault(r,[]).append(i)
rows=[]; seen=set(); bad=[]
for f in sorted(glob.glob('src/*.tsv')):
    for ln,line in enumerate(open(f,encoding='utf-8'),1):
        line=line.rstrip('\n')
        if not line.strip(): continue
        p=line.split('|')
        if len(p)!=4: bad.append((f,ln,'fields',line)); continue
        w,r,ru,cat=p
        w=w.lstrip('〜'); r=r.lstrip('〜')
        key=(w,r)
        if key in seen: continue
        seen.add(key)
        idseq=None
        if w==r or not re.search(r'[\u4e00-\u9fff]',w):
            cands=kana_only.get(r,[])
            # prefer entries that have no kanji or whose kanji not required
            idseq=None
            for i in cands:
                if w==r and (not kanji_by.get(i) ): idseq=i;break
            if idseq is None and cands and w==r: idseq=cands[0]
            if idseq is None and w!=r: idseq=kk.get((w,r))
        else:
            idseq=kk.get((w,r))
        if idseq is None: bad.append((f.split('/')[-1],ln,'notfound',line))
        rows.append(dict(w=w,r=r,ru=ru,cat=cat,id=idseq))
print(len(rows),'rows;',len(bad),'problems')
for b in bad: print(b)
json.dump(rows,open('rows.json','w'),ensure_ascii=False)
