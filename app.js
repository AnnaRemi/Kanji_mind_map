/* ===========================================================
   Kanji Mind Map — логика приложения
   =========================================================== */

const BOX_INTERVALS_DAYS = [0, 1, 3, 7, 21, 45]; // индекс = box

function kanjiId(char) { return "k_" + char; }

function escHtml(str) {
  return String(str == null ? "" : str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function ruPlural(n, [one, few, many]) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

/* Встроенные кандзи, которые пользователь убрал из своего списка */
function visibleKanji() {
  const hidden = new Set(Storage.getHidden());
  return hidden.size ? KANJI_DATA.filter((k) => !hidden.has(k.char)) : KANJI_DATA;
}

/* Есть ли уже такое слово: среди добавленных (то же слово и то же чтение либо чтение не указано)
   или среди встроенных кандзи */
function findExistingWord(word, reading) {
  const w = (word || "").trim(), r = (reading || "").trim();
  if (!w) return null;
  const mine = Storage.getCustomWords().find((x) => x.word === w && (!x.reading || !r || x.reading === r));
  if (mine) return { where: "custom", entry: mine };
  const hidden = Storage.getHidden();
  const built = KANJI_DATA.find((k) => k.char === w && !hidden.includes(k.char));
  if (built) return { where: "builtin", entry: built };
  return null;
}

function allReviewItems() {
  const kanjiItems = visibleKanji().map((k) => ({
    id: kanjiId(k.char), char: k.char, on: k.on, kun: k.kun,
    meaning: k.meaning, category: k.category, examples: k.examples, isCustom: false,
  }));
  const customItems = Storage.getCustomWords().map(wordToPseudoKanji);
  return kanjiItems.concat(customItems);
}

function findKanjiByChar(char) { return KANJI_DATA.find((k) => k.char === char); }

function wordToPseudoKanji(w) {
  return { id: w.id, char: w.word, on: [], kun: [w.reading], meaning: w.meaning,
    category: w.category, examples: [], radical: null, strokes: null, isCustom: true, parts: w.parts || [] };
}

/* ---------------- Категории: ровно 9 тем (см. CATEGORIES в data.js) ---------------- */
function getAllCategories() {
  return CATEGORIES;
}

const normRuTxt = (s) => (s || "").toLowerCase().replace(/ё/g, "е");
const kwTokens = (s) => normRuTxt(s).split(/[^a-zа-я0-9']+/).filter(Boolean);
const KW_ORDER = ["people", "place", "timenum", "nature", "direction"];
const hasCyr = (s) => /[а-яё]/i.test(s || "");

/* Определяет тему слова — всегда одну из 9.
   meaningText — значение (по-русски или по-английски);
   ex — необязательно: { word, reading } для признаков, которых нет в значении (частицы). */
function classifyWord(meaningText, ex) {
  const byId = (id) => CATEGORIES.find((c) => c.id === id);
  const text = normRuTxt(meaningText).trim();
  const reading = ex && (ex.reading || ex.word);
  if (reading && PARTICLES_KANA.has(reading)) return byId("direction");
  if (!text) return byId("other");

  const segs = text.split(/[;,]/).map((x) => x.trim()).filter(Boolean);
  const first = segs[0] || "";
  const firstToks = kwTokens(first);
  const cyr = hasCyr(text);

  // грамматические признаки
  if (/(частиц|связк|союз|послелог|предлог)/.test(text) && cyr) return byId("direction");
  if (cyr && firstToks.length <= 2 && firstToks.length) {
    const last = firstToks[firstToks.length - 1];
    if (/[аеёиоуыэюя]ть(ся)?$/.test(last) || /(йти|нести|вести|расти|ползти|мочь|лечь)(сь)?$/.test(last)) return byId("verb");
    if (last.length > 4 && /(ый|ий|ой|ая|яя|ое|ее|ые|ие)$/.test(last)) {
      // «дорогой», «красивый» — прилагательные; но «выходной», «насекомое» и т. п. по ключевым словам ниже перебьют
      if (!isKeywordNoun(first)) return byId("adjective");
    }
  }
  if (!cyr && /^to\s+\S/.test(first)) return byId("verb");

  // приветствия и устойчивые фразы — «Другое» (до проверки по ключевым словам: «доброе утро» — не время)
  if (cyr && /^(доброе|добрый|добро |спасибо|извин|здравств|пожалуйста|до свидания|до встречи|приятно|с возвращением|прошу|простит|я дома|я пошёл|я пошел)/.test(text)) return byId("other");

  // ключевые слова
  let best = null, bestScore = 0;
  KW_ORDER.forEach((id) => {
    const score = keywordScore(id, segs, cyr);
    if (score > bestScore) { bestScore = score; best = id; }
  });
  if (best) return byId(best);

  // ничего не подошло: фразы и приветствия — «Другое», обычное слово — «Предметы»
  const words = kwTokens(text);
  if (/[?!]/.test(meaningText) || words.length >= 4 || /^(при|до |спасибо|извин|здравств|пожалуйста|добро)/.test(text)) return byId("other");
  return byId("object");
}

function keywordScore(id, segs, cyr) {
  const kw = CATEGORY_KEYWORDS[id];
  let score = 0;
  segs.slice(0, 3).forEach((seg, si) => {
    const toks = kwTokens(seg);
    if (!toks.length || toks.length > 3) return;
    const w = si === 0 ? 3 : 1;
    toks.forEach((t) => {
      if (cyr) {
        if (kw.ex.includes(t)) score += w;
        else if (t.length >= 4 && kw.st.some((p) => t.startsWith(p.trim()))) score += w;
      } else {
        const base = t.replace(/(es|s)$/, "");
        if (kw.en.includes(t) || kw.en.includes(base)) score += w;
      }
    });
  });
  return score;
}

function isKeywordNoun(first) {
  return KW_ORDER.some((id) => keywordScore(id, [first], true) > 0);
}

/* ---------------- Navigation ---------------- */
const views = ["categories", "radicals", "review", "add", "mywords"];
const PAGE_NO = { categories: 1, radicals: 2, review: 3, add: 4, mywords: 5 };
function showView(name) {
  views.forEach((v) => {
    document.getElementById("view-" + v).classList.toggle("active", v === name);
  });
  document.querySelectorAll("nav.tabs button").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === name);
  });
  const pn = document.getElementById("page-no");
  if (pn) pn.innerHTML = `00<b>${PAGE_NO[name]}</b>`;
  if (name === "mywords") renderMyWords();
  if (name === "review") setupReview();
}

document.addEventListener("DOMContentLoaded", () => {
  Storage.initFirebase();
  Storage.setAuthListener(renderAuthStatus);
  renderAuthStatus(null);
  // статус в шапке — ссылка на блок входа
  const st = document.getElementById("auth-status");
  st.setAttribute("role", "button"); st.tabIndex = 0; st.title = "Аккаунт и синхронизация";
  const goAuth = () => document.getElementById("auth-block").scrollIntoView({ behavior: "smooth", block: "center" });
  st.addEventListener("click", goAuth);
  st.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goAuth(); } });
  // данные пришли из облака (другое устройство): обновляем экран
  document.addEventListener("storage-synced", () => {
    refreshAfterWordChange();
    renderAuthStatus(Storage.getUser());
  });

  document.querySelectorAll("nav.tabs button").forEach((b) => {
    b.addEventListener("click", () => showView(b.dataset.view));
  });

  renderCategories();
  renderRadicals();
  bindDetailModal();
  bindAddForm();
  ['quick-add-input','add-word','add-reading','add-meaning'].forEach((id) => attachSuggest(document.getElementById(id)));
  bindQuickAdd();
  bindAuthForm();
  bindKeyboard();
  showView("categories");
});

