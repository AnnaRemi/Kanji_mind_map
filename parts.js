/* ===========================================================
   Состав составных слов: в карточке слова сразу видно, из каких
   кандзи оно собрано — у каждой части значение, чтения и своя
   анимация написания (HanziWriter). Кана-окончания показываются
   отдельными плашками.

   Откуда берётся значение части (по приоритету):
   1) разбор слова в WORD_BREAKDOWN (значение «в этом слове»);
   2) parts, сохранённые у добавленного слова (их возвращает быстрое добавление);
   3) любой кандзи из колоды, радикалов и разборов других слов;
   4) локальный кэш ответов ИИ;
   5) запрос к ИИ (нужен интернет) — результат кэшируется.
   =========================================================== */

const CHAR_CACHE_KEY = "kanji_char_cache_v1";
let partsToken = 0;

function charIndex() {
  const m = new Map();
  const put = (c, info) => {
    if (!hasKanji(c) || [...c].length !== 1) return;
    m.set(c, { ...info, ...(m.get(c) || {}) });
  };
  KANJI_DATA.forEach((k) => put(k.char, { meaning: k.meaning, on: k.on, kun: k.kun, strokes: k.strokes }));
  Storage.getCustomWords().forEach((w) => put(w.word, { meaning: w.meaning, kun: w.reading ? [w.reading] : [] }));
  Object.values(WORD_BREAKDOWN).forEach((parts) => parts.forEach((p) => put(p[0], { meaning: p[1] })));
  RADICALS.forEach((r) => {
    put(r.char, { meaning: r.meaning });
    (r.extra || []).forEach((e) => put(e.char, { meaning: e.meaning }));
  });
  if (window.WORD_DB) {
    window.WORD_DB.a.forEach((e) => { if (e[0] && [...e[0]].length === 1) put(e[0], { meaning: e[2].split(/[;,]/)[0].trim() }); });
  }
  const cache = lsRead(CHAR_CACHE_KEY, {});
  Object.entries(cache).forEach(([c, meaning]) => put(c, { meaning }));
  return m;
}

/* Разбиваем слово на сегменты: каждый кандзи отдельно, подряд идущая кана — вместе */
function wordSegments(word) {
  const segs = [];
  for (const ch of [...word]) {
    if (hasKanji(ch)) segs.push({ text: ch, kanji: true });
    else if (segs.length && !segs[segs.length - 1].kanji) segs[segs.length - 1].text += ch;
    else segs.push({ text: ch, kanji: false });
  }
  return segs;
}

function partMeaning(word, ch, customParts, idx) {
  const bd = WORD_BREAKDOWN[word];
  const fromBd = bd && bd.find((p) => p[0] === ch);
  if (fromBd) return fromBd[1];
  const fromCustom = (customParts || []).find((p) => p && p.char === ch && p.meaning);
  if (fromCustom) return fromCustom.meaning;
  const info = idx.get(ch);
  if (info && info.meaning) return info.meaning;
  const en = window.KANJI_EN && window.KANJI_EN[ch];
  return en ? { text: en, en: true } : null;
}

function partReadings(info) {
  if (!info) return "";
  const on = (info.on || []).join("・");
  const kun = (info.kun || []).filter(Boolean).join("・");
  return [on, kun].filter(Boolean).join(" · ");
}

/* Значения неизвестных кандзи — одним запросом к ИИ */
async function aiPartMeanings(word, reading, meaning, chars) {
  const prompt = [
    "Ты — помощник по изучению японского языка (уровень N5/N4).",
    `Слово: ${word}${reading ? " (" + reading + ")" : ""}${meaning ? ", значение: " + meaning : ""}.`,
    `Дай значение каждого из этих кандзи по отдельности, по-русски, 1-3 слова: ${chars.join(" ")}.`,
    "Ответь СТРОГО одним JSON-объектом без пояснений и markdown вида:",
    '{"parts":[{"char":"...","meaning":"..."}]}',
  ].join("\n");
  const m = (await aiAsk(prompt)).match(/\{[\s\S]*\}/);
  if (!m) throw new Error("не удалось разобрать ответ");
  const data = JSON.parse(m[0]);
  const out = {};
  (data.parts || []).forEach((p) => {
    if (p && chars.includes(p.char) && typeof p.meaning === "string" && p.meaning.trim()) out[p.char] = p.meaning.trim();
  });
  return out;
}

