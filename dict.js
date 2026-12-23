/* ===========================================================
   Поиск слова по встроенной базе (без интернета и без ключей).

   База (dict-data.js) грузится при первом поиске:
   • a — ~1300 слов уровней N5–N4 с русским переводом и темой;
   • b — ~20 000 частотных слов из JMdict, значение по-английски.
   Запрос можно писать по-русски, по-английски, кандзи или кана.
   =========================================================== */

let wordDbPromise = null;
function loadWordDb() {
  if (window.WORD_DB) return Promise.resolve(window.WORD_DB);
  if (!wordDbPromise) {
    wordDbPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "dict-data.js";
      s.onload = () => (window.WORD_DB ? resolve(window.WORD_DB) : reject(new Error("словарь пуст")));
      s.onerror = () => { wordDbPromise = null; reject(new Error("не удалось загрузить словарь dict-data.js")); };
      document.head.appendChild(s);
    });
  }
  return wordDbPromise;
}

const kataToHira = (s) => s.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const normRu = (s) => (s || "").toLowerCase().replace(/ё/g, "е");
const wordTokens = (s) => normRu(s).split(/[^a-zа-я0-9]+/).filter(Boolean);
const stripTo = (s) => s.replace(/^(to|a|an|the)\s+/i, "");

function stemMatch(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  // общее начало слова: только окончание может отличаться (станция/станции, красивый/красивая)
  return i >= 4 && i >= Math.max(a.length, b.length) - 3;
}

/* Насколько хорошо запрос (список слов) подходит к тексту значения. 0 — не подходит. */
function scoreText(qTokens, text, stripVerbTo) {
  const segments = normRu(text).split(/[;,]/).map((x) => x.trim()).filter(Boolean);
  let total = 0;
  for (const qt of qTokens) {
    let best = 0;
    segments.forEach((seg, si) => {
      const toks = wordTokens(stripVerbTo ? stripTo(seg) : seg);
      const whole = toks.join(" ");
      const bonus = si === 0 ? 4 : si === 1 ? 2 : 0;
      for (const t of toks) {
        let s = 0;
        if (t === qt) s = 6;
        else if (qt.length >= 3 && t.startsWith(qt)) s = 4;
        else if (qt.length >= 4 && stemMatch(t, qt)) s = 3;
        if (s && toks.length === 1 && whole === qt) s += 3; // значение целиком совпало
        if (s) best = Math.max(best, s + bonus);
      }
    });
    if (!best) return 0;
    total += best;
  }
  return total / qTokens.length;
}

