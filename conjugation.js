/* ===========================================================
   Спряжение глаголов.

   1) Движок: из словарной формы (行く / いく) строит все формы —
      ます, ません, ました, ませんでした, ましょう, ない, なかった, た, て,
      たい, ば, потенциал, волевая — и отдельно для кандзи-записи, и для
      хираганы. Работает для глаголов I группы (godan), II группы (ichidan)
      и неправильных (する, 来る, 行く в て/た-форме).
   2) Для 12 глаголов колоды (VERB_DATA) — готовые примеры предложений
      по формам. Для добавленных пользователем глаголов — таблица форм
      и (по кнопке, нужен интернет) примеры от ИИ.
   =========================================================== */

const GODAN_ROWS = {
  "う": { i: "い", a: "わ", e: "え", o: "お", te: "って", ta: "った" },
  "く": { i: "き", a: "か", e: "け", o: "こ", te: "いて", ta: "いた" },
  "ぐ": { i: "ぎ", a: "が", e: "げ", o: "ご", te: "いで", ta: "いだ" },
  "す": { i: "し", a: "さ", e: "せ", o: "そ", te: "して", ta: "した" },
  "つ": { i: "ち", a: "た", e: "て", o: "と", te: "って", ta: "った" },
  "ぬ": { i: "に", a: "な", e: "ね", o: "の", te: "んで", ta: "んだ" },
  "ぶ": { i: "び", a: "ば", e: "べ", o: "ぼ", te: "んで", ta: "んだ" },
  "む": { i: "み", a: "ま", e: "め", o: "も", te: "んで", ta: "んだ" },
  "る": { i: "り", a: "ら", e: "れ", o: "ろ", te: "って", ta: "った" },
};

/* Глаголы на -iru/-eru, которые всё равно спрягаются как I группа */
const GODAN_RU_KANJI = ["帰る", "入る", "走る", "知る", "切る", "要る", "減る", "喋る", "滑る", "参る", "散る", "握る", "照る", "限る", "蹴る", "練る", "焦る", "湿る", "茂る", "遮る"];
const GODAN_RU_KANA = ["はいる", "はしる", "しる", "すべる", "まいる", "ちる", "にぎる", "かぎる", "しゃべる"];
const I_E_ROW = "いきしちにひみりぎじびぴえけせてねへめれげぜでべぺ";
const POLITE_I_VERBS = ["いらっしゃる", "おっしゃる", "くださる", "なさる", "ござる"]; // ます-форма: …います

const VERB_GROUP_KEY = "kanji_verb_group_v1";
const VERB_EXAMPLES_KEY = "kanji_verb_examples_v1";

function lsRead(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || "null") || fallback; } catch (e) { return fallback; }
}
function lsWrite(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* приватный режим — не страшно */ }
}

const HAN_RE = /\p{Script=Han}/u;
const hasKanji = (s) => HAN_RE.test(s || "");

/* ---------- Определение группы по словарной форме ---------- */
function detectVerbGroup(ja, kana) {
  if (/する$/.test(ja)) return { group: "suru", sure: true };
  if (/来る$/.test(ja) || ja === "くる") return { group: "kuru", sure: true };
  const last = ja.slice(-1);
  if (last === "る") {
    if (GODAN_RU_KANJI.some((e) => ja.endsWith(e)) || GODAN_RU_KANA.some((e) => ja.endsWith(e))) {
      return { group: "godan", sure: true };
    }
    const k = kana || (hasKanji(ja) ? "" : ja);
    const pen = k.slice(-2, -1);
    if (!pen) return { group: "godan", sure: false };
    return I_E_ROW.includes(pen) ? { group: "ichidan", sure: false } : { group: "godan", sure: true };
  }
  if (GODAN_ROWS[last]) return { group: "godan", sure: true };
  return null; // не похоже на глагол
}

