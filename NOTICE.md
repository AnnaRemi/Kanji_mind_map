# Third-party data and libraries

* **JMdict** and **KANJIDIC2** — © Electronic Dictionary Research and Development Group (EDRDG), licensed under CC BY-SA 4.0 (https://www.edrdg.org/edrdg/licence.html). `dict-data.js` and `kanji-en.js` are derived from these files (English glosses, readings, parts of speech). The Russian translations of ~1 300 beginner words in `tools/dictionary/src/*.tsv` are original; the combined dictionary is shared under the same CC BY-SA terms.
* **HanziWriter** (MIT) and **hanzi-writer-data-jp** (data derived from KanjiVG, CC BY-SA 3.0) — loaded from the jsDelivr CDN at run time.
* **Firebase JS SDK** — loaded from Google's CDN only if synchronisation is enabled.