/* ---------------- Categories view ---------------- */
function categoryItems(catId) {
  const custom = Storage.getCustomWords().filter((w) => w.category === catId).map(wordToPseudoKanji);
  return visibleKanji().filter((k) => k.category === catId).concat(custom);
}

/* Раскладка мозаики: 9 тем собираются без дыр (12 колонок):
   три плитки 4×1, три плитки 4×2 и ещё три плитки 4×1. */
const TILE_LAYOUT = {
  object:    { c: 4, r: 1, gs: 120, tone: "butter",    glyph: "本" },
  adjective: { c: 4, r: 1, gs: 120, tone: "rasp-soft", glyph: "大" },
  verb:      { c: 4, r: 1, gs: 120, tone: "ink",       glyph: "行" },
  place:     { c: 4, r: 2, gs: 210, tone: "teal",      glyph: "店", big: true },
  people:    { c: 4, r: 2, gs: 210, tone: "blush",     glyph: "人", big: true },
  timenum:   { c: 4, r: 2, gs: 210, tone: "rasp",      glyph: "時", big: true },
  nature:    { c: 4, r: 1, gs: 120, tone: "teal",      glyph: "山" },
  direction: { c: 4, r: 1, gs: 120, tone: "butter",    glyph: "方" },
  other:     { c: 4, r: 1, gs: 120, tone: "rasp-soft", glyph: "他" },
};
const EXTRA_TONES = ["teal", "blush", "butter", "rasp-soft", "ink"];

function setCategoryListVisible(visible) {
  document.getElementById("cat-intro").hidden = !visible;
  document.getElementById("cat-grid").hidden = !visible;
}

function renderCategories() {
  const grid = document.getElementById("cat-grid");
  grid.innerHTML = "";
  const progress = Storage.getProgress();
  let shown = 0, total = 0, extraIdx = 0;
  getAllCategories().forEach((cat) => {
    const items = categoryItems(cat.id);
    const count = items.length;
    if (!count && !CATEGORIES.find((c) => c.id === cat.id)) return; // не показываем пустые автосозданные категории
    let L = TILE_LAYOUT[cat.id];
    if (!L) {
      const firstChar = items.length ? [...items[0].char][0] : "字";
      L = { c: 4, r: 1, gs: 120, tone: EXTRA_TONES[extraIdx++ % EXTRA_TONES.length], glyph: firstChar };
    }
    const known = items.filter((k) => {
      const p = progress[k.isCustom ? k.id : kanjiId(k.char)];
      return p && p.box >= 3;
    }).length;
    const pct = count ? Math.round((known / count) * 100) : 0;
    const strip = "";
    const card = document.createElement("button");
    card.className = `cat-card tone-${L.tone}${L.big ? " is-big" : ""}${L.wide ? " is-wide" : ""}`;
    card.dataset.cat = cat.id;
    card.style.cssText = `--c:${L.c};--r:${L.r};--gs:${L.gs}px`;
    card.innerHTML = `<span class="count">${count}</span>
      <span class="glyph jp" aria-hidden="true">${escHtml(L.glyph)}</span>${strip}
      <span class="body"><span class="label">${escHtml(cat.name)}</span>
      <span class="meta">знаю ${known} из ${count}</span>
      <span class="bar"><i style="--p:${pct}%"></i></span></span>`;
    card.addEventListener("click", () => renderCategoryDetail(cat));
    grid.appendChild(card);
    shown++; total += count;
  });
  document.getElementById("cat-eyebrow").textContent =
    `${total} ${ruPlural(total, ["знак", "знака", "знаков"])} · ${shown} ${ruPlural(shown, ["тема", "темы", "тем"])}`;
  document.getElementById("cat-detail").innerHTML = "";
  setCategoryListVisible(true);
}

function renderCategoryDetail(cat) {
  const wrap = document.getElementById("cat-detail");
  const items = categoryItems(cat.id);
  wrap.innerHTML = `
    <button class="back-link">&larr; Все категории</button>
    <h2>${escHtml(cat.name)} <span>${items.length}</span></h2>
    <div class="kanji-grid"></div>`;
  setCategoryListVisible(false);
  window.scrollTo({ top: 0 });
  wrap.querySelector(".back-link").addEventListener("click", () => {
    wrap.innerHTML = "";
    setCategoryListVisible(true);
  });
  const grid = wrap.querySelector(".kanji-grid");
  items.forEach((k) => grid.appendChild(kanjiChip(k)));
}

function kanjiChip(k) {
  const chip = document.createElement("button");
  chip.className = "kanji-chip jp" + ([...k.char].length > 1 ? " is-word" : "");
  const progId = k.isCustom ? k.id : kanjiId(k.char);
  const prog = Storage.getProgress()[progId];
  if (prog && prog.box >= 3) chip.classList.add("status-known");
  chip.innerHTML = `${escHtml(k.char)}<span class="meaning">${escHtml(k.meaning)}</span>`;
  chip.setAttribute("aria-label", `${k.char} — ${k.meaning}`);
  chip.addEventListener("click", () => openDetail(k));
  return chip;
}