/* ---------- Сам движок: формы одной строки (кандзи-запись ИЛИ хирагана) ---------- */
function conjugateString(str, group, fl) {
  const f = { dict: str };
  const finish = (stems) => {
    f.masu = stems.i + "ます";
    f.masen = stems.i + "ません";
    f.mashita = stems.i + "ました";
    f.masendeshita = stems.i + "ませんでした";
    f.mashou = stems.i + "ましょう";
    f.nai = stems.nai;
    f.nakatta = stems.nai.slice(0, -1) + "かった";
    f.te = stems.te;
    f.ta = stems.ta;
    f.tai = stems.i + "たい";
    f.ba = stems.ba;
    f.potential = stems.pot;
    f.volitional = stems.vol;
    return f;
  };

  if (group === "suru") {
    const b = str.slice(0, -2);
    return finish({ i: b + "し", nai: b + "しない", te: b + "して", ta: b + "した", ba: b + "すれば", pot: b + "できる", vol: b + "しよう" });
  }
  if (group === "kuru") {
    const kanji = str.endsWith("来る");
    const b = str.slice(0, -2);
    const ki = kanji ? "来" : "き", ko = kanji ? "来" : "こ", ku = kanji ? "来" : "く";
    return finish({ i: b + ki, nai: b + ko + "ない", te: b + ki + "て", ta: b + ki + "た", ba: b + ku + "れば", pot: b + ko + "られる", vol: b + ko + "よう" });
  }
  if (group === "ichidan") {
    const s = str.slice(0, -1);
    return finish({ i: s, nai: s + "ない", te: s + "て", ta: s + "た", ba: s + "れば", pot: s + "られる", vol: s + "よう" });
  }
  // godan
  const c = str.slice(-1);
  const s = str.slice(0, -1);
  const R = GODAN_ROWS[c];
  if (!R) return null;
  const politeI = POLITE_I_VERBS.some((v) => str.endsWith(v)) ? "い" : R.i;
  const nai = /(ある|有る)$/.test(str) ? str.slice(0, -2) + "ない" : s + R.a + "ない";
  return finish({
    i: s + politeI,
    nai,
    te: s + (fl.iku ? "って" : R.te),
    ta: s + (fl.iku ? "った" : R.ta),
    ba: s + R.e + "ば",
    pot: s + R.e + "る",
    vol: s + R.o + "う",
  });
}

/* ---------- Описание форм ---------- */
const VERB_FORM_INFO = [
  { group: "Вежливый стиль", rows: [
    { id: "masu", name: "ます-форма", mean: "делаю / буду делать" },
    { id: "masen", name: "ません", mean: "не делаю / не буду делать" },
    { id: "mashita", name: "ました", mean: "делал(а)" },
    { id: "masendeshita", name: "ませんでした", mean: "не делал(а)" },
    { id: "mashou", name: "ましょう", mean: "давайте сделаем" },
  ]},
  { group: "Простой (разговорный) стиль", rows: [
    { id: "dict", name: "Словарная форма", mean: "делать; делаю" },
    { id: "nai", name: "ない-форма", mean: "не делаю" },
    { id: "ta", name: "た-форма", mean: "делал(а)" },
    { id: "nakatta", name: "なかった-форма", mean: "не делал(а)" },
  ]},
  { group: "Связки и желание", rows: [
    { id: "te", name: "て-форма", mean: "«и…», просьба 〜てください, 〜ています, 〜てもいい" },
    { id: "tai", name: "たい-форма", mean: "хочу делать" },
  ]},
  { group: "Дальше (Genki 2)", later: true, rows: [
    { id: "ba", name: "ば-форма", mean: "если сделать" },
    { id: "potential", name: "Потенциал", mean: "могу делать" },
    { id: "volitional", name: "Волевая форма", mean: "давай сделаем / собираюсь" },
  ]},
];