function searchWords(rawQuery) {
  const db = window.WORD_DB;
  const q = (rawQuery || "").trim();
  if (!db || !q) return [];
  const hasJa = /[\u3040-\u30ff\u4e00-\u9fff]/.test(q);
  const hasRu = /[а-яё]/i.test(q);
  const results = [];

  const push = (e, tier, score) => {
    if (score <= 0) return;
    const w = e[0] || e[1];
    results.push({
      word: w, reading: e[1],
      meaning: tier === "a" ? e[2] : e[2],
      ru: tier === "a", cat: tier === "a" ? e[3] : e[3],
      en: tier === "a" ? e[4] : e[2],
      score: score + (tier === "a" ? 40 : 0),
      already: !!findExistingWord(w, e[1]),
    });
  };

  if (hasJa) {
    const qh = kataToHira(q);
    const scoreJa = (e) => {
      const w = e[0], r = kataToHira(e[1]);
      if (w === q || r === qh) return 100 + (!e[0] ? 5 : 0); // чистая кана (は, が) важнее одноимённых кандзи
      if (w.startsWith(q) || r.startsWith(qh)) return 60 - Math.min(20, (w || r).length);
      if (q.length >= 2 && (w.includes(q) || r.includes(qh))) return 30 - Math.min(10, (w || r).length);
      return 0;
    };
    db.a.forEach((e) => push(e, "a", scoreJa(e)));
    db.b.forEach((e) => push(e, "b", scoreJa(e)));
  } else {
    const qTokens = wordTokens(q);
    if (!qTokens.length) return [];
    if (hasRu) {
      db.a.forEach((e) => push(e, "a", scoreText(qTokens, e[2], false) * 10));
    } else {
      db.a.forEach((e) => push(e, "a", scoreText(qTokens, e[4] || "", true) * 10));
      db.b.forEach((e) => push(e, "b", scoreText(qTokens, e[2], true) * 10));
    }
  }

  // ромадзи (tabemasu, gakkou) и формы слов (tasukeyou → 助ける)
  const formHits = searchByForm(q);
  if (!hasJa && !hasRu) {
    const kana = romajiToKana(q);
    if (kana && kana.length >= 2) {
      const qh = kana;
      const scoreRo = (e) => {
        const r = kataToHira(e[1]);
        if (r === qh) return 120;
        if (!formHits.length && r.startsWith(qh) && qh.length >= 3) return 50 - Math.min(20, r.length - qh.length);
        return 0;
      };
      db.a.forEach((e) => push(e, "a", scoreRo(e)));
      db.b.forEach((e) => push(e, "b", scoreRo(e)));
    }
  }

  results.sort((x, y) => y.score - x.score || (x.meaning.length - y.meaning.length));
  // без дублей (одно слово + чтение)
  const seen = new Set();
  return formHits.concat(results).filter((r) => {
    const k = r.word + "|" + r.reading;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 6);
}

/* Значения кандзи, из которых состоит слово (на русском, где они известны) */
function guessWordParts(word) {
  if (typeof charIndex !== "function") return [];
  const idx = charIndex();
  const out = [];
  for (const ch of [...word]) {
    if (!hasKanji(ch)) continue;
    const info = idx.get(ch);
    if (info && info.meaning) out.push({ char: ch, meaning: info.meaning });
  }
  return out;
}

/* Результат поиска -> те же поля, что раньше возвращал ИИ.
   В базе у слов уже есть одна из 9 тем; обычные существительные («предметы»)
   дополнительно проверяются по значению — вдруг это человек, место, время, природа. */
function hitToLookupData(hit) {
  let cat = hit.cat || "other";
  if (cat === "object" && !hit.ru) {
    const guess = classifyWord(hit.meaning, { word: hit.word, reading: hit.reading });
    if (["people", "place", "timenum", "nature", "direction"].includes(guess.id)) cat = guess.id;
  }
  return { word: hit.word, reading: hit.reading, meaning: hit.meaning, parts: guessWordParts(hit.word), fromDict: true, ru: hit.ru, category_id: cat, formNote: hit.formNote || "" };
}

/* ===========================================================
   Поиск по форме слова и по ромадзи:
   «tasukeyou» → たすけよう → волевая форма глагола 助ける (たすける).
   Индекс форм строится один раз из глаголов и い-прилагательных словаря
   (и из твоих глаголов) движком спряжения из conjugation.js.
   =========================================================== */
const ROMAJI = (() => {
  const t = {};
  const add = (k, v) => { t[k] = v; };
  "あいうえお".split("").forEach((k, i) => add("aiueo"[i], k));
  const rows = {
    k: "かきくけこ", s: "さしすせそ", t: "たちつてと", n: "なにぬねの", h: "はひふへほ", m: "まみむめも",
    y: "や*ゆ*よ", r: "らりるれろ", w: "わ***を", g: "がぎぐげご", z: "ざじずぜぞ", d: "だぢづでど", b: "ばびぶべぼ", p: "ぱぴぷぺぽ",
  };
  Object.entries(rows).forEach(([c, ks]) => [...ks].forEach((k, i) => { if (k !== "*") add(c + "aiueo"[i], k); }));
  const combo = { ky: "き", gy: "ぎ", sh: "し", sy: "し", j: "じ", zy: "じ", jy: "じ", ch: "ち", ty: "ち", cy: "ち", dy: "ぢ", ny: "に", hy: "ひ", by: "び", py: "ぴ", my: "み", ry: "り", fy: "ふ" };
  Object.entries(combo).forEach(([c, k]) => {
    ["a", "u", "o"].forEach((v, i) => add(c + v, k + "ゃゅょ"[i]));
    if (c.length === 2 && c[1] === "y") add(c + "e", k + "ぇ");
  });
  add("she", "しぇ"); add("che", "ちぇ"); add("je", "じぇ");
  Object.assign(t, { si: "し", shi: "し", ti: "ち", chi: "ち", tu: "つ", tsu: "つ", hu: "ふ", fu: "ふ", zi: "じ", ji: "じ", di: "ぢ", du: "づ",
    fa: "ふぁ", fi: "ふぃ", fe: "ふぇ", fo: "ふぉ", wo: "を", nn: "ん", "n'": "ん", ti2: "てぃ", thi: "てぃ", dhi: "でぃ", wi: "うぃ", we: "うぇ", vu: "ゔ" });
  return t;
})();

/* null — если запись нельзя целиком прочитать как ромадзи */
function romajiToKana(input) {
  let s = (input || "").toLowerCase().trim().replace(/\s+/g, "");
  if (!s || !/^[a-zāīūēō'\-]+$/.test(s)) return null;
  s = s.replace(/ā/g, "aa").replace(/ī/g, "ii").replace(/ū/g, "uu").replace(/ē/g, "ee").replace(/ō/g, "ou").replace(/-/g, "");
  let out = "", i = 0;
  while (i < s.length) {
    const c = s[i];
    const next = s[i + 1];
    if (next && c === next && !"aiueon".includes(c)) { out += "っ"; i++; continue; }  // kk, tt, ss, pp…
    if (c === "n" && (!next || (!"aiueoy".includes(next) && next !== "'"))) { out += "ん"; i++; if (next === "n") i++; continue; }
    let hit = null;
    for (const len of [3, 2, 1]) {
      const chunk = s.substr(i, len);
      if (ROMAJI[chunk] && chunk.length === len) { hit = chunk; break; }
    }
    if (!hit) return null;
    out += ROMAJI[hit]; i += hit.length;
  }
  return out;
}

const FORM_NAMES = {
  masu: "ます-форма (вежливая)", masen: "ません (вежливое отрицание)", mashita: "ました (вежливое прошедшее)",
  masendeshita: "ませんでした", mashou: "ましょう (давайте)", nai: "ない-форма (отрицание)", nakatta: "なかった (прошедшее отрицание)",
  te: "て-форма", ta: "た-форма (прошедшее)", tai: "たい-форма (хочу)", ba: "ば-форма (условная)",
  potential: "потенциал (могу)", volitional: "волевая форма (давай / собираюсь)",
  imperative: "повелительное наклонение", passive: "страдательный залог", causative: "causative (заставлять)",
  naide: "ないで (не делая / не делай)", nakute: "なくて (не делая, потому что не)", teiru: "ている (делаю сейчас / состояние)",
  a_ku: "〜く (наречие / связка)", a_kunai: "〜くない (отрицание)", a_katta: "〜かった (прошедшее)", a_kunakatta: "〜くなかった",
  a_kute: "〜くて (и…, связка)", a_kereba: "〜ければ (если)", a_sa: "〜さ (существительное: «степень»)",
};
const VERB_GROUP_NAME = { g: "godan", gi: "godan", i: "ichidan", s: "suru", k: "kuru" };

function extraVerbForms(str, group, f) {
  const out = {};
  const c = str.slice(-1), s = str.slice(0, -1);
  if (group === "godan") {
    const R = GODAN_ROWS[c];
    out.imperative = s + R.e;
    out.passive = s + R.a + "れる";
    out.causative = s + R.a + "せる";
    if (/(ある|有る)$/.test(str)) { out.passive = null; out.causative = null; }
  } else if (group === "ichidan") {
    out.imperative = s + "ろ"; out.passive = s + "られる"; out.causative = s + "させる";
  } else if (group === "suru") {
    const b = str.slice(0, -2);
    out.imperative = b + "しろ"; out.passive = b + "される"; out.causative = b + "させる";
  } else if (group === "kuru") {
    const kanji = str.endsWith("来る"), b = str.slice(0, -2), ko = kanji ? "来" : "こ";
    out.imperative = b + ko + "い"; out.passive = b + ko + "られる"; out.causative = b + ko + "させる";
  }
  out.naide = f.nai + "で";
  out.nakute = f.nai.slice(0, -1) + "くて";
  out.teiru = f.te + "いる";
  return out;
}

let formIndexCache = null;
function buildFormIndex() {
  if (formIndexCache) return formIndexCache;
  const idx = new Map();
  const put = (form, entry, formId, spelling) => {
    if (!form) return;
    const key = kataToHira(form);
    if (!idx.has(key)) idx.set(key, []);
    const list = idx.get(key);
    if (!list.some((x) => x.entry === entry && x.formId === formId)) list.push({ entry, formId, spelling });
  };
  const addVerb = (entry, spellings, code) => {
    const group = VERB_GROUP_NAME[code];
    spellings.filter(Boolean).forEach((sp) => {
      let f;
      try { f = conjugateString(sp, group, { iku: code === "gi" }); } catch (e) { return; }
      if (!f) return;
      const all = { ...f, ...extraVerbForms(sp, group, f) };
      Object.entries(all).forEach(([id, form]) => { if (id !== "dict" && form !== sp) put(form, entry, id, sp); });
    });
  };
  const addAdj = (entry, spellings, code) => {
    spellings.filter(Boolean).forEach((sp) => {
      if (!sp.endsWith("い")) return;
      let stem = sp.slice(0, -1);
      if (code === "ay") stem = sp === "いい" ? "よ" : stem === "良" ? "良" : sp === "よい" ? "よ" : stem;
      put(stem + "く", entry, "a_ku", sp); put(stem + "くない", entry, "a_kunai", sp);
      put(stem + "かった", entry, "a_katta", sp); put(stem + "くなかった", entry, "a_kunakatta", sp);
      put(stem + "くて", entry, "a_kute", sp); put(stem + "ければ", entry, "a_kereba", sp);
      put(stem + "さ", entry, "a_sa", sp);
    });
  };
  const db = window.WORD_DB;
  if (db) {
    db.a.forEach((e) => {
      const code = e[5];
      const ent = { tier: "a", e };
      if (e[3] === "verb" && VERB_GROUP_NAME[code]) addVerb(ent, [e[0], e[1]], code);
      else if (e[3] === "adjective" && (code === "a" || code === "ay")) addAdj(ent, [e[0], e[1]], code);
    });
    db.b.forEach((e) => {
      const code = e[4];
      const ent = { tier: "b", e };
      if (e[3] === "verb" && VERB_GROUP_NAME[code]) addVerb(ent, [e[0], e[1]], code);
      else if (e[3] === "adjective" && (code === "a" || code === "ay")) addAdj(ent, [e[0], e[1]], code);
    });
  }
  // свои глаголы
  Storage.getCustomWords().forEach((w) => {
    if (w.category !== "verb") return;
    const det = detectVerbGroup(w.word, w.reading);
    if (!det) return;
    const code = { godan: "g", ichidan: "i", suru: "s", kuru: "k" }[det.group];
    addVerb({ tier: "mine", e: [w.word, w.reading || "", w.meaning, "verb"], mine: true }, [w.word, w.reading], code);
  });
  formIndexCache = idx;
  return idx;
}
function invalidateFormIndex() { formIndexCache = null; }

/* Находит словарные формы, от которых могла образоваться введённая форма */
function searchByForm(rawQuery) {
  const q = (rawQuery || "").trim();
  if (!q || typeof conjugateString !== "function") return [];
  let kana = null;
  if (/^[a-z'āīūēō\-\s]+$/i.test(q)) kana = romajiToKana(q);
  else if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(q) && !/[a-z]/i.test(q)) kana = q;
  if (!kana) return [];
  const found = buildFormIndex().get(kataToHira(kana)) || [];
  const hits = found.map(({ entry, formId, spelling }) => {
    const e = entry.e;
    const tierA = entry.tier !== "b";
    const word = e[0] || e[1];
    const base = {
      word, reading: e[1], ru: entry.tier === "a", cat: e[3],
      meaning: entry.tier === "mine" ? e[2] : e[2], en: entry.tier === "a" ? e[4] : "",
      score: tierA ? 300 : 280, already: !!findExistingWord(word, e[1]),
    };
    base.formNote = `${FORM_NAMES[formId] || formId} от ${word}`;
    base.formId = formId;
    return base;
  });
  // сначала самые «обычные» формы (у слов с русским переводом)
  hits.sort((x, y) => y.score - x.score || x.word.length - y.word.length);
  return hits.slice(0, 5);
}