/* ---------------- Radicals view ---------------- */
function renderRadicals() {
  const list = document.getElementById("radical-list");
  list.innerHTML = "";
  document.getElementById("rad-eyebrow").textContent =
    `${RADICALS.length} ${ruPlural(RADICALS.length, ["радикал", "радикала", "радикалов"])}`;
  RADICALS.forEach((r) => {
    const members = KANJI_DATA.filter((k) => k.radical === r.char);
    const el = document.createElement("details");
    el.className = "radical";
    el.innerHTML = `
      <summary>
        <span class="rchar jp">${r.char}</span>
        <span class="rmeaning">${r.meaning}</span>
        <span class="rcount">${members.length} в колоде${r.extra.length ? " + " + r.extra.length + " доп." : ""}</span>
      </summary>
      <div class="radical-body">
        <h4>Кандзи из твоей колоды</h4>
        <div class="kanji-grid members"></div>
        ${r.extra.length ? `<h4>Ещё примеры с этим радикалом</h4><div class="extra-grid"></div>` : ""}
      </div>`;
    const memberGrid = el.querySelector(".members");
    if (members.length) {
      members.forEach((k) => memberGrid.appendChild(kanjiChip(k)));
    } else {
      memberGrid.innerHTML = `<span style="color:var(--ink-faint); font-size:.85rem;">пока нет кандзи из колоды с этим радикалом</span>`;
    }
    if (r.extra.length) {
      const extraGrid = el.querySelector(".extra-grid");
      r.extra.forEach((ex) => {
        const chip = document.createElement("button");
        chip.className = "extra-chip jp";
        chip.innerHTML = `${ex.char} <span class="m">${ex.meaning}</span>`;
        chip.addEventListener("click", () => openDetail({
          char: ex.char, on: [], kun: [], meaning: ex.meaning, examples: [], radical: r.char, strokes: null,
        }));
        extraGrid.appendChild(chip);
      });
    }
    list.appendChild(el);
  });
}

/* ---------------- Detail modal + stroke animation ---------------- */
let hanziWriterInstance = null;

let detailOpener = null;

function bindDetailModal() {
  document.getElementById("detail-close").addEventListener("click", closeDetail);
  document.getElementById("detail-back").addEventListener("click", () => {
    const prev = detailHistory.pop();
    if (prev) openDetail(prev, { sub: true });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.getElementById("detail-overlay").hidden) closeDetail();
  });
  document.getElementById("detail-overlay").addEventListener("click", (e) => {
    if (e.target.id === "detail-overlay") closeDetail();
  });
  document.getElementById("btn-animate").addEventListener("click", () => {
    if (hanziWriterInstance) hanziWriterInstance.animateCharacter();
  });
  document.getElementById("btn-quiz").addEventListener("click", () => {
    if (hanziWriterInstance) {
      hanziWriterInstance.quiz({
        onComplete: () => {
          document.getElementById("quiz-msg").textContent = "Готово! Все черты верны.";
        },
        onMistake: () => {
          document.getElementById("quiz-msg").textContent = "Не та черта — попробуй ещё раз.";
        },
      });
      document.getElementById("quiz-msg").textContent = "Рисуй кандзи по чертам...";
    }
  });
  document.getElementById("btn-add-to-system").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    const char = btn.dataset.char;
    const meaning = btn.dataset.meaning;
    if (!char) return;
    const result = classifyWord(meaning);
    if (result.isNew) {
      Storage.addCustomCategory({
        id: result.id, name: result.name, color: result.color, keywords: result.keywords,
      });
    }
    Storage.addCustomWord({ word: char, reading: "", meaning, category: result.id });
    renderCategories();
    btn.disabled = true;
    btn.textContent = "Добавлено ✓";
    document.getElementById("detail-add-msg").textContent =
      `Категория: «${result.name}»${result.isNew ? " (новая)" : ""}.`;
  });
}

/* Клик по кандзи внутри разбора составного слова — открыть его отдельно:
   если он уже есть в базовой колоде или среди добавленных слов, показываем
   его настоящую карточку; если нет — карточку с анимацией написания и
   кнопкой «Добавить в систему» (с автоклассификацией по значению). */
function openSubKanji(char, meaning) {
  if (currentDetail) detailHistory.push(currentDetail);
  const sub = { sub: true };
  const existing = findKanjiByChar(char);
  if (existing) { openDetail(existing, sub); return; }
  const existingCustom = Storage.getCustomWords().find((w) => w.word === char);
  if (existingCustom) { openDetail(wordToPseudoKanji(existingCustom), sub); return; }
  const idxInfo = charIndex().get(char) || {};
  openDetail({
    char, on: idxInfo.on || [], kun: idxInfo.kun || [], meaning: meaning || idxInfo.meaning || "",
    examples: [], radical: null, strokes: idxInfo.strokes || null,
    isCustom: false, notInSystem: true,
  }, sub);
}

let detailHistory = [];
let currentDetail = null;