function verbRuleText(formId, group, dictJa, fl) {
  if (group === "suru") {
    return { masu: "し + ます", masen: "し + ません", mashita: "し + ました", masendeshita: "し + ませんでした", mashou: "し + ましょう",
      dict: "—", nai: "し + ない", ta: "し + た", nakatta: "し + なかった", te: "し + て", tai: "し + たい", ba: "する → すれば", potential: "できる (особая форма)", volitional: "し + よう" }[formId];
  }
  if (group === "kuru") {
    return { masu: "き + ます", masen: "き + ません", mashita: "き + ました", masendeshita: "き + ませんでした", mashou: "き + ましょう",
      dict: "—", nai: "こ + ない", ta: "き + た", nakatta: "こ + なかった", te: "き + て", tai: "き + たい", ba: "くる → くれば", potential: "こ + られる", volitional: "こ + よう" }[formId];
  }
  if (group === "ichidan") {
    return { masu: "убрать る + ます", masen: "убрать る + ません", mashita: "убрать る + ました", masendeshita: "убрать る + ませんでした", mashou: "убрать る + ましょう",
      dict: "—", nai: "убрать る + ない", ta: "убрать る + た", nakatta: "убрать る + なかった", te: "убрать る + て", tai: "убрать る + たい", ba: "る → れば", potential: "убрать る + られる", volitional: "убрать る + よう" }[formId];
  }
  const c = dictJa.slice(-1);
  const R = GODAN_ROWS[c];
  if (!R) return "";
  const te = fl.iku ? "って" : R.te, ta = fl.iku ? "った" : R.ta;
  return {
    masu: `${c} → ${R.i} + ます`, masen: `${c} → ${R.i} + ません`, mashita: `${c} → ${R.i} + ました`,
    masendeshita: `${c} → ${R.i} + ませんでした`, mashou: `${c} → ${R.i} + ましょう`,
    dict: "—", nai: `${c} → ${R.a} + ない`, ta: `${c} → ${ta}`, nakatta: `${c} → ${R.a} + なかった`,
    te: `${c} → ${te}`, tai: `${c} → ${R.i} + たい`, ba: `${c} → ${R.e}ば`, potential: `${c} → ${R.e}る`, volitional: `${c} → ${R.o}う`,
  }[formId];
}

const VERB_GROUP_TEXT = {
  godan: { badge: "I группа · глаголы на -u (godan)", tip: "Меняется последний слог: он «ползёт» по строке азбуки — く → き / か / いて …" },
  ichidan: { badge: "II группа · глаголы на -ru (ichidan)", tip: "Отбрасываем る и добавляем окончание — основа не меняется." },
  suru: { badge: "Неправильный глагол", tip: "する — неправильный: формы нужно просто запомнить (し / さ / す…)." },
  kuru: { badge: "Неправильный глагол", tip: "来る — неправильный: чтение иероглифа меняется (き / こ / く), а в письме он остаётся 来." },
};

/* ---------- Примеры предложений для глаголов колоды ----------
   dict/kana/group — словарная форма; o — «дополнение» для всех примеров;
   ru — русские формы для перевода: inf (наст. инфинитив после «хочу/можно»),
   pres (я…), past (я … -л(а)), lets («давайте вместе …»), imp («пожалуйста, …»), impNeg (с «не»). */
