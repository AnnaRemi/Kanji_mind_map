import sqlite3, json, re, collections
c=sqlite3.connect('jamdict.db')
db=json.load(open('db.json'))
chars=set()
for e in db['a']+db['b']:
    for ch in e[0]:
        if '\u4e00'<=ch<='\u9fff': chars.add(ch)
for e in db['a']: pass
en={}
for lit in chars:
    rows=c.execute("select m.value from meaning m join rm_group g on g.ID=m.gid join character ch on ch.ID=g.cid where ch.literal=? and (m.m_lang='' or m.m_lang='en') order by m.rowid",(lit,)).fetchall()
    ms=[r[0] for r in rows][:2]
    if ms: en[lit]=', '.join(ms)
print(len(chars),'kanji;',len(en),'with meaning')
open('../../kanji-en.js','w',encoding='utf-8').write(
 "/* Значения отдельных кандзи по-английски (KANJIDIC2, CC BY-SA, EDRDG) — запасной вариант для «Состава слова». */\nwindow.KANJI_EN = "+json.dumps(en,ensure_ascii=False,separators=(',',':'))+";\n")
open('../../dict-data.js','w',encoding='utf-8').write(
 "/* Встроенный словарь для «Быстрого добавления». a — слова с русским переводом (N5–N4), b — частотные слова, только английский (JMdict, CC BY-SA, EDRDG).\n   Строка a: [кандзи, чтение, русский, тема, английский]; строка b: [кандзи, чтение, английский, тема]. */\nwindow.WORD_DB = "+json.dumps(db,ensure_ascii=False,separators=(',',':'))+";\n")
import os
for f in ['kanji-en.js','dict-data.js']: print(f, os.path.getsize('../../'+f)//1024,'KB')
print(en.get('駅'),'|',en.get('病'),'|',en.get('院'))