function renderPartsSection(k) {
  const box = document.getElementById("parts-section");
  if (!box) return;
  partsToken++;
  const token = partsToken;
  const word = k.char || "";
  const segs = wordSegments(word);
  if ([...word].length < 2 || !segs.some((s) => s.kanji)) { box.hidden = true; box.innerHTML = ""; return; }

  const idx = charIndex();
  const customParts = k.parts || [];
  const kanjiChars = segs.filter((s) => s.kanji).map((s) => s.text);
  const unknown = [];

  const tiles = segs.map((s, i) => {
    if (!s.kanji) {
      return `<span class="part-plus" aria-hidden="true">+</span>
        <div class="part-kana"><span class="jp">${escHtml(s.text)}</span><small>кана</small></div>`;
    }
    const info = idx.get(s.text);
    const pm = partMeaning(word, s.text, customParts, idx);
    const meaning = pm && typeof pm === "object" ? pm.text : pm;
    const isEn = !!(pm && typeof pm === "object" && pm.en);
    if (!meaning) unknown.push(s.text);
    const strokes = info && info.strokes ? `${info.strokes} ${ruPlural(info.strokes, ["черта", "черты", "черт"])}` : "";
    return `${i ? `<span class="part-plus" aria-hidden="true">+</span>` : ""}
      <div class="part" data-char="${escHtml(s.text)}">
        <div class="part-canvas" title="Нажми, чтобы увидеть написание ещё раз" role="button" tabindex="0" aria-label="Показать написание ${escHtml(s.text)}">
          <span class="glyph jp">${escHtml(s.text)}</span><div class="part-svg"></div>
        </div>
        <div class="part-meaning${meaning ? "" : " is-loading"}${isEn ? " is-en" : ""}"${isEn ? ' title="Перевода на русский нет — значение по-английски"' : ""}>${meaning ? escHtml(meaning) : "…"}</div>
        <div class="part-sub jp">${escHtml(partReadings(info))}</div>
        <div class="part-strokes">${escHtml(strokes)}</div>
        <button type="button" class="part-open">карточка →</button>
      </div>`;
  }).join("");

  box.innerHTML = `<h4 class="ex-title">Состав слова</h4><div class="parts-row">${tiles}</div>`;
  box.hidden = false;

  // открыть полную карточку части
  box.querySelectorAll(".part").forEach((el) => {
    const ch = el.dataset.char;
    el.querySelector(".part-open").addEventListener("click", () => {
      const m = el.querySelector(".part-meaning");
      openSubKanji(ch, m.classList.contains("is-loading") ? "" : m.textContent);
    });
  });

  // анимация написания каждой части
  const writers = [];
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  box.querySelectorAll(".part").forEach((el) => {
    const ch = el.dataset.char;
    const canvas = el.querySelector(".part-canvas");
    const svgHost = el.querySelector(".part-svg");
    const entry = { writer: null, ready: Promise.resolve(false) };
    writers.push(entry);
    if (typeof HanziWriter === "undefined") return;
    entry.ready = new Promise((resolve) => {
      try {
        entry.writer = HanziWriter.create(svgHost, ch, {
          width: 96, height: 96, padding: 8,
          strokeAnimationSpeed: 1.6, delayBetweenStrokes: 120,
          strokeColor: "#36465f", outlineColor: "rgba(54,70,95,0.16)",
          highlightColor: "#d2386c", drawingColor: "#d2386c",
          charDataLoader: (char, onLoad, onError) => {
            fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data-jp@0/${encodeURIComponent(char)}.json`)
              .then((res) => { if (!res.ok) throw new Error("no data"); return res.json(); })
              .then(onLoad)
              .catch(onError);
          },
          onLoadCharDataSuccess: (data) => {
            if (token !== partsToken) return resolve(false);
            canvas.classList.add("is-ready");
            const sEl = el.querySelector(".part-strokes");
            if (!sEl.textContent && data && data.strokes) {
              sEl.textContent = `${data.strokes.length} ${ruPlural(data.strokes.length, ["черта", "черты", "черт"])}`;
            }
            resolve(true);
          },
          onLoadCharDataError: () => resolve(false),
        });
      } catch (e) { resolve(false); }
    });
    const replay = () => { if (entry.writer && canvas.classList.contains("is-ready")) entry.writer.animateCharacter(); };
    canvas.addEventListener("click", replay);
    canvas.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); replay(); } });
  });

  if (!reduce) {
    (async () => {
      for (const t of writers) {
        const ok = await t.ready;
        if (token !== partsToken) return;
        if (ok && t.writer) await new Promise((res) => t.writer.animateCharacter({ onComplete: res }));
      }
    })();
  }

  // значения незнакомых кандзи — у ИИ, один запрос, результат запоминаем
  const aiOn = !!(window.AI_CONFIG && (window.AI_CONFIG.key || "").trim());
  if (unknown.length && !aiOn) {
    unknown.forEach((ch) => {
      const el = box.querySelector(`.part[data-char="${CSS.escape(ch)}"] .part-meaning`);
      if (el) { el.classList.remove("is-loading"); el.textContent = "—"; el.title = "Значения нет в словаре"; }
    });
  } else if (unknown.length) {
    const reading = (k.kun && k.kun[0]) || "";
    aiPartMeanings(word, reading, k.meaning, unknown).then((found) => {
      const cache = lsRead(CHAR_CACHE_KEY, {});
      Object.assign(cache, found);
      lsWrite(CHAR_CACHE_KEY, cache);
      if (token !== partsToken) return;
      unknown.forEach((ch) => {
        const el = box.querySelector(`.part[data-char="${CSS.escape(ch)}"] .part-meaning`);
        if (!el) return;
        el.classList.remove("is-loading");
        el.textContent = found[ch] || "—";
        if (!found[ch]) el.title = "Значение не найдено";
      });
    }).catch(() => {
      if (token !== partsToken) return;
      unknown.forEach((ch) => {
        const el = box.querySelector(`.part[data-char="${CSS.escape(ch)}"] .part-meaning`);
        if (el) { el.classList.remove("is-loading"); el.textContent = "—"; el.title = "Нужен интернет, чтобы узнать значение"; }
      });
    });
  }
}
