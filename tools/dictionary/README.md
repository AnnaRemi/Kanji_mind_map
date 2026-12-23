# Сборка словаря

См. раздел «Сборка словаря» в [../../docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md).

```bash
pip install jamdict-data
# извлечь jamdict.db из пакета в этот каталог (см. docs/ARCHITECTURE.md)
python3 validate.py        # сверка src/*.tsv с JMdict
python3 build_db.py        # db.json
python3 build_site_data.py # ../../dict-data.js и ../../kanji-en.js
```

Формат строки в `src/*.tsv`: `слово|чтение|перевод|тема`, где тема — `ppl, place, time, num, wk, nat, dir, qual, verb, obj` или `-`.