const VERB_DATA = {
  "行": { dict: "行く", kana: "いく", group: "godan", iku: true,
    o: { ja: "学校へ", kana: "がっこうへ", ru: "в школу" },
    ru: { inf: "пойти", pres: "иду", past: "ходил(а)", lets: "пойдём", imp: "идите", impNeg: "не ходите" } },
  "来": { dict: "来る", kana: "くる", group: "kuru",
    o: { ja: "ここへ", kana: "ここへ", ru: "сюда" },
    ru: { inf: "прийти", pres: "прихожу", past: "приходил(а)", lets: "придём", imp: "приходите", impNeg: "не приходите" } },
  "食": { dict: "食べる", kana: "たべる", group: "ichidan",
    o: { ja: "りんごを", kana: "りんごを", ru: "яблоко" },
    ru: { inf: "съесть", pres: "ем", past: "ел(а)", lets: "съедим", imp: "ешьте", impNeg: "не ешьте" } },
  "飲": { dict: "飲む", kana: "のむ", group: "godan",
    o: { ja: "お茶を", kana: "おちゃを", ru: "чай" },
    ru: { inf: "выпить", pres: "пью", past: "пил(а)", lets: "выпьем", imp: "пейте", impNeg: "не пейте" } },
  "見": { dict: "見る", kana: "みる", group: "ichidan",
    o: { ja: "テレビを", kana: "てれびを", ru: "телевизор" },
    ru: { inf: "посмотреть", pres: "смотрю", past: "смотрел(а)", lets: "посмотрим", imp: "смотрите", impNeg: "не смотрите" } },
  "聞": { dict: "聞く", kana: "きく", group: "godan",
    o: { ja: "音楽を", kana: "おんがくを", ru: "музыку" },
    ru: { inf: "послушать", pres: "слушаю", past: "слушал(а)", lets: "послушаем", imp: "слушайте", impNeg: "не слушайте" } },
  "読": { dict: "読む", kana: "よむ", group: "godan",
    o: { ja: "本を", kana: "ほんを", ru: "книгу" },
    ru: { inf: "прочитать", pres: "читаю", past: "читал(а)", lets: "почитаем", imp: "читайте", impNeg: "не читайте" } },
  "書": { dict: "書く", kana: "かく", group: "godan",
    o: { ja: "手紙を", kana: "てがみを", ru: "письмо" },
    ru: { inf: "написать", pres: "пишу", past: "писал(а)", lets: "напишем", imp: "напишите", impNeg: "не пишите" } },
  "話": { dict: "話す", kana: "はなす", group: "godan",
    o: { ja: "日本語で", kana: "にほんごで", ru: "по-японски" },
    ru: { inf: "поговорить", pres: "говорю", past: "говорил(а)", lets: "поговорим", imp: "говорите", impNeg: "не говорите" } },
  "買": { dict: "買う", kana: "かう", group: "godan",
    o: { ja: "パンを", kana: "ぱんを", ru: "хлеб" },
    ru: { inf: "купить", pres: "покупаю", past: "покупал(а)", lets: "купим", imp: "купите", impNeg: "не покупайте" } },
  "立": { dict: "立つ", kana: "たつ", group: "godan",
    o: { ja: "駅の前に", kana: "えきのまえに", ru: "перед станцией" },
    ru: { inf: "встать", pres: "встаю", past: "встал(а)", lets: "встанем", imp: "встаньте", impNeg: "не вставайте" } },
  "休": { dict: "休む", kana: "やすむ", group: "godan",
    o: { ja: "ここで", kana: "ここで", ru: "здесь" },
    ru: { inf: "отдохнуть", pres: "отдыхаю", past: "отдыхал(а)", lets: "отдохнём", imp: "отдохните", impNeg: "не отдыхайте" } },
};
const VERB_BY_DICT = Object.fromEntries(Object.values(VERB_DATA).map((v) => [v.dict, v]));

/* Рамки предложений: одна форма — одно предложение */
const VERB_FRAMES = [
  { form: "masu", tag: "ます · обычно, в будущем", pre: "毎日、", preK: "まいにち、", suf: "。", sufK: "。",
    ru: (r, o) => `Каждый день я ${r.pres} ${o}.` },
  { form: "masen", tag: "ません · не делаю", pre: "", preK: "", suf: "。", sufK: "。",
    ru: (r, o) => `Я не ${r.pres} ${o}.` },
  { form: "mashita", tag: "ました · сделал(а)", pre: "昨日、", preK: "きのう、", suf: "。", sufK: "。",
    ru: (r, o) => `Вчера я ${r.past} ${o}.` },
  { form: "masendeshita", tag: "ませんでした · не сделал(а)", pre: "昨日、", preK: "きのう、", suf: "。", sufK: "。",
    ru: (r, o) => `Вчера я не ${r.past} ${o}.` },
  { form: "mashou", tag: "ましょう · давайте", pre: "一緒に", preK: "いっしょに", suf: "。", sufK: "。",
    ru: (r, o) => `Давайте вместе ${r.lets} ${o}.` },
  { form: "te", tag: "て + ください · просьба", pre: "", preK: "", suf: "ください。", sufK: "ください。",
    ru: (r, o) => `Пожалуйста, ${r.imp} ${o}.` },
  { form: "te", tag: "て + もいいですか · разрешение", pre: "", preK: "", suf: "もいいですか。", sufK: "もいいですか。",
    ru: (r, o) => `Можно ${r.inf} ${o}?` },
  { form: "nai", tag: "ない + でください · «не надо»", pre: "", preK: "", suf: "でください。", sufK: "でください。",
    ru: (r, o) => `Пожалуйста, ${r.impNeg} ${o}.` },
  { form: "nai", tag: "ない · просто «не делаю»", pre: "", preK: "", suf: "。", sufK: "。",
    ru: (r, o) => `Я не ${r.pres} ${o}. (разговорный стиль)` },
  { form: "ta", tag: "た · просто «сделал(а)»", pre: "昨日、", preK: "きのう、", suf: "。", sufK: "。",
    ru: (r, o) => `Вчера я ${r.past} ${o}. (разговорный стиль)` },
  { form: "tai", tag: "たい · хочу", pre: "", preK: "", suf: "です。", sufK: "です。",
    ru: (r, o) => `Я хочу ${r.inf} ${o}.` },
];