function openDetail(k, opts) {
  opts = opts || {};
  if (!opts.sub) detailHistory = [];
  currentDetail = k;
  const backBtn = document.getElementById("detail-back");
  if (backBtn) {
    const prev = detailHistory[detailHistory.length - 1];
    backBtn.hidden = !prev;
    if (prev) backBtn.querySelector("span").textContent = prev.char;
  }
  if (document.getElementById("detail-overlay").hidden) detailOpener = document.activeElement;
  const charEl = document.getElementById("detail-char");
  charEl.textContent = k.char;
  charEl.classList.toggle("is-word", [...k.char].length > 2);
  document.getElementById("detail-readings").innerHTML = readingsHtml(k);
  document.getElementById("detail-meaning").textContent = k.meaning;
  document.getElementById("detail-strokes").textContent =
    k.strokes ? `${k.strokes} ${ruPlural(k.strokes, ["черта", "черты", "черт"])}` : "";
  const radInfo = k.radical && RADICALS.find((r) => r.char === k.radical);
  const radName = radInfo ? radInfo.meaning.split(/[,/;]/)[0].trim() : "";
  document.getElementById("detail-radical").innerHTML =
    k.radical ? `радикал <span class="jp">${escHtml(k.radical)}</span>${radName ? " · " + escHtml(radName) : ""}` : "";
  const catObj = getAllCategories().find((c) => c.id === k.category);
  document.getElementById("detail-category").textContent = catObj ? catObj.name : "";
  document.getElementById("detail-ex-title").hidden = !(k.examples || []).length;
  const rmBlock = document.getElementById("detail-remove-block");
  const rmBtn = document.getElementById("btn-remove-word");
  const builtIn = !k.isCustom && !k.notInSystem && findKanjiByChar(k.char);
  rmBlock.hidden = !(k.isCustom || builtIn);
  rmBtn.textContent = k.isCustom ? "🗑 Удалить слово" : "🗑 Убрать из моего списка";
  rmBtn.onclick = () => {
    closeDetail();
    if (k.isCustom) {
      const w = Storage.getCustomWords().find((x) => x.id === k.id);
      if (w) deleteCustomWithUndo(w);
    } else hideBuiltinWithUndo(k.char);
  };

  const exWrap = document.getElementById("detail-examples");
  exWrap.innerHTML = "";
  (k.examples || []).forEach((ex) => {
    const row = document.createElement("div");
    row.className = "example-row";
    row.innerHTML = `<span class="jp">${ex.word} <span style="color:var(--ink-faint)">(${ex.reading})</span></span><span class="ru">${ex.meaning}</span>`;
    const card = document.createElement("div");
    card.className = "wrow";
    card.appendChild(row);
    exWrap.appendChild(card);
    const parts = WORD_BREAKDOWN[ex.word];
    if (parts && parts.length > 1) {
      const bd = document.createElement("div");
      bd.className = "breakdown-row";
      bd.innerHTML = parts.map((p) =>
        `<span class="jp bd-kanji" data-char="${p[0]}" data-meaning="${p[1]}" title="Открыть ${p[0]}">${p[0]}</span> <span class="g">(${p[1]})</span>`
      ).join(" + ") + ` = <span class="bd-meaning">${ex.meaning}</span>`;
      card.appendChild(bd);
      bd.querySelectorAll(".bd-kanji").forEach((el) => {
        el.addEventListener("click", () => openSubKanji(el.dataset.char, el.dataset.meaning));
      });
    }
  });

  document.getElementById("quiz-msg").textContent = "";
  document.getElementById("stroke-canvas").innerHTML = "";
  hanziWriterInstance = null;

  const addBlock = document.getElementById("detail-add-block");
  const addBtn = document.getElementById("btn-add-to-system");
  addBlock.hidden = !k.notInSystem;
  addBtn.disabled = false;
  addBtn.textContent = "+ Добавить в систему";
  addBtn.dataset.char = k.char;
  addBtn.dataset.meaning = k.meaning || "";
  document.getElementById("detail-add-msg").textContent = "";

  const isSingleChar = [...k.char].length === 1; // у составных слов анимация — в блоке «Состав слова»
  document.getElementById("stroke-section").hidden = !isSingleChar;
  renderPartsSection(k);
  renderVerbSection(k);

  if (isSingleChar && typeof HanziWriter !== "undefined") {
    hanziWriterInstance = HanziWriter.create("stroke-canvas", k.char, {
      width: 220, height: 220, padding: 12,
      strokeAnimationSpeed: 1, delayBetweenStrokes: 200,
      strokeColor: "#36465f", outlineColor: "rgba(54,70,95,0.16)",
      highlightColor: "#d2386c", drawingColor: "#d2386c",
      charDataLoader: (char, onLoad, onError) => {
        fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data-jp@0/${encodeURIComponent(char)}.json`)
          .then((res) => { if (!res.ok) throw new Error("no data"); return res.json(); })
          .then(onLoad)
          .catch(onError);
      },
    });
  }

  document.getElementById("detail-overlay").removeAttribute("hidden");
  document.getElementById("detail-close").focus({ preventScroll: true });
}

function readingsHtml(k) {
  const on = (k.on || []).join(" · ");
  const kun = (k.kun || []).filter(Boolean).join(" · ");
  const rows = [];
  if (on) rows.push(`<div class="rd"><small>ОН</small><span lang="ja">${escHtml(on)}</span></div>`);
  if (kun) rows.push(`<div class="rd"><small>${k.isCustom ? "ЧТЕНИЕ" : "КУН"}</small><span lang="ja">${escHtml(kun)}</span></div>`);
  return rows.join("") || `<div class="rd"><span>—</span></div>`;
}

function closeDetail() {
  detailHistory = [];
  currentDetail = null;
  partsToken++;
  document.getElementById("detail-overlay").setAttribute("hidden", "");
  hanziWriterInstance = null;
  if (detailOpener && document.contains(detailOpener) && detailOpener.focus) detailOpener.focus({ preventScroll: true });
  detailOpener = null;
}

/* ---------------- Review (flashcards) ---------------- */
let reviewQueue = [];
let reviewIndex = 0;

function setupReview() {
  const catSelect = document.getElementById("review-category");
  const modeSelect = document.getElementById("review-mode");
  modeSelect.value = reviewMode();
  if (!modeSelect.dataset.bound) {
    modeSelect.addEventListener("change", () => {
      try { localStorage.setItem(REVIEW_MODE_KEY, modeSelect.value); } catch (e) { /* не страшно */ }
      if (reviewQueue.length && reviewIndex < reviewQueue.length) renderReviewCard();
    });
    modeSelect.dataset.bound = "1";
  }
  const prevValue = catSelect.value;
  catSelect.innerHTML = `<option value="all">Все категории</option>` +
    getAllCategories().map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
  if ([...catSelect.options].some((o) => o.value === prevValue)) catSelect.value = prevValue;
  if (!catSelect.dataset.bound) {
    document.getElementById("btn-start-review").addEventListener("click", startReview);
    catSelect.dataset.bound = "1";
  }
}

const REVIEW_MODE_KEY = "kanji_review_mode_v1";
function reviewMode() {
  try { return localStorage.getItem(REVIEW_MODE_KEY) === "type" ? "type" : "flip"; } catch (e) { return "flip"; }
}

/* ---- проверка введённого перевода ---- */
function normAnswer(s) {
  return (s || "").toLowerCase().replace(/ё/g, "е").replace(/\([^)]*\)/g, " ").replace(/[^a-zа-я0-9\s]/g, " ")
    .replace(/\s+/g, " ").trim().replace(/^(to|a|an|the) /, "");
}
function editDistance(a, b) {
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
/* Верно, если введён любой из вариантов значения («есть, кушать» → «есть» или «кушать»); опечатка в 1–2 буквы прощается */
function checkTranslation(input, meaning) {
  const variants = new Set();
  variants.add(normAnswer(meaning));
  meaning.split(/[,;/]/).forEach((p) => variants.add(normAnswer(p)));
  variants.delete("");
  const tries = [normAnswer(input), ...input.split(/[,;/]/).map(normAnswer)].filter(Boolean);
  for (const t of tries) {
    for (const v of variants) {
      if (t === v) return { ok: true };
      const tol = v.length >= 9 ? 2 : v.length >= 5 ? 1 : 0;
      if (tol && editDistance(t, v) <= tol) return { ok: true, typo: v };
    }
  }
  return { ok: false };
}

function startReview() {
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // чтобы пробел и цифры работали сразу
  const cat = document.getElementById("review-category").value;
  let items = allReviewItems();
  if (cat !== "all") items = items.filter((i) => i.category === cat);
  // лёгкое перемешивание
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  reviewQueue = items;
  reviewIndex = 0;
  renderReviewCard();
}

function renderReviewCard() {
  const holder = document.getElementById("review-card-holder");
  if (!reviewQueue.length) {
    holder.innerHTML = `<div class="flashcard-empty">Нет карточек в этой подборке. Добавь слова или выбери другую категорию.</div>`;
    return;
  }
  if (reviewIndex >= reviewQueue.length) {
    holder.innerHTML = `<div class="flashcard-empty">Подборка пройдена 🎉<br><button class="primary" id="btn-restart">Повторить ещё раз</button></div>`;
    document.getElementById("btn-restart").addEventListener("click", startReview);
    return;
  }
  const item = reviewQueue[reviewIndex];
  const total = reviewQueue.length;
  const pct = Math.round((reviewIndex / total) * 100);
  const pos = String(reviewIndex + 1).padStart(3, "0");
  const cat = getAllCategories().find((c) => c.id === item.category);
  const ex = (item.examples || [])[0];
  const readings = [...(item.on || []), ...(item.kun || [])].filter(Boolean).join(" · ");
  const typing = reviewMode() === "type";
  holder.innerHTML = `
    <div class="progress">
      <div class="row"><span class="num">${pos.slice(0, 2)}<b>${pos.slice(2)}</b> / ${String(total).padStart(3, "0")}</span><span>${cat ? escHtml(cat.name) : ""}</span></div>
      <div class="loader" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="--p:${pct}%"></i></div>
    </div>
    <div class="flashcard${typing ? " type-mode" : ""}" id="flashcard">
      <svg class="rings-in" viewBox="0 0 520 520" aria-hidden="true"><circle cx="260" cy="260" r="256"/><circle cx="260" cy="260" r="184"/><circle cx="260" cy="260" r="116"/><circle cx="260" cy="260" r="60"/></svg>
      <div class="char jp${[...item.char].length > 2 ? " is-word" : ""}">${escHtml(item.char)}</div>
      ${typing ? `<form class="type-form" id="type-form" autocomplete="off">
        <input id="type-input" type="text" placeholder="Введи перевод…" aria-label="Перевод слова" autocapitalize="off" spellcheck="false">
        <button class="primary" type="submit">Проверить</button>
        <button class="back-link" type="button" id="type-skip">не помню</button>
      </form>` : `<button class="back-link" id="btn-reveal">показать ответ <span class="kbd">пробел</span></button>`}
      <div class="revealed">
        <div class="readings jp">${escHtml(readings) || "—"}</div>
        <div class="meaning">${escHtml(item.meaning)}</div>
        ${ex ? `<div class="ex"><span class="jp">${ex.word}</span> (${ex.reading}) — ${ex.meaning}</div>` : ""}
      </div>
      ${typing ? '<div class="type-result" id="type-result" aria-live="polite"></div>' : ""}
      <div class="flashcard-actions">
        <button class="again">Повторить <span class="kbd">1</span></button>
        <button class="know">Знаю <span class="kbd">2</span></button>
      </div>
    </div>
    <p class="hint">${typing ? "Enter — проверить ответ" : "Пробел — показать ответ · 1 — повторить · 2 — знаю"}</p>`;
  if (typing) bindTypeForm(item);
  else document.getElementById("btn-reveal").addEventListener("click", () => {
    document.getElementById("flashcard").classList.add("show");
  });
  holder.querySelector(".again").addEventListener("click", () => gradeCard(item, false));
  holder.querySelector(".know").addEventListener("click", () => gradeCard(item, true));
}

/* Режим «ввести перевод»: проверяем ответ, показываем правильный и переходим дальше */
function bindTypeForm(item) {
  const form = document.getElementById("type-form");
  const input = document.getElementById("type-input");
  const res = document.getElementById("type-result");
  const card = document.getElementById("flashcard");
  input.focus();
  const finish = (ok, html) => {
    input.disabled = true;
    form.hidden = true;
    card.classList.add("show", ok ? "is-right" : "is-wrong");
    res.innerHTML = `<div class="tr-verdict ${ok ? "ok" : "bad"}">${html}</div>
      <div class="tr-actions"><button type="button" class="primary" id="type-next">Дальше →</button>
      ${ok ? "" : '<button type="button" class="back-link" id="type-count">я был(а) прав(а) — засчитать</button>'}</div>`;
    const next = document.getElementById("type-next");
    next.focus();
    next.addEventListener("click", () => gradeCard(item, ok));
    const cnt = document.getElementById("type-count");
    if (cnt) cnt.addEventListener("click", () => gradeCard(item, true));
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!val) { input.focus(); return; }
    const r = checkTranslation(val, item.meaning);
    if (r.ok) finish(true, r.typo && normAnswer(val) !== r.typo ? `Верно ✓ <small>(с опечаткой: «${escHtml(r.typo)}»)</small>` : "Верно ✓");
    else finish(false, `Не совсем. Ответ: <b>${escHtml(item.meaning)}</b>`);
  });
  document.getElementById("type-skip").addEventListener("click", () => {
    finish(false, `Ответ: <b>${escHtml(item.meaning)}</b>`);
  });
}

/* Горячие клавиши в «Повторении»: пробел/Enter — показать ответ, 1 — повторить, 2 — знаю */
function bindKeyboard() {
  document.addEventListener("keydown", (e) => {
    if (!document.getElementById("view-review").classList.contains("active")) return;
    if (!document.getElementById("detail-overlay").hidden) return;
    const tag = e.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    const card = document.getElementById("flashcard");
    if (!card || card.classList.contains("type-mode")) return;
    if ((e.key === " " || e.key === "Enter") && tag !== "BUTTON") {
      const reveal = document.getElementById("btn-reveal");
      if (reveal && !card.classList.contains("show")) { e.preventDefault(); reveal.click(); }
    } else if (e.key === "1") {
      const b = card.querySelector(".again"); if (b) b.click();
    } else if (e.key === "2") {
      const b = card.querySelector(".know"); if (b) b.click();
    }
  });
}

function gradeCard(item, knew) {
  const prog = Storage.getProgress()[item.id] || { box: 0, due: Date.now() };
  let box = knew ? Math.min(prog.box + 1, BOX_INTERVALS_DAYS.length - 1) : 0;
  const due = Date.now() + BOX_INTERVALS_DAYS[box] * 86400000;
  Storage.setProgress(item.id, { box, due });
  reviewIndex++;
  renderReviewCard();
}

/* ---------------- Add word ---------------- */

/* ---- Быстрое добавление по переводу: один запрос к бесплатному AI-сервису
   (pollinations.ai — сайт статический, спрятать ключ в клиенте
   всё равно невозможно), который сразу возвращает кандзи, чтение, значение
   и категорию (существующую или новую). Если сервис недоступен — просто
   показываем сообщение, и слово всегда можно добавить вручную ниже. ---- */
function buildLookupPrompt(input, categories) {
  const catList = categories.map((c) => `${c.id}: ${c.name}`).join("; ");
  return [
    "Ты — помощник по изучению японского языка (уровень N5/N4).",
    `Пользователь ввёл слово или фразу (на русском или английском): "${input}".`,
    "Определи:",
    "1) Японское слово (кандзи, если это слово обычно пишут кандзи, иначе хирагана/катакана) — поле word.",
    "2) Чтение этого слова хираганой (фуригана) — поле reading.",
    "3) Короткое значение на русском языке, 1-3 слова — поле meaning.",
    "4) Категорию по смыслу слова — строго одну из этих девяти, в формате id: название:",
    catList,
    "Верни её id в поле category_id. Профессии и члены семьи — people, частицы и связки (が, に, です) — direction, всё, что не подходит — other.",
    "Ответь СТРОГО в виде одного JSON-объекта без пояснений, без markdown, без обратных кавычек, в точности такого вида:",
    "5) Если в слове есть кандзи — значение КАЖДОГО кандзи по отдельности, по-русски, 1-3 слова (поле parts, массив объектов char + meaning, в порядке появления в слове). Для слова без кандзи верни пустой массив.",
    '{"word":"...","reading":"...","meaning":"...","category_id":"...","parts":[{"char":"...","meaning":"..."}]}',
  ].join("\n");
}

async function aiLookupWord(input) {
  const categories = getAllCategories();
  const prompt = buildLookupPrompt(input, categories);
  const raw = await aiAsk(prompt);
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("не удалось разобрать ответ сервиса");
  let data;
  try { data = JSON.parse(match[0]); }
  catch (e) { throw new Error("сервис вернул некорректный JSON"); }
  if (!data.word || !data.reading || !data.meaning) throw new Error("сервис вернул неполный ответ");
  data.category_id = CATEGORIES.some((c) => c.id === data.category_id) ? data.category_id : classifyWord(data.meaning, data).id;
  data.parts = Array.isArray(data.parts)
    ? data.parts.filter((p) => p && typeof p.char === "string" && typeof p.meaning === "string" && data.word.includes(p.char))
        .map((p) => ({ char: p.char, meaning: p.meaning.trim() }))
    : [];
  return data;
}

function showQuickResult(data, catLabel, alts, onPick) {
  const box = document.getElementById("quick-add-result");
  if (!box) return;
  const altHtml = alts && alts.length
    ? `<div class="qr-alts"><span class="qr-alts-t">Другие варианты:</span>${alts.map((h, i) =>
        `<button type="button" class="qr-alt" data-i="${i}"><span class="jp">${escHtml(h.word)}</span> <small>${escHtml(h.meaning.split(";")[0])}</small></button>`).join("")}</div>`
    : "";
  box.innerHTML = `<div class="qr-main"><div class="qr-w jp">${escHtml(data.word)}</div>
    <div><div class="qr-r">${escHtml(data.reading)}</div><div class="qr-m">${escHtml(data.meaning)}</div>
    ${catLabel ? `<span class="qr-c">${escHtml(catLabel)}</span>` : ""}</div></div>${altHtml}`;
  box.hidden = false;
  if (alts && onPick) box.querySelectorAll(".qr-alt").forEach((el) => el.addEventListener("click", () => onPick(alts[+el.dataset.i])));
}

let pendingParts = null; // значения кандзи из быстрого добавления — сохраняем вместе со словом

/* Заполняет форму найденным словом (из словаря или от ИИ) и выбирает тему */
function applyQuickData(data, alts, onPick) {
  const msg = document.getElementById("quick-add-msg");
  document.getElementById("add-word").value = data.word;
  document.getElementById("add-reading").value = data.reading;
  document.getElementById("add-meaning").value = data.meaning;
  pendingParts = { word: data.word, parts: data.parts || [] };
  const enNote = data.fromDict && !data.ru ? " Перевода на русский в словаре нет — значение по-английски, поправь при желании." : "";
  const cat = CATEGORIES.find((c) => c.id === normCat(data.category_id)) || CATEGORIES.find((c) => c.id === "other");
  rebuildAddCategorySelect(cat.id);
  showQuickResult(data, cat.name, alts, onPick);
  const formNote = data.formNote ? ` Ты ввёл форму: ${data.formNote}.` : "";
  const dupNote = findExistingWord(data.word, data.reading) ? " ⚠ Это слово уже есть в твоём списке — повторно оно не добавится." : "";
  msg.textContent = `Нашла: ${data.word} (${data.reading}) — ${data.meaning}.${formNote} Тема: «${cat.name}».${enNote}${dupNote} Проверь поля и нажми «Добавить».`;
}

function bindQuickAdd() {
  const btn = document.getElementById("btn-quick-add");
  const input = document.getElementById("quick-add-input");
  const msg = document.getElementById("quick-add-msg");
  if (!btn) return;
  const run = async () => {
    const text = input.value.trim();
    if (!text) { msg.textContent = "Введи слово или фразу для поиска."; return; }
    btn.disabled = true;
    const oldLabel = btn.textContent;
    btn.textContent = "Ищу…";
    document.dispatchEvent(new Event("suggest-hide"));
    msg.textContent = "";
    document.getElementById("quick-add-result").hidden = true;
    try {
      // 1) встроенный словарь — работает без интернета и без ключей
      let dictError = null;
      try { await loadWordDb(); } catch (e) { dictError = e; }
      const hits = dictError ? [] : searchWords(text);
      if (hits.length) {
        const pick = (h) => {
          const others = hits.filter((x) => x !== h);
          applyQuickData(hitToLookupData(h), others, pick);
        };
        pick(hits[0]);
        return;
      }
      // 2) запасной путь: ИИ — только если в ai-config.js указан ключ
      if (window.AI_CONFIG && (window.AI_CONFIG.key || "").trim()) {
        applyQuickData(await aiLookupWord(text));
        return;
      }
      msg.textContent = dictError
        ? `Словарь не загрузился (${dictError.message}). Заполни поля вручную ниже.`
        : "В словаре такого слова нет. Попробуй другое написание: по-английски, по-русски в начальной форме («станция», «есть») или кандзи/кану. Или заполни поля вручную ниже.";
    } catch (err) {
      msg.textContent = `Не получилось найти автоматически (${err.message}). Заполни поля вручную ниже.`;
    } finally {
      btn.disabled = false;
      btn.textContent = oldLabel;
    }
  };
  btn.addEventListener("click", run);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); run(); } });
}


/* ---------------- Подсказки при вводе нового слова ---------------- */
function attachSuggest(input) {
  const box = document.createElement("div");
  box.className = "suggest"; box.hidden = true; box.setAttribute("role", "listbox");
  // список встаёт в поток страницы сразу под полем и сдвигает остальное вниз — так он не перекрывает кнопки
  (input.closest(".form-row, .quick-add-row") || input.parentElement).after(box);
  let items = [], active = -1, timer = null;
  const hide = () => { box.hidden = true; active = -1; };
  const pick = (h) => {
    hide();
    const data = hitToLookupData(h);
    applyQuickData(data);
    if (input.id === "quick-add-input") input.value = h.word;
  };
  const render = () => {
    box.innerHTML = "";
    items.forEach((h, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sg-item" + (i === active ? " on" : ""); b.setAttribute("role", "option");
      const note = h.formNote ? `<span class="sg-tag">${escHtml(h.formNote)}</span>` : h.already ? `<span class="sg-tag dup">уже есть</span>` : "";
      b.innerHTML = `<span class="sg-w jp">${escHtml(h.word)}</span><span class="sg-r jp">${escHtml(h.reading)}</span><span class="sg-m">${escHtml(h.meaning.split(";")[0])}</span>${note}`;
      b.addEventListener("mousedown", (e) => { e.preventDefault(); pick(h); });
      box.appendChild(b);
    });
  };
  const run = async () => {
    const q = input.value.trim();
    const ja = /[\u3040-\u30ff\u4e00-\u9fff]/.test(q);
    if (!q || (!ja && q.length < 2)) { hide(); return; }
    try { await loadWordDb(); } catch (e) { return; }
    if (input.value.trim() !== q) return; // пока грузилось, текст поменялся
    items = searchWords(q).slice(0, 6);
    if (!items.length) { hide(); return; }
    active = -1; render(); box.hidden = false;
  };
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 120); });
  // список не закрывается при уходе из поля (иначе страница «прыгает» под курсором в момент клика по кнопке);
  // он убирается при выборе, Esc, фокусе в другом поле и после отправки формы
  input.addEventListener("focus", () => { document.dispatchEvent(new Event("suggest-hide")); loadWordDb().catch(() => {}); });
  document.addEventListener("suggest-hide", hide);
  input.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      render();
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault(); e.stopImmediatePropagation(); pick(items[active]);
    } else if (e.key === "Escape") hide();
  });
}

function rebuildAddCategorySelect(selectedId) {
  const catSelect = document.getElementById("add-category");
  catSelect.innerHTML = CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
  catSelect.value = normCat(selectedId || "other");
  return catSelect;
}

function runAutoClassify() {
  const meaning = document.getElementById("add-meaning").value.trim();
  const hint = document.getElementById("add-category-hint");
  if (!meaning) {
    rebuildAddCategorySelect("other");
    hint.textContent = "";
    return;
  }
  const result = classifyWord(meaning, {
    word: document.getElementById("add-word").value.trim(),
    reading: document.getElementById("add-reading").value.trim(),
  });
  rebuildAddCategorySelect(result.id);
  hint.textContent = `Определено автоматически: «${result.name}». Можно выбрать другую в списке.`;
}

function bindAddForm() {
  const form = document.getElementById("add-form");
  rebuildAddCategorySelect("other");

  document.getElementById("add-meaning").addEventListener("blur", runAutoClassify);
  document.getElementById("add-category").addEventListener("change", () => {
    document.getElementById("add-category-hint").textContent = "";
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const word = document.getElementById("add-word").value.trim();
    const reading = document.getElementById("add-reading").value.trim();
    const meaning = document.getElementById("add-meaning").value.trim();
    const catSelect = document.getElementById("add-category");
    let category = normCat(catSelect.value);
    if (!word || !meaning) {
      document.getElementById("add-msg").textContent = "Заполни хотя бы слово и значение.";
      return;
    }
    const dup = findExistingWord(word, reading);
    if (dup) {
      const dc = getAllCategories().find((c) => c.id === normCat(dup.entry.category));
      document.getElementById("add-msg").textContent = dup.where === "custom"
        ? `Такое слово уже есть в «Моих словах»${dc ? " (тема «" + dc.name + "»)" : ""}: ${dup.entry.word} — ${dup.entry.meaning}. Повторно не добавляю.`
        : `Этот знак уже есть среди встроенных кандзи${dc ? " (тема «" + dc.name + "»)" : ""}: ${dup.entry.char} — ${dup.entry.meaning}. Повторно не добавляю.`;
      return;
    }
    const entry = { word, reading, meaning, category };
    if (pendingParts && pendingParts.word === word && pendingParts.parts.length) entry.parts = pendingParts.parts;
    Storage.addCustomWord(entry);
    invalidateFormIndex();
    pendingParts = null;
    form.reset();
    document.dispatchEvent(new Event("suggest-hide"));
    document.getElementById("quick-add-result").hidden = true;
    rebuildAddCategorySelect("other");
    document.getElementById("add-category-hint").textContent = "";
    renderCategories();
    document.getElementById("add-msg").textContent = `Добавлено: ${word} — сохранено${Storage.isCloudEnabled() && Storage.isSignedIn() ? " и синхронизировано" : " локально в этом браузере"}.`;
  });
}

/* Небольшое всплывающее сообщение с кнопкой «Отменить» */
let toastTimer = null;
function showToast(text, actionLabel, onAction) {
  let t = document.getElementById("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status");
    document.body.appendChild(t);
  }
  t.innerHTML = `<span></span>${actionLabel ? `<button type="button">${escHtml(actionLabel)}</button>` : ""}`;
  t.firstChild.textContent = text;
  if (actionLabel) t.querySelector("button").addEventListener("click", () => { clearTimeout(toastTimer); t.classList.remove("show"); onAction(); });
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 7000);
}

function refreshAfterWordChange() {
  invalidateFormIndex();
  renderCategories();
  if (document.getElementById("view-mywords").classList.contains("active")) renderMyWords();
}

function deleteCustomWithUndo(w) {
  Storage.deleteCustomWord(w.id);
  refreshAfterWordChange();
  showToast(`Удалено: ${w.word}`, "Отменить", () => {
    Storage.addCustomWord(w); // тот же id и те же поля
    refreshAfterWordChange();
  });
}

function hideBuiltinWithUndo(char) {
  Storage.hideBuiltin(char);
  refreshAfterWordChange();
  showToast(`Убрано из списка: ${char}`, "Отменить", () => {
    Storage.unhideBuiltin(char);
    refreshAfterWordChange();
  });
}

function duplicateWords() {
  const seen = new Set(), dups = [];
  Storage.getCustomWords().forEach((w) => {
    const key = w.word + "|" + (w.reading || "");
    if (seen.has(key)) dups.push(w); else seen.add(key);
  });
  return dups;
}

function renderMyWords() {
  const list = document.getElementById("my-words-list");
  const words = Storage.getCustomWords();
  const hidden = Storage.getHidden();
  const dups = duplicateWords();
  list.innerHTML = "";
  if (dups.length) {
    const bar = document.createElement("div");
    bar.className = "mw-bar";
    bar.innerHTML = `<span>Найдено повторов: ${dups.length}</span><button type="button" class="line">Убрать повторы</button>`;
    bar.querySelector("button").addEventListener("click", () => {
      const removed = dups.slice();
      removed.forEach((w) => Storage.deleteCustomWord(w.id));
      refreshAfterWordChange();
      showToast(`Убрано повторов: ${removed.length}`, "Отменить", () => {
        removed.forEach((w) => Storage.addCustomWord(w));
        refreshAfterWordChange();
      });
    });
    list.appendChild(bar);
  }
  if (!words.length) {
    const empty = document.createElement("div");
    empty.className = "flashcard-empty";
    empty.textContent = "Пока нет добавленных слов — используй вкладку «Добавить слово».";
    list.appendChild(empty);
  }
  words.forEach((w) => {
    const row = document.createElement("div");
    row.className = "my-word-row";
    const wcat = getAllCategories().find((c) => c.id === w.category);
    row.innerHTML = `<span class="w jp">${escHtml(w.word)}</span><span class="r jp">${escHtml(w.reading || "")}</span><span class="m">${escHtml(w.meaning)}</span>${wcat ? `<span class="chip">${escHtml(wcat.name)}</span>` : ""}<button class="del" title="удалить" aria-label="Удалить слово ${escHtml(w.word)}">✕</button>`;
    row.querySelector(".del").addEventListener("click", () => deleteCustomWithUndo(w));
    list.appendChild(row);
  });
  if (hidden.length) {
    const h = document.createElement("div");
    h.className = "mw-hidden";
    h.innerHTML = `<h3>Убрано из встроенных знаков (${hidden.length})</h3>`;
    hidden.forEach((ch) => {
      const k = findKanjiByChar(ch);
      const r = document.createElement("div");
      r.className = "mw-hidden-row";
      r.innerHTML = `<span class="jp">${escHtml(ch)}</span><span>${k ? escHtml(k.meaning) : ""}</span><button type="button" class="line">Вернуть</button>`;
      r.querySelector("button").addEventListener("click", () => { Storage.unhideBuiltin(ch); refreshAfterWordChange(); });
      h.appendChild(r);
    });
    list.appendChild(h);
  }
}

/* ---------------- Auth (optional cloud sync) ---------------- */
function renderAuthStatus(user) {
  const el = document.getElementById("auth-status");
  const block = document.getElementById("auth-block");
  const note = document.getElementById("auth-note");
  block.removeAttribute("hidden");
  if (!Storage.isCloudEnabled()) {
    el.textContent = "Локальный режим · данные только в этом браузере";
    document.getElementById("auth-form").setAttribute("hidden", "");
    document.getElementById("signout-row").setAttribute("hidden", "");
    document.getElementById("btn-toggle-mode").setAttribute("hidden", "");
    document.getElementById("btn-forgot-password").setAttribute("hidden", "");
    document.getElementById("google-row").setAttribute("hidden", "");
    if (note) note.textContent = "Синхронизация на этом сайте не включена: чтобы слова были видны на всех устройствах, нужно один раз подключить бесплатную базу Firebase (инструкция — docs/FIREBASE.md) и вписать ключи в firebase-config.js.";
    return;
  }
  document.getElementById("btn-toggle-mode").removeAttribute("hidden");
  document.getElementById("btn-forgot-password").removeAttribute("hidden");
  if (user) {
    const st = Storage.getCloudState();
    el.textContent = st === "live" ? `Синхронизировано · ${user.email}` : st === "error" ? `Ошибка синхронизации · ${user.email}` : `Подключаюсь… · ${user.email}`;
    if (note) note.textContent = st === "live"
      ? "Слова, прогресс и скрытые знаки синхронизируются между всеми устройствами, где ты вошла в эту запись."
      : st === "error" ? "Не удалось связаться с облаком — данные сохранены на устройстве и отправятся позже. Проверь интернет и правила Firestore (docs/FIREBASE.md)." : "";
    document.getElementById("auth-form").setAttribute("hidden", "");
    document.getElementById("google-row").setAttribute("hidden", "");
    document.getElementById("btn-toggle-mode").setAttribute("hidden", "");
    document.getElementById("btn-forgot-password").setAttribute("hidden", "");
    document.getElementById("signout-row").removeAttribute("hidden");
  } else {
    document.getElementById("google-row").removeAttribute("hidden");
    el.textContent = "Не вошла · данные только на этом устройстве";
    if (note) note.textContent = "Войди в свою запись (на каждом устройстве одну и ту же) — слова появятся везде. Слова, добавленные на этом устройстве, подтянутся в запись автоматически.";
    document.getElementById("auth-form").removeAttribute("hidden");
    document.getElementById("signout-row").setAttribute("hidden", "");
  }
}

const AUTH_ERRORS = {
  "auth/unauthorized-domain": "Этот адрес сайта не добавлен в Firebase: Authentication → Settings → Authorized domains → добавь домен сайта (например, твой-сайт.netlify.app).",
  "auth/operation-not-allowed": "Этот способ входа не включён в Firebase: Authentication → Sign-in method → включи Google (или Email/Password).",
  "auth/popup-closed-by-user": "Окно входа закрыто — попробуй ещё раз.",
  "auth/cancelled-popup-request": "Окно входа закрыто — попробуй ещё раз.",
  "auth/network-request-failed": "Нет связи с интернетом.",
  "auth/invalid-credential": "Неверный email или пароль.",
  "auth/wrong-password": "Неверный email или пароль.",
  "auth/user-not-found": "Такой записи нет — нажми «Нет аккаунта? Создать».",
  "auth/email-already-in-use": "Такая запись уже есть — нажми «Уже есть аккаунт? Войти».",
  "auth/weak-password": "Пароль слишком короткий (минимум 6 символов).",
};
const authErrorText = (err) => AUTH_ERRORS[err && err.code] || (err && err.message) || "Не получилось войти.";

function bindAuthForm() {
  const form = document.getElementById("auth-form");
  if (!form) return;
  const gbtn = document.getElementById("btn-google");
  gbtn.addEventListener("click", () => {
    const msg = document.getElementById("google-msg");
    msg.textContent = ""; gbtn.disabled = true;
    Storage.signInWithGoogle()
      .catch((err) => { msg.textContent = authErrorText(err); })
      .finally(() => { gbtn.disabled = false; });
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("auth-email").value.trim();
    const pass = document.getElementById("auth-password").value;
    const mode = form.dataset.mode || "signin";
    const action = mode === "signup" ? Storage.signUp(email, pass) : Storage.signIn(email, pass);
    action.catch((err) => { document.getElementById("auth-msg").textContent = authErrorText(err); });
  });
  document.getElementById("btn-toggle-mode").addEventListener("click", () => {
    const isSignup = form.dataset.mode === "signup";
    form.dataset.mode = isSignup ? "signin" : "signup";
    document.getElementById("auth-submit").textContent = isSignup ? "Войти" : "Создать аккаунт";
    document.getElementById("btn-toggle-mode").textContent = isSignup ? "Нет аккаунта? Создать" : "Уже есть аккаунт? Войти";
  });
  document.getElementById("btn-signout")?.addEventListener("click", () => Storage.signOut());
  document.getElementById("btn-forgot-password")?.addEventListener("click", () => {
    const email = document.getElementById("auth-email").value.trim();
    const msg = document.getElementById("auth-msg");
    if (!email) {
      msg.textContent = "Сначала впиши email в поле выше, потом нажми «Забыла пароль?».";
      return;
    }
    Storage.resetPassword(email)
      .then(() => {
        msg.textContent = `Письмо со ссылкой для сброса пароля отправлено на ${email} — проверь почту.`;
      })
      .catch((err) => { msg.textContent = authErrorText(err); });
  });
}