/* ---------- Что за глагол перед нами? ---------- */
function resolveVerb(k) {
  if (!k) return null;
  let base = null;
  if (!k.isCustom && k.category === "verb" && VERB_DATA[k.char]) {
    base = { ...VERB_DATA[k.char], builtin: VERB_DATA[k.char], sure: true };
  } else if (k.isCustom && k.category === "verb") {
    const ja = (k.char || "").trim();
    if (VERB_BY_DICT[ja]) {
      const d = VERB_BY_DICT[ja];
      base = { ...d, builtin: d, sure: true };
    } else {
      const kana = ((k.kun && k.kun[0]) || "").trim() || (hasKanji(ja) ? "" : ja);
      const det = detectVerbGroup(ja, kana);
      if (!det) return null;
      base = { dict: ja, kana, group: det.group, sure: det.sure, iku: /(行く|いく)$/.test(ja) && /いく$/.test(kana || ja), builtin: null };
      const ovr = lsRead(VERB_GROUP_KEY, {})[ja];
      if (ovr === "godan" || ovr === "ichidan") { base.group = ovr; base.sure = true; base.overridden = true; }
    }
  }
  if (!base) return null;
  const jaForms = conjugateString(base.dict, base.group, { iku: !!base.iku });
  if (!jaForms) return null;
  const kanaForms = base.kana ? conjugateString(base.kana, base.group, { iku: !!base.iku }) : null;
  return { ...base, forms: { ja: jaForms, kana: kanaForms } };
}

/* Подсветка изменившейся части: общее начало обычным цветом, хвост — малиновым */
function hlTail(base, form) {
  let i = 0;
  while (i < base.length && i < form.length && base[i] === form[i]) i++;
  if (i === form.length) return escHtml(form);
  return `${escHtml(form.slice(0, i))}<b>${escHtml(form.slice(i))}</b>`;
}

function verbRowHtml(row, v) {
  const ja = v.forms.ja[row.id];
  const kana = v.forms.kana ? v.forms.kana[row.id] : null;
  const rule = verbRuleText(row.id, v.group, v.dict, { iku: !!v.iku });
  const baseJa = v.dict, baseKana = v.kana;
  return `<div class="vrow">
    <div class="vlab"><span class="vname">${escHtml(row.name)}</span><span class="vmean">${escHtml(row.mean)}</span>${rule && rule !== "—" ? `<span class="vrule jp">${escHtml(rule)}</span>` : ""}</div>
    <div class="vval"><span class="jp vja">${row.id === "dict" ? escHtml(ja) : hlTail(baseJa, ja)}</span>${kana && kana !== ja ? `<span class="jp vkana">${row.id === "dict" ? escHtml(kana) : hlTail(baseKana, kana)}</span>` : ""}</div>
  </div>`;
}

function verbExampleHtml(tag, jaHtml, kanaHtml, ru) {
  return `<div class="wrow vex">
    <span class="vtag">${escHtml(tag)}</span>
    <div class="example-row"><span class="jp">${jaHtml}</span><span class="ru">${escHtml(ru)}</span></div>
    ${kanaHtml ? `<div class="vkana-line jp">${kanaHtml}</div>` : ""}
  </div>`;
}

function builtinExamplesHtml(v) {
  const d = v.builtin;
  return VERB_FRAMES.map((fr) => {
    const fj = v.forms.ja[fr.form], fk = v.forms.kana[fr.form];
    const ja = `${escHtml(fr.pre + d.o.ja)}<b>${escHtml(fj)}</b>${escHtml(fr.suf)}`;
    const kana = `${escHtml(fr.preK + d.o.kana)}<b>${escHtml(fk)}</b>${escHtml(fr.sufK)}`;
    return verbExampleHtml(fr.tag, ja, kana, fr.ru(d.ru, d.o.ru));
  }).join("");
}

function aiExamplesHtml(v, list) {
  return list.map((ex) => {
    const info = VERB_FRAMES.find((f) => f.form === ex.form) || { tag: ex.form };
    const tag = ex.tag || info.tag;
    const target = v.forms.ja[ex.form];
    const idx = ex.ja.indexOf(target);
    const ja = idx >= 0
      ? `${escHtml(ex.ja.slice(0, idx))}<b>${escHtml(target)}</b>${escHtml(ex.ja.slice(idx + target.length))}`
      : escHtml(ex.ja);
    return verbExampleHtml(tag, ja, escHtml(ex.kana || ""), ex.ru);
  }).join("");
}

/* ---------- ИИ-примеры для добавленных глаголов ---------- */
const AI_EXAMPLE_FORMS = [
  { form: "masu", tag: "ます · обычно, в будущем", ask: "вежливое настоящее/будущее (ます)" },
  { form: "masen", tag: "ません · не делаю", ask: "вежливое отрицание (ません)" },
  { form: "mashita", tag: "ました · сделал(а)", ask: "вежливое прошедшее (ました)" },
  { form: "mashou", tag: "ましょう · давайте", ask: "приглашение (ましょう)" },
  { form: "te", tag: "て + ください · просьба", ask: "просьба: て-форма + ください" },
  { form: "nai", tag: "ない + でください · «не надо»", ask: "просьба не делать: ない-форма + でください" },
  { form: "ta", tag: "た · просто «сделал(а)»", ask: "простое прошедшее (た)" },
  { form: "tai", tag: "たい · хочу", ask: "желание: たい-форма + です" },
];

async function aiVerbExamples(v) {
  const lines = AI_EXAMPLE_FORMS.map((f) => `- ${f.form}: ${f.ask}; готовая форма глагола: ${v.forms.ja[f.form]}`);
  const prompt = [
    "Ты — помощник по изучению японского языка (уровень N5).",
    `Глагол: ${v.dict}${v.kana ? " (" + v.kana + ")" : ""}.`,
    "Составь по ОДНОМУ очень простому предложению (4-8 слов, лексика N5) для каждой формы из списка.",
    "В предложении обязательно используй готовую форму глагола ДОСЛОВНО, как она записана в списке.",
    lines.join("\n"),
    "Для каждого предложения верни: form (id формы из списка), ja (предложение), kana (всё предложение хираганой), ru (перевод на русский).",
    "Ответь СТРОГО одним JSON-объектом без пояснений и markdown, вида:",
    '{"examples":[{"form":"masu","ja":"...","kana":"...","ru":"..."}]}',
  ].join("\n");
  const m = (await aiAsk(prompt)).match(/\{[\s\S]*\}/);
  if (!m) throw new Error("не удалось разобрать ответ");
  let data;
  try { data = JSON.parse(m[0]); } catch (e) { throw new Error("некорректный JSON"); }
  const out = (data.examples || []).filter((ex) =>
    ex && typeof ex.ja === "string" && typeof ex.ru === "string" &&
    v.forms.ja[ex.form] && ex.ja.includes(v.forms.ja[ex.form]));
  if (!out.length) throw new Error("ответ не содержит подходящих примеров");
  out.forEach((ex) => { const f = AI_EXAMPLE_FORMS.find((x) => x.form === ex.form); if (f) ex.tag = f.tag; });
  return out;
}

/* ---------- Блок «Спряжение» в карточке ---------- */
function renderVerbSection(k) {
  const box = document.getElementById("verb-section");
  if (!box) return;
  const v = resolveVerb(k);
  if (!v) { box.hidden = true; box.innerHTML = ""; return; }

  const gt = VERB_GROUP_TEXT[v.group];
  const irregularNote = v.iku
    ? `<p class="verb-tip">Исключение: у 行く て- и た-формы — <span class="jp">行って / 行った</span> (а не 行いて).</p>` : "";
  const ambiguity = !v.builtin && !v.sure && v.group === "ichidan"
    ? `<p class="verb-tip verb-warn">Глаголы на -iru/-eru обычно II группы, но бывают исключения (<span class="jp">帰る, 入る, 走る, 知る, 切る</span>). Если формы выглядят неверно — переключи группу.</p>` : "";
  const toggle = !v.builtin && (v.group === "godan" || v.group === "ichidan") && v.dict.endsWith("る")
    ? `<button type="button" class="verb-toggle" id="verb-group-toggle">Группа определена неверно? Переключить на ${v.group === "godan" ? "II (ichidan)" : "I (godan)"}</button>` : "";

  let html = `<h4 class="ex-title">Спряжение · <span class="jp">${escHtml(v.dict)}</span></h4>
    <div class="verb-badges"><span class="chip-s">${gt.badge}</span>${v.kana && v.kana !== v.dict ? `<span class="chip-s jp">${escHtml(v.kana)}</span>` : ""}</div>
    <p class="verb-tip">${gt.tip}</p>${irregularNote}${ambiguity}`;

  VERB_FORM_INFO.forEach((g) => {
    const rows = g.rows.map((r) => verbRowHtml(r, v)).join("");
    html += g.later
      ? `<details class="vlater"><summary>${g.group}: условие, возможность, «давай»</summary><div class="vgroup">${rows}</div></details>`
      : `<div class="vgroup"><h5>${g.group}</h5>${rows}</div>`;
  });
  html += toggle;

  html += `<h4 class="ex-title">Примеры форм</h4><div id="verb-examples">`;
  if (v.builtin) {
    html += builtinExamplesHtml(v);
  } else {
    const cached = lsRead(VERB_EXAMPLES_KEY, {})[v.dict];
    if (cached && cached.length) html += aiExamplesHtml(v, cached);
    else html += `<div class="verb-ai"><p class="verb-tip">Для добавленных слов примеры можно сгенерировать (нужен интернет).</p>
      <button type="button" class="primary" id="verb-ai-btn">Сгенерировать примеры</button><div class="form-msg" id="verb-ai-msg" role="status"></div></div>`;
  }
  html += `</div>`;

  box.innerHTML = html;
  box.hidden = false;

  const tg = document.getElementById("verb-group-toggle");
  if (tg) tg.addEventListener("click", () => {
    const map = lsRead(VERB_GROUP_KEY, {});
    map[v.dict] = v.group === "godan" ? "ichidan" : "godan";
    lsWrite(VERB_GROUP_KEY, map);
    renderVerbSection(k);
  });
  const ai = document.getElementById("verb-ai-btn");
  if (ai) ai.addEventListener("click", async () => {
    const msg = document.getElementById("verb-ai-msg");
    ai.disabled = true; ai.textContent = "Генерирую…"; msg.textContent = "";
    try {
      const list = await aiVerbExamples(v);
      const cache = lsRead(VERB_EXAMPLES_KEY, {});
      cache[v.dict] = list;
      lsWrite(VERB_EXAMPLES_KEY, cache);
      const holder = document.getElementById("verb-examples");
      if (holder) holder.innerHTML = aiExamplesHtml(v, list);
    } catch (err) {
      ai.disabled = false; ai.textContent = "Сгенерировать примеры";
      msg.textContent = `Не получилось (${err.message}). Таблица форм выше работает без интернета.`;
    }
  });
}
