/* ===========================================================
   Kanji Mind Map — базовый набор данных (N5, 80 кандзи)
   Структура сохраняет твою mind map: 9 тематических групп
   + группировка по радикалам (с доп. примерами по каждому радикалу).
   =========================================================== */

const CATEGORIES = [
  { id: "object",    name: "Предметы",                              color: "#5f5f5f" },
  { id: "adjective", name: "Прилагательные",                        color: "#4a4ab5" },
  { id: "verb",      name: "Глаголы",                               color: "#a13333" },
  { id: "place",     name: "Места и учреждения",                    color: "#b5541f" },
  { id: "people",    name: "Люди и семья",                          color: "#8a3350" },
  { id: "timenum",   name: "Дни недели, числа, время",              color: "#17886a" },
  { id: "nature",    name: "Природные явления",                     color: "#2f6b2e" },
  { id: "direction", name: "Направления, положение и связки",       color: "#8a5a24" },
  { id: "other",     name: "Другое",                                color: "#6b6b6b" },
];

/* Старые id категорий (из прежних версий сайта и сохранённых слов) -> новые 9 тем.
   Любой неизвестный id (например, созданный автоматически) попадает в «Другое». */
const CATEGORY_ALIAS = {
  number: "timenum", time: "timenum", weekday: "timenum",
  quality: "adjective", color: "adjective",
  food: "object", "body-health": "object", transport: "object", clothing: "object", study: "object",
  emotion: "other", animal: "other", misc: "other", custom: "other",
};
function normCat(id) {
  if (CATEGORIES.some((c) => c.id === id)) return id;
  return CATEGORY_ALIAS[id] || "other";
}

// Каждый кандзи: char, category, radical, strokes, on[], kun[], meaning, examples[{word,reading,meaning}]
const KANJI_DATA = [
  // ---------- Число (13) ----------
  { char:"一", category:"number", radical:"一", strokes:1, on:["イチ","イツ"], kun:["ひと(つ)"], meaning:"один", examples:[
    {word:"一つ", reading:"ひとつ", meaning:"один предмет, штука"},
    {word:"一月", reading:"いちがつ", meaning:"январь"}]},
  { char:"二", category:"number", radical:"二", strokes:2, on:["ニ"], kun:["ふた(つ)"], meaning:"два", examples:[
    {word:"二つ", reading:"ふたつ", meaning:"два предмета"},
    {word:"二月", reading:"にがつ", meaning:"февраль"}]},
  { char:"三", category:"number", radical:"一", strokes:3, on:["サン"], kun:["みっ(つ)"], meaning:"три", examples:[
    {word:"三つ", reading:"みっつ", meaning:"три предмета"},
    {word:"三月", reading:"さんがつ", meaning:"март"}]},
  { char:"四", category:"number", radical:"囗", strokes:5, on:["シ"], kun:["よん","よ(つ)"], meaning:"четыре", examples:[
    {word:"四つ", reading:"よっつ", meaning:"четыре предмета"},
    {word:"四月", reading:"しがつ", meaning:"апрель"}]},
  { char:"五", category:"number", radical:"二", strokes:4, on:["ゴ"], kun:["いつ(つ)"], meaning:"пять", examples:[
    {word:"五つ", reading:"いつつ", meaning:"пять предметов"},
    {word:"五月", reading:"ごがつ", meaning:"май"}]},
  { char:"六", category:"number", radical:"八", strokes:4, on:["ロク"], kun:["むっ(つ)"], meaning:"шесть", examples:[
    {word:"六つ", reading:"むっつ", meaning:"шесть предметов"},
    {word:"六月", reading:"ろくがつ", meaning:"июнь"}]},
  { char:"七", category:"number", radical:"一", strokes:2, on:["シチ"], kun:["なな(つ)"], meaning:"семь", examples:[
    {word:"七つ", reading:"ななつ", meaning:"семь предметов"},
    {word:"七月", reading:"しちがつ", meaning:"июль"}]},
  { char:"八", category:"number", radical:"八", strokes:2, on:["ハチ"], kun:["やっ(つ)"], meaning:"восемь", examples:[
    {word:"八つ", reading:"やっつ", meaning:"восемь предметов"},
    {word:"八月", reading:"はちがつ", meaning:"август"}]},
  { char:"九", category:"number", radical:"乙", strokes:2, on:["キュウ","ク"], kun:["ここの(つ)"], meaning:"девять", examples:[
    {word:"九つ", reading:"ここのつ", meaning:"девять предметов"},
    {word:"九月", reading:"くがつ", meaning:"сентябрь"}]},
  { char:"十", category:"number", radical:"十", strokes:2, on:["ジュウ"], kun:["とお"], meaning:"десять", examples:[
    {word:"十", reading:"とお", meaning:"десять предметов"},
    {word:"十月", reading:"じゅうがつ", meaning:"октябрь"}]},
  { char:"百", category:"number", radical:"白", strokes:6, on:["ヒャク"], kun:[], meaning:"сто", examples:[
    {word:"百円", reading:"ひゃくえん", meaning:"сто иен"},
    {word:"三百", reading:"さんびゃく", meaning:"триста"}]},
  { char:"千", category:"number", radical:"十", strokes:3, on:["セン"], kun:[], meaning:"тысяча", examples:[
    {word:"千円", reading:"せんえん", meaning:"тысяча иен"},
    {word:"三千", reading:"さんぜん", meaning:"три тысячи"}]},
  { char:"万", category:"number", radical:"一", strokes:3, on:["マン","バン"], kun:[], meaning:"десять тысяч", examples:[
    {word:"一万円", reading:"いちまんえん", meaning:"десять тысяч иен"},
    {word:"万年筆", reading:"まんねんひつ", meaning:"перьевая ручка"}]},

  // ---------- Время (11) ----------
  { char:"年", category:"time", radical:"干", strokes:6, on:["ネン"], kun:["とし"], meaning:"год", examples:[
    {word:"今年", reading:"ことし", meaning:"этот год"},
    {word:"来年", reading:"らいねん", meaning:"следующий год"}]},
  { char:"月", category:"time", radical:"月", strokes:4, on:["ゲツ","ガツ"], kun:["つき"], meaning:"месяц, луна", examples:[
    {word:"今月", reading:"こんげつ", meaning:"этот месяц"},
    {word:"月曜日", reading:"げつようび", meaning:"понедельник"}]},
  { char:"日", category:"time", radical:"日", strokes:4, on:["ニチ","ジツ"], kun:["ひ","か"], meaning:"день, солнце", examples:[
    {word:"今日", reading:"きょう", meaning:"сегодня"},
    {word:"誕生日", reading:"たんじょうび", meaning:"день рождения"}]},
  { char:"時", category:"time", radical:"日", strokes:10, on:["ジ"], kun:["とき"], meaning:"час, время", examples:[
    {word:"時間", reading:"じかん", meaning:"время"},
    {word:"何時", reading:"なんじ", meaning:"который час"}]},
  { char:"分", category:"time", radical:"刀", strokes:4, on:["フン","ブン"], kun:["わ(かる)"], meaning:"минута, часть", examples:[
    {word:"五分", reading:"ごふん", meaning:"пять минут"},
    {word:"半分", reading:"はんぶん", meaning:"половина"}]},
  { char:"半", category:"time", radical:"十", strokes:5, on:["ハン"], kun:[], meaning:"половина", examples:[
    {word:"半分", reading:"はんぶん", meaning:"половина"},
    {word:"三時半", reading:"さんじはん", meaning:"половина четвёртого"}]},
  { char:"今", category:"time", radical:"人", strokes:4, on:["コン"], kun:["いま"], meaning:"сейчас", examples:[
    {word:"今", reading:"いま", meaning:"сейчас"},
    {word:"今日", reading:"きょう", meaning:"сегодня"}]},
  { char:"週", category:"time", radical:"辵", strokes:11, on:["シュウ"], kun:[], meaning:"неделя", examples:[
    {word:"今週", reading:"こんしゅう", meaning:"эта неделя"},
    {word:"毎週", reading:"まいしゅう", meaning:"каждую неделю"}]},
  { char:"曜", category:"time", radical:"日", strokes:18, on:["ヨウ"], kun:[], meaning:"день недели", examples:[
    {word:"何曜日", reading:"なんようび", meaning:"какой день недели"},
    {word:"火曜日", reading:"かようび", meaning:"вторник"}]},
  { char:"朝", category:"time", radical:"月", strokes:12, on:["チョウ"], kun:["あさ"], meaning:"утро", examples:[
    {word:"朝ご飯", reading:"あさごはん", meaning:"завтрак"},
    {word:"毎朝", reading:"まいあさ", meaning:"каждое утро"}]},
  { char:"夜", category:"time", radical:"夕", strokes:8, on:["ヤ"], kun:["よる"], meaning:"ночь", examples:[
    {word:"今夜", reading:"こんや", meaning:"сегодня ночью"},
    {word:"夜中", reading:"よなか", meaning:"глубокая ночь"}]},

  // ---------- Природа и стихии (10) ----------
  { char:"火", category:"nature", radical:"火", strokes:4, on:["カ"], kun:["ひ"], meaning:"огонь", examples:[
    {word:"火曜日", reading:"かようび", meaning:"вторник"},
    {word:"花火", reading:"はなび", meaning:"фейерверк"}]},
  { char:"水", category:"nature", radical:"水", strokes:4, on:["スイ"], kun:["みず"], meaning:"вода", examples:[
    {word:"水曜日", reading:"すいようび", meaning:"среда"},
    {word:"お水", reading:"おみず", meaning:"вода (вежл.)"}]},
  { char:"木", category:"nature", radical:"木", strokes:4, on:["モク","ボク"], kun:["き"], meaning:"дерево", examples:[
    {word:"木曜日", reading:"もくようび", meaning:"четверг"},
    {word:"木村さん", reading:"きむらさん", meaning:"господин/госпожа Кимура"}]},
  { char:"金", category:"nature", radical:"金", strokes:8, on:["キン"], kun:["かね"], meaning:"золото, деньги", examples:[
    {word:"金曜日", reading:"きんようび", meaning:"пятница"},
    {word:"お金", reading:"おかね", meaning:"деньги"}]},
  { char:"土", category:"nature", radical:"土", strokes:3, on:["ド","ト"], kun:["つち"], meaning:"земля, почва", examples:[
    {word:"土曜日", reading:"どようび", meaning:"суббота"},
    {word:"土地", reading:"とち", meaning:"земля, участок"}]},
  { char:"山", category:"nature", radical:"山", strokes:3, on:["サン"], kun:["やま"], meaning:"гора", examples:[
    {word:"富士山", reading:"ふじさん", meaning:"гора Фудзи"},
    {word:"山田さん", reading:"やまださん", meaning:"господин/госпожа Ямада"}]},
  { char:"川", category:"nature", radical:"川", strokes:3, on:["セン"], kun:["かわ"], meaning:"река", examples:[
    {word:"川", reading:"かわ", meaning:"река"},
    {word:"川口さん", reading:"かわぐちさん", meaning:"господин/госпожа Кавагути"}]},
  { char:"天", category:"nature", radical:"大", strokes:4, on:["テン"], kun:[], meaning:"небо", examples:[
    {word:"天気", reading:"てんき", meaning:"погода"},
    {word:"天ぷら", reading:"てんぷら", meaning:"темпура"}]},
  { char:"空", category:"nature", radical:"穴", strokes:8, on:["クウ"], kun:["そら","あ(く)"], meaning:"небо, пустой", examples:[
    {word:"空", reading:"そら", meaning:"небо"},
    {word:"空港", reading:"くうこう", meaning:"аэропорт"}]},
  { char:"雨", category:"nature", radical:"雨", strokes:8, on:["ウ"], kun:["あめ"], meaning:"дождь", examples:[
    {word:"雨", reading:"あめ", meaning:"дождь"},
    {word:"大雨", reading:"おおあめ", meaning:"сильный дождь"}]},

  // ---------- Направления и положение (12) ----------
  { char:"上", category:"direction", radical:"一", strokes:3, on:["ジョウ"], kun:["うえ","あ(げる)"], meaning:"верх, наверх", examples:[
    {word:"上手", reading:"じょうず", meaning:"умелый"},
    {word:"机の上", reading:"つくえのうえ", meaning:"на столе"}]},
  { char:"下", category:"direction", radical:"一", strokes:3, on:["カ","ゲ"], kun:["した","さ(げる)"], meaning:"низ, вниз", examples:[
    {word:"下手", reading:"へた", meaning:"неумелый"},
    {word:"机の下", reading:"つくえのした", meaning:"под столом"}]},
  { char:"中", category:"direction", radical:"丨", strokes:4, on:["チュウ"], kun:["なか"], meaning:"середина, внутри", examples:[
    {word:"中国", reading:"ちゅうごく", meaning:"Китай"},
    {word:"一日中", reading:"いちにちじゅう", meaning:"весь день"}]},
  { char:"左", category:"direction", radical:"工", strokes:5, on:["サ"], kun:["ひだり"], meaning:"левый", examples:[
    {word:"左手", reading:"ひだりて", meaning:"левая рука"},
    {word:"左側", reading:"ひだりがわ", meaning:"левая сторона"}]},
  { char:"右", category:"direction", radical:"口", strokes:5, on:["ウ","ユウ"], kun:["みぎ"], meaning:"правый", examples:[
    {word:"右手", reading:"みぎて", meaning:"правая рука"},
    {word:"右側", reading:"みぎがわ", meaning:"правая сторона"}]},
  { char:"前", category:"direction", radical:"刀", strokes:9, on:["ゼン"], kun:["まえ"], meaning:"перед, раньше", examples:[
    {word:"午前", reading:"ごぜん", meaning:"до полудня"},
    {word:"名前", reading:"なまえ", meaning:"имя"}]},
  { char:"後", category:"direction", radical:"彳", strokes:9, on:["ゴ","コウ"], kun:["あと","うし(ろ)"], meaning:"после, сзади", examples:[
    {word:"午後", reading:"ごご", meaning:"после полудня"},
    {word:"後ろ", reading:"うしろ", meaning:"сзади"}]},
  { char:"東", category:"direction", radical:"木", strokes:8, on:["トウ"], kun:["ひがし"], meaning:"восток", examples:[
    {word:"東京", reading:"とうきょう", meaning:"Токио"},
    {word:"東口", reading:"ひがしぐち", meaning:"восточный выход"}]},
  { char:"西", category:"direction", radical:"西", strokes:6, on:["セイ","サイ"], kun:["にし"], meaning:"запад", examples:[
    {word:"西口", reading:"にしぐち", meaning:"западный выход"},
    {word:"関西", reading:"かんさい", meaning:"Кансай (регион)"}]},
  { char:"南", category:"direction", radical:"十", strokes:9, on:["ナン"], kun:["みなみ"], meaning:"юг", examples:[
    {word:"南口", reading:"みなみぐち", meaning:"южный выход"},
    {word:"南極", reading:"なんきょく", meaning:"Южный полюс"}]},
  { char:"北", category:"direction", radical:"匕", strokes:5, on:["ホク"], kun:["きた"], meaning:"север", examples:[
    {word:"北口", reading:"きたぐち", meaning:"северный выход"},
    {word:"東北", reading:"とうほく", meaning:"Тохоку (регион)"}]},
  { char:"外", category:"direction", radical:"夕", strokes:5, on:["ガイ","ゲ"], kun:["そと"], meaning:"снаружи, вне", examples:[
    {word:"外国", reading:"がいこく", meaning:"иностранное государство"},
    {word:"外", reading:"そと", meaning:"снаружи"}]},

  // ---------- Люди и семья (8) ----------
  { char:"人", category:"people", radical:"人", strokes:2, on:["ジン","ニン"], kun:["ひと"], meaning:"человек", examples:[
    {word:"日本人", reading:"にほんじん", meaning:"японец"},
    {word:"三人", reading:"さんにん", meaning:"три человека"}]},
  { char:"男", category:"people", radical:"田", strokes:7, on:["ダン"], kun:["おとこ"], meaning:"мужчина", examples:[
    {word:"男の人", reading:"おとこのひと", meaning:"мужчина"},
    {word:"男性", reading:"だんせい", meaning:"мужчина (офиц.)"}]},
  { char:"女", category:"people", radical:"女", strokes:3, on:["ジョ"], kun:["おんな"], meaning:"женщина", examples:[
    {word:"女の人", reading:"おんなのひと", meaning:"женщина"},
    {word:"女性", reading:"じょせい", meaning:"женщина (офиц.)"}]},
  { char:"子", category:"people", radical:"子", strokes:3, on:["シ"], kun:["こ"], meaning:"ребёнок", examples:[
    {word:"子供", reading:"こども", meaning:"ребёнок"},
    {word:"男の子", reading:"おとこのこ", meaning:"мальчик"}]},
  { char:"父", category:"people", radical:"父", strokes:4, on:["フ"], kun:["ちち"], meaning:"отец", examples:[
    {word:"お父さん", reading:"おとうさん", meaning:"отец (вежл.)"},
    {word:"父親", reading:"ちちおや", meaning:"отец"}]},
  { char:"母", category:"people", radical:"毋", strokes:5, on:["ボ"], kun:["はは"], meaning:"мать", examples:[
    {word:"お母さん", reading:"おかあさん", meaning:"мать (вежл.)"},
    {word:"母親", reading:"ははおや", meaning:"мать"}]},
  { char:"友", category:"people", radical:"又", strokes:4, on:["ユウ"], kun:["とも"], meaning:"друг", examples:[
    {word:"友達", reading:"ともだち", meaning:"друг"},
    {word:"親友", reading:"しんゆう", meaning:"близкий друг"}]},
  { char:"名", category:"people", radical:"口", strokes:6, on:["メイ","ミョウ"], kun:["な"], meaning:"имя", examples:[
    {word:"名前", reading:"なまえ", meaning:"имя"},
    {word:"有名", reading:"ゆうめい", meaning:"известный"}]},

  // ---------- Размер и качество (6) ----------
  { char:"大", category:"quality", radical:"大", strokes:3, on:["ダイ","タイ"], kun:["おお(きい)"], meaning:"большой", examples:[
    {word:"大学", reading:"だいがく", meaning:"университет"},
    {word:"大きい", reading:"おおきい", meaning:"большой"}]},
  { char:"小", category:"quality", radical:"小", strokes:3, on:["ショウ"], kun:["ちい(さい)"], meaning:"маленький", examples:[
    {word:"小学校", reading:"しょうがっこう", meaning:"начальная школа"},
    {word:"小さい", reading:"ちいさい", meaning:"маленький"}]},
  { char:"高", category:"quality", radical:"高", strokes:10, on:["コウ"], kun:["たか(い)"], meaning:"высокий, дорогой", examples:[
    {word:"高校", reading:"こうこう", meaning:"старшая школа"},
    {word:"高い", reading:"たかい", meaning:"высокий / дорогой"}]},
  { char:"安", category:"quality", radical:"宀", strokes:6, on:["アン"], kun:["やす(い)"], meaning:"дешёвый, спокойный", examples:[
    {word:"安い", reading:"やすい", meaning:"дешёвый"},
    {word:"安心", reading:"あんしん", meaning:"спокойствие"}]},
  { char:"新", category:"quality", radical:"斤", strokes:13, on:["シン"], kun:["あたら(しい)"], meaning:"новый", examples:[
    {word:"新しい", reading:"あたらしい", meaning:"новый"},
    {word:"新聞", reading:"しんぶん", meaning:"газета"}]},
  { char:"古", category:"quality", radical:"口", strokes:5, on:["コ"], kun:["ふる(い)"], meaning:"старый (о вещах)", examples:[
    {word:"古い", reading:"ふるい", meaning:"старый"},
    {word:"中古", reading:"ちゅうこ", meaning:"подержанный"}]},

  // ---------- Места и учреждения (3) ----------
  { char:"校", category:"place", radical:"木", strokes:10, on:["コウ"], kun:[], meaning:"школа (в составе слов)", examples:[
    {word:"学校", reading:"がっこう", meaning:"школа"},
    {word:"高校", reading:"こうこう", meaning:"старшая школа"}]},
  { char:"店", category:"place", radical:"广", strokes:8, on:["テン"], kun:["みせ"], meaning:"магазин", examples:[
    {word:"店", reading:"みせ", meaning:"магазин"},
    {word:"喫茶店", reading:"きっさてん", meaning:"кафе"}]},
  { char:"社", category:"place", radical:"示", strokes:7, on:["シャ"], kun:[], meaning:"компания, храм (синто)", examples:[
    {word:"会社", reading:"かいしゃ", meaning:"компания"},
    {word:"神社", reading:"じんじゃ", meaning:"синтоистское святилище"}]},

  // ---------- Действия (глаголы) (12) ----------
  { char:"行", category:"verb", radical:"行", strokes:6, on:["コウ","ギョウ"], kun:["い(く)","おこな(う)"], meaning:"идти, проводить", examples:[
    {word:"行く", reading:"いく", meaning:"идти"},
    {word:"旅行", reading:"りょこう", meaning:"путешествие"}]},
  { char:"来", category:"verb", radical:"木", strokes:7, on:["ライ"], kun:["く(る)"], meaning:"приходить", examples:[
    {word:"来る", reading:"くる", meaning:"приходить"},
    {word:"来年", reading:"らいねん", meaning:"следующий год"}]},
  { char:"食", category:"verb", radical:"食", strokes:9, on:["ショク"], kun:["た(べる)"], meaning:"есть, еда", examples:[
    {word:"食べる", reading:"たべる", meaning:"есть"},
    {word:"食事", reading:"しょくじ", meaning:"приём пищи"}]},
  { char:"飲", category:"verb", radical:"食", strokes:12, on:["イン"], kun:["の(む)"], meaning:"пить", examples:[
    {word:"飲む", reading:"のむ", meaning:"пить"},
    {word:"飲み物", reading:"のみもの", meaning:"напиток"}]},
  { char:"見", category:"verb", radical:"見", strokes:7, on:["ケン"], kun:["み(る)"], meaning:"смотреть", examples:[
    {word:"見る", reading:"みる", meaning:"смотреть"},
    {word:"見物", reading:"けんぶつ", meaning:"осмотр достопримечательностей"}]},
  { char:"聞", category:"verb", radical:"耳", strokes:14, on:["ブン"], kun:["き(く)"], meaning:"слушать, спрашивать", examples:[
    {word:"聞く", reading:"きく", meaning:"слушать / спрашивать"},
    {word:"新聞", reading:"しんぶん", meaning:"газета"}]},
  { char:"読", category:"verb", radical:"言", strokes:14, on:["ドク"], kun:["よ(む)"], meaning:"читать", examples:[
    {word:"読む", reading:"よむ", meaning:"читать"},
    {word:"読書", reading:"どくしょ", meaning:"чтение"}]},
  { char:"書", category:"verb", radical:"曰", strokes:10, on:["ショ"], kun:["か(く)"], meaning:"писать", examples:[
    {word:"書く", reading:"かく", meaning:"писать"},
    {word:"辞書", reading:"じしょ", meaning:"словарь"}]},
  { char:"話", category:"verb", radical:"言", strokes:13, on:["ワ"], kun:["はな(す)"], meaning:"говорить, разговор", examples:[
    {word:"話す", reading:"はなす", meaning:"говорить"},
    {word:"電話", reading:"でんわ", meaning:"телефон"}]},
  { char:"買", category:"verb", radical:"貝", strokes:12, on:["バイ"], kun:["か(う)"], meaning:"покупать", examples:[
    {word:"買う", reading:"かう", meaning:"покупать"},
    {word:"買い物", reading:"かいもの", meaning:"покупки"}]},
  { char:"立", category:"verb", radical:"立", strokes:5, on:["リツ"], kun:["た(つ)"], meaning:"стоять", examples:[
    {word:"立つ", reading:"たつ", meaning:"стоять"},
    {word:"立派", reading:"りっぱ", meaning:"великолепный"}]},
  { char:"休", category:"verb", radical:"人", strokes:6, on:["キュウ"], kun:["やす(む)"], meaning:"отдыхать", examples:[
    {word:"休む", reading:"やすむ", meaning:"отдыхать"},
    {word:"休み", reading:"やすみ", meaning:"выходной, отдых"}]},

  // ---------- Предметы и слова (5) ----------
  { char:"本", category:"object", radical:"木", strokes:5, on:["ホン"], kun:["もと"], meaning:"книга, основа, счётчик", examples:[
    {word:"本", reading:"ほん", meaning:"книга"},
    {word:"日本", reading:"にほん", meaning:"Япония"}]},
  { char:"車", category:"object", radical:"車", strokes:7, on:["シャ"], kun:["くるま"], meaning:"машина, повозка", examples:[
    {word:"車", reading:"くるま", meaning:"машина"},
    {word:"電車", reading:"でんしゃ", meaning:"поезд"}]},
  { char:"電", category:"object", radical:"雨", strokes:13, on:["デン"], kun:[], meaning:"электричество", examples:[
    {word:"電気", reading:"でんき", meaning:"электричество"},
    {word:"電話", reading:"でんわ", meaning:"телефон"}]},
  { char:"語", category:"object", radical:"言", strokes:14, on:["ゴ"], kun:["かた(る)"], meaning:"язык, слово", examples:[
    {word:"日本語", reading:"にほんご", meaning:"японский язык"},
    {word:"英語", reading:"えいご", meaning:"английский язык"}]},
  { char:"字", category:"object", radical:"子", strokes:6, on:["ジ"], kun:[], meaning:"иероглиф, буква", examples:[
    {word:"漢字", reading:"かんじ", meaning:"иероглиф"},
    {word:"字", reading:"じ", meaning:"буква, знак"}]},

  // ---------- Дни недели (7) ----------
  // Составные слова из уже знакомых кандзи (曜 = "день недели", уже есть в категории «Время»).
  // Это отдельные слова, а не одиночные кандзи, поэтому анимация написания для них не показывается —
  // зато в примерах разобрано, из каких кандзи каждое слово состоит.
  { char:"月曜日", category:"weekday", radical:null, strokes:null, on:[], kun:["げつようび"], meaning:"понедельник", examples:[
    {word:"月", reading:"つき", meaning:"луна, месяц"},
    {word:"曜", reading:"よう", meaning:"день недели (только в словах)"},
    {word:"日", reading:"ひ", meaning:"день, солнце"}]},
  { char:"火曜日", category:"weekday", radical:null, strokes:null, on:[], kun:["かようび"], meaning:"вторник", examples:[
    {word:"火", reading:"ひ", meaning:"огонь"},
    {word:"曜", reading:"よう", meaning:"день недели (только в словах)"},
    {word:"日", reading:"ひ", meaning:"день, солнце"}]},
  { char:"水曜日", category:"weekday", radical:null, strokes:null, on:[], kun:["すいようび"], meaning:"среда", examples:[
    {word:"水", reading:"みず", meaning:"вода"},
    {word:"曜", reading:"よう", meaning:"день недели (только в словах)"},
    {word:"日", reading:"ひ", meaning:"день, солнце"}]},
  { char:"木曜日", category:"weekday", radical:null, strokes:null, on:[], kun:["もくようび"], meaning:"четверг", examples:[
    {word:"木", reading:"き", meaning:"дерево"},
    {word:"曜", reading:"よう", meaning:"день недели (только в словах)"},
    {word:"日", reading:"ひ", meaning:"день, солнце"}]},
  { char:"金曜日", category:"weekday", radical:null, strokes:null, on:[], kun:["きんようび"], meaning:"пятница", examples:[
    {word:"金", reading:"かね", meaning:"золото, деньги"},
    {word:"曜", reading:"よう", meaning:"день недели (только в словах)"},
    {word:"日", reading:"ひ", meaning:"день, солнце"}]},
  { char:"土曜日", category:"weekday", radical:null, strokes:null, on:[], kun:["どようび"], meaning:"суббота", examples:[
    {word:"土", reading:"つち", meaning:"земля"},
    {word:"曜", reading:"よう", meaning:"день недели (только в словах)"},
    {word:"日", reading:"ひ", meaning:"день, солнце"}]},
  { char:"日曜日", category:"weekday", radical:null, strokes:null, on:[], kun:["にちようび"], meaning:"воскресенье", examples:[
    {word:"日", reading:"にち", meaning:"день (здесь читается иначе, чем обычно)"},
    {word:"曜", reading:"よう", meaning:"день недели (только в словах)"},
    {word:"日", reading:"ひ", meaning:"день, солнце"}]},
];

/* ===========================================================
   Радикалы: значение + доп. примеры кандзи вне основной колоды —
   реализует "добавь больше примеров для каждого из радикалов".
   extra — кандзи ЗА пределами базового набора (для расширения кругозора,
   не входят в счётчики категорий и по умолчанию не участвуют в повторении).
   =========================================================== */
const RADICALS = [
  { char:"囗", meaning:"ограда, замкнутый контур", extra:[
    {char:"国", meaning:"страна"}, {char:"回", meaning:"раз, вращаться"}]},
  { char:"乙", meaning:"второй по порядку знак / изгиб", extra:[]},
  { char:"一", meaning:"один / горизонтальная черта", extra:[
    {char:"世", meaning:"мир, поколение"}, {char:"丁", meaning:"квартал; чётный"}]},
  { char:"二", meaning:"два", extra:[
    {char:"井", meaning:"колодец"}]},
  { char:"八", meaning:"восемь / расходящиеся черты", extra:[
    {char:"公", meaning:"общественный"}, {char:"共", meaning:"совместно"}]},
  { char:"十", meaning:"десять / перекрестие", extra:[
    {char:"協", meaning:"сотрудничество"}, {char:"卒", meaning:"выпускник"}]},
  { char:"白", meaning:"белый", extra:[
    {char:"的", meaning:"цель, -ический"}, {char:"皆", meaning:"все"}]},
  { char:"干", meaning:"сухой / щит", extra:[
    {char:"平", meaning:"ровный, мир"}]},
  { char:"月", meaning:"луна / мясо (在месяц)", extra:[
    {char:"有", meaning:"иметь"}, {char:"服", meaning:"одежда"}]},
  { char:"日", meaning:"солнце, день", extra:[
    {char:"明", meaning:"светлый, ясный"}, {char:"昼", meaning:"день (полдень)"}, {char:"晴", meaning:"ясная погода"}]},
  { char:"刀", meaning:"меч, нож", extra:[
    {char:"切", meaning:"резать"}, {char:"初", meaning:"первый, начальный"}]},
  { char:"人", meaning:"человек", extra:[
    {char:"仕", meaning:"служить"}, {char:"住", meaning:"жить, проживать"}, {char:"体", meaning:"тело"}]},
  { char:"辵", meaning:"идти, движение (⻌)", extra:[
    {char:"道", meaning:"дорога, путь"}, {char:"近", meaning:"близкий"}]},
  { char:"夕", meaning:"вечер", extra:[
    {char:"多", meaning:"много"}]},
  { char:"火", meaning:"огонь", extra:[
    {char:"灯", meaning:"лампа, огонь"}, {char:"炎", meaning:"пламя"}]},
  { char:"水", meaning:"вода", extra:[
    {char:"泳", meaning:"плавать"}, {char:"海", meaning:"море"}, {char:"活", meaning:"жизнь, деятельность"}]},
  { char:"木", meaning:"дерево", extra:[
    {char:"林", meaning:"роща"}, {char:"森", meaning:"лес"}, {char:"村", meaning:"деревня"}]},
  { char:"金", meaning:"металл, золото", extra:[
    {char:"銀", meaning:"серебро"}, {char:"鉄", meaning:"железо"}]},
  { char:"土", meaning:"земля", extra:[
    {char:"地", meaning:"земля, местность"}, {char:"場", meaning:"место, площадка"}]},
  { char:"山", meaning:"гора", extra:[
    {char:"岩", meaning:"скала"}, {char:"島", meaning:"остров"}]},
  { char:"川", meaning:"река", extra:[
    {char:"州", meaning:"штат, область"}]},
  { char:"大", meaning:"большой", extra:[
    {char:"太", meaning:"толстый, жирный"}, {char:"央", meaning:"центр"}]},
  { char:"穴", meaning:"дыра, пещера", extra:[
    {char:"究", meaning:"исследовать"}, {char:"窓", meaning:"окно"}]},
  { char:"雨", meaning:"дождь", extra:[
    {char:"雪", meaning:"снег"}, {char:"雲", meaning:"облако"}]},
  { char:"丨", meaning:"вертикальная черта", extra:[]},
  { char:"工", meaning:"работа, инструмент", extra:[
    {char:"差", meaning:"разница"}, {char:"巨", meaning:"огромный"}]},
  { char:"口", meaning:"рот", extra:[
    {char:"味", meaning:"вкус"}, {char:"唱", meaning:"петь, декламировать"}]},
  { char:"彳", meaning:"шаг, идти", extra:[
    {char:"待", meaning:"ждать"}, {char:"徒", meaning:"пешком; ученик"}]},
  { char:"西", meaning:"запад", extra:[
    {char:"要", meaning:"необходимость, суть"}]},
  { char:"匕", meaning:"ложка / изменение", extra:[
    {char:"化", meaning:"превращаться"}]},
  { char:"田", meaning:"рисовое поле", extra:[
    {char:"町", meaning:"квартал, городок"}, {char:"界", meaning:"мир, граница"}]},
  { char:"女", meaning:"женщина", extra:[
    {char:"好", meaning:"нравиться, любить"}, {char:"姉", meaning:"старшая сестра"}, {char:"妹", meaning:"младшая сестра"}]},
  { char:"子", meaning:"ребёнок", extra:[
    {char:"学", meaning:"учиться, наука"}, {char:"孫", meaning:"внук"}]},
  { char:"父", meaning:"отец", extra:[]},
  { char:"毋", meaning:"мать / запрет", extra:[
    {char:"毎", meaning:"каждый"}]},
  { char:"又", meaning:"снова, рука", extra:[
    {char:"反", meaning:"противоположный"}, {char:"取", meaning:"брать"}]},
  { char:"小", meaning:"маленький", extra:[
    {char:"少", meaning:"мало"}, {char:"尚", meaning:"почитать, ещё"}]},
  { char:"高", meaning:"высокий", extra:[]},
  { char:"宀", meaning:"крыша, дом", extra:[
    {char:"家", meaning:"дом, семья"}, {char:"室", meaning:"комната"}]},
  { char:"斤", meaning:"топор", extra:[
    {char:"断", meaning:"отказывать, решать"}]},
  { char:"广", meaning:"навес, строение", extra:[
    {char:"度", meaning:"градус, раз"}, {char:"座", meaning:"сиденье, место"}]},
  { char:"示", meaning:"алтарь, указывать", extra:[
    {char:"礼", meaning:"вежливость, поклон"}, {char:"祝", meaning:"поздравлять"}]},
  { char:"行", meaning:"идти, дорога", extra:[
    {char:"街", meaning:"улица, квартал"}]},
  { char:"食", meaning:"еда", extra:[
    {char:"飯", meaning:"варёный рис, еда"}, {char:"館", meaning:"здание, зал"}]},
  { char:"見", meaning:"видеть", extra:[]},
  { char:"耳", meaning:"ухо", extra:[
    {char:"声", meaning:"голос"}]},
  { char:"言", meaning:"слово, говорить", extra:[
    {char:"記", meaning:"записывать"}, {char:"計", meaning:"считать, план"}]},
  { char:"曰", meaning:"говорить (сказал)", extra:[
    {char:"曲", meaning:"мелодия; кривой"}]},
  { char:"貝", meaning:"раковина, деньги", extra:[
    {char:"貯", meaning:"копить"}, {char:"財", meaning:"имущество, богатство"}]},
  { char:"立", meaning:"стоять", extra:[
    {char:"章", meaning:"глава (книги)"}, {char:"競", meaning:"состязаться"}]},
  { char:"車", meaning:"повозка, машина", extra:[
    {char:"軍", meaning:"войско, армия"}, {char:"転", meaning:"вращаться, переезжать"}]},
];

/* ===========================================================
   Разбор составных слов по кандзи: "учить + человек = студент".
   Даётся только там, где разбор реально помогает понять смысл —
   для устойчивых выражений и имён собственных (напр. 富士山, 立派)
   разбора нет, чтобы не вводить в заблуждение "народной этимологией".
   Ключ — само слово, значение — массив [кандзи, краткий смысл].
   =========================================================== */
const WORD_BREAKDOWN = {
  "一万円": [["一","один"],["万","десять тысяч"],["円","иена"]],
  "一日中": [["一","один"],["日","день"],["中","в течение"]],
  "一月": [["一","один"],["月","месяц"]],
  "七月": [["七","семь"],["月","месяц"]],
  "万年筆": [["万","десять тысяч"],["年","год"],["筆","кисть"]],
  "三人": [["三","три"],["人","человек"]],
  "三千": [["三","три"],["千","тысяча"]],
  "三時半": [["三","три"],["時","час"],["半","половина"]],
  "三月": [["三","три"],["月","месяц"]],
  "三百": [["三","три"],["百","сто"]],
  "上手": [["上","верх"],["手","рука"]],
  "下手": [["下","низ"],["手","рука"]],
  "中古": [["中","средний"],["古","старый"]],
  "中国": [["中","середина"],["国","страна"]],
  "九月": [["九","девять"],["月","месяц"]],
  "二月": [["二","два"],["月","месяц"]],
  "五分": [["五","пять"],["分","минута"]],
  "五月": [["五","пять"],["月","месяц"]],
  "今夜": [["今","сейчас"],["夜","ночь"]],
  "今年": [["今","сейчас"],["年","год"]],
  "今日": [["今","сейчас"],["日","день"]],
  "今月": [["今","сейчас"],["月","месяц"]],
  "今週": [["今","сейчас"],["週","неделя"]],
  "会社": [["会","собрание"],["社","компания"]],
  "何時": [["何","что"],["時","час"]],
  "何曜日": [["何","что"],["曜","день недели"],["日","день"]],
  "八月": [["八","восемь"],["月","месяц"]],
  "六月": [["六","шесть"],["月","месяц"]],
  "北口": [["北","север"],["口","выход"]],
  "十月": [["十","десять"],["月","месяц"]],
  "千円": [["千","тысяча"],["円","иена"]],
  "午前": [["午","полдень"],["前","перед"]],
  "午後": [["午","полдень"],["後","после"]],
  "半分": [["半","половина"],["分","часть"]],
  "南口": [["南","юг"],["口","выход"]],
  "南極": [["南","юг"],["極","полюс"]],
  "友達": [["友","друг"],["達","суффикс мн. числа"]],
  "右側": [["右","право"],["側","сторона"]],
  "右手": [["右","право"],["手","рука"]],
  "名前": [["名","имя"],["前","перед"]],
  "喫茶店": [["喫","пить/курить"],["茶","чай"],["店","магазин"]],
  "四月": [["四","четыре"],["月","месяц"]],
  "土地": [["土","земля"],["地","местность"]],
  "土曜日": [["土","земля"],["曜","день недели"],["日","день"]],
  "外国": [["外","снаружи"],["国","страна"]],
  "夜中": [["夜","ночь"],["中","середина"]],
  "大学": [["大","большой"],["学","учёба"]],
  "大雨": [["大","большой"],["雨","дождь"]],
  "天気": [["天","небо"],["気","дух"]],
  "女性": [["女","женщина"],["性","пол, природа"]],
  "子供": [["子","ребёнок"],["供","спутник"]],
  "学校": [["学","учёба"],["校","школа"]],
  "安心": [["安","спокойный"],["心","сердце"]],
  "小学校": [["小","маленький"],["学","учёба"],["校","школа"]],
  "左側": [["左","лево"],["側","сторона"]],
  "左手": [["左","лево"],["手","рука"]],
  "新聞": [["新","новый"],["聞","слушать"]],
  "旅行": [["旅","путешествие"],["行","идти"]],
  "日本": [["日","солнце"],["本","основа"]],
  "日本人": [["日","солнце"],["本","основа"],["人","человек"]],
  "日本語": [["日","солнце"],["本","основа"],["語","язык"]],
  "時間": [["時","час"],["間","промежуток"]],
  "月曜日": [["月","месяц, луна"],["曜","день недели"],["日","день"]],
  "有名": [["有","иметь"],["名","имя"]],
  "木曜日": [["木","дерево"],["曜","день недели"],["日","день"]],
  "来年": [["来","приходить"],["年","год"]],
  "東京": [["東","восток"],["京","столица"]],
  "東北": [["東","восток"],["北","север"]],
  "東口": [["東","восток"],["口","выход"]],
  "母親": [["母","мать"],["親","родитель"]],
  "毎朝": [["毎","каждый"],["朝","утро"]],
  "毎週": [["毎","каждый"],["週","неделя"]],
  "水曜日": [["水","вода"],["曜","день недели"],["日","день"]],
  "漢字": [["漢","Китай (Хань)"],["字","иероглиф"]],
  "火曜日": [["火","огонь"],["曜","день недели"],["日","день"]],
  "父親": [["父","отец"],["親","родитель"]],
  "男性": [["男","мужчина"],["性","пол, природа"]],
  "百円": [["百","сто"],["円","иена"]],
  "神社": [["神","бог"],["社","храм"]],
  "空港": [["空","небо"],["港","порт"]],
  "花火": [["花","цветок"],["火","огонь"]],
  "英語": [["英","Англия"],["語","язык"]],
  "西口": [["西","запад"],["口","выход"]],
  "見物": [["見","смотреть"],["物","вещь"]],
  "親友": [["親","близкий"],["友","друг"]],
  "誕生日": [["誕","рождение"],["生","жизнь"],["日","день"]],
  "読書": [["読","читать"],["書","писать, книга"]],
  "辞書": [["辞","слово"],["書","писать, книга"]],
  "金曜日": [["金","золото, деньги"],["曜","день недели"],["日","день"]],
  "関西": [["関","застава"],["西","запад"]],
  "電気": [["電","электричество"],["気","дух"]],
  "電話": [["電","электричество"],["話","говорить"]],
  "電車": [["電","электричество"],["車","машина"]],
  "食事": [["食","есть"],["事","дело"]],
  "高校": [["高","высокий"],["校","школа"]],
  // пример из твоего запроса — учить + человек = студент
  "学生": [["学","учить(ся)"],["生","человек"]],
};

/* ===========================================================
   Автоклассификация добавляемых слов: каждое слово попадает ровно в одну
   из 9 тем (CATEGORIES). Работает офлайн, по значению слова (русскому или
   английскому), чтению и грамматическим признакам. Ничего не подошло —
   «Предметы» (обычное существительное) или «Другое» (фразы, приветствия и т. п.).
   =========================================================== */
/* ex — точные слова, st — начала слов (от 4 букв, чтобы не цеплять лишнее) */
const CATEGORY_KEYWORDS = {
  people: {
    ex: ["друг","друзья","дети","люди","муж","жена","сын","дочь","мама","папа","мать","отец","брат","сестра","дядя","тётя","тетя","врач","повар","он","она"],
    st: ["человек","мужчин","женщин","ребен","ребён","семь","родител","бабушк","дедушк","племянни","супруг","учител","преподавател","студент","ученик","школьни","доктор","медсестр","полицейск","продав","работник","сотрудник","директор","начальник","певец","певиц","художник","писател","водител","клиент","гость","гости","сосед","парень","девушк","мальчик","девочк","взросл","стари","президент","актёр","актер","профессия","имя","хозяин","хозяйк","член ","персон","инженер","программист","переводчи","официант","бизнесмен","фермер","рабоч","коллег","родственни","знаком","младш","старш"],
    en: ["person","people","man","woman","child","children","boy","girl","mother","father","brother","sister","family","friend","teacher","student","doctor","nurse","husband","wife","son","daughter","parent","parents","grandmother","grandfather","uncle","aunt","worker","employee","boss","president","king","queen","citizen","baby","guest","customer","driver","officer","police","policeman","singer","artist","writer","author","player","pupil","adult","neighbor","neighbour","cook","chef","engineer","lawyer","manager","clerk","salesman","waiter","scientist","someone","nobody","everybody","gentleman","lady","oneself"],
  },
  place: {
    ex: ["дом","кафе","банк","парк","порт","сад","двор","улица","мост","город","страна","страны","район","остров","рынок","завод","место","адрес","вход","выход","этаж","лифт","комната","кухня","туалет","ванная","квартира"],
    st: ["школ","магазин","больниц","вокзал","станци","ресторан","офис","университет","институт","храм","святилищ","учреждени","библиотек","почта","почту","аптек","гостиниц","отель","аэропорт","музей","кинотеатр","театр","поликлиник","отделени","прачечн","парикмахерск","бассейн","стадион","площадь","перекр","здани","компани","фирм","церк","общежит","деревн","префектур","центр","универмаг","супермаркет","киоск","вокзал","платформ","остановк","этаж","клиник","детский сад","детсад","спортзал","пляж","бар "],
    en: ["station","school","shop","store","hospital","hotel","bank","restaurant","cafe","library","museum","park","airport","city","town","village","country","building","room","house","home","kitchen","bathroom","toilet","street","road","bridge","office","company","theater","theatre","cinema","temple","shrine","church","university","college","stadium","pool","market","factory","island","prefecture","ward","area","place","entrance","exit","floor","apartment","supermarket","pharmacy","clinic","platform","garden","gate","port","harbor","harbour","countryside","capital"],
  },
  timenum: {
    ex: ["час","часы","минута","секунда","день","дни","неделя","месяц","год","раз","сто","тысяча","ноль","нуль","один","одна","два","две","три","четыре","пять","шесть","семь","восемь","девять","десять","двадцать","тридцать","утро","вечер","ночь","полдень","весна","лето","осень","зима","завтра","вчера","сегодня","сейчас","всегда","иногда","часто","давно","скоро","время","дата","пара","половина","первый","второй","третий"],
    st: ["понедельник","вторник","сред","четверг","пятниц","суббот","воскресень","позавчера","послезавтра","календар","число","числ","количеств","сколько","миллион","тысяч","сотня","секунд","минут","полчаса","период","сезон","ежедневн","каждый день","в прошлом","в следующ","на прошлой","на следующ","выходн","праздник","день рождения","месяц","недел","квартал","пол-"],
    en: ["hour","minute","day","days","week","month","year","morning","afternoon","evening","night","today","tomorrow","yesterday","now","time","date","number","counter","hundred","thousand","million","zero","two","three","four","five","six","seven","eight","nine","ten","monday","tuesday","wednesday","thursday","friday","saturday","sunday","weekday","calendar","season","summer","autumn","winter","always","sometimes","often","soon","o'clock","half","annual","daily","weekly","monthly","period","midnight","noon","dawn"],
  },
  nature: {
    ex: ["вода","воды","огонь","гора","горы","река","море","озеро","небо","дождь","снег","ветер","солнце","луна","звезда","облако","гром","молния","туман","буря","лес","трава","камень","песок","волна","погода","жара","радуга","тайфун","лёд","лед","пожар","земля","свет","тень","цветок","цветы","дерево","деревья","мороз","роса","ураган","шторм","гроза"],
    st: ["природ","землетряс","извержен","наводнен","засух","цунами","метель","вулкан","водопад","пустын","пляж","побережь","течени","приливо","отлив","климат","температур","атмосфер","осадки","ливень","мороз"],
    en: ["water","fire","tree","trees","mountain","mountains","river","sea","ocean","lake","sky","rain","snow","wind","sun","moon","star","stars","cloud","clouds","thunder","lightning","fog","mist","storm","typhoon","earthquake","flower","flowers","forest","woods","grass","stone","rock","sand","wave","waves","weather","heat","ice","nature","earth","soil","shadow","hurricane","flood","volcano","waterfall","desert","beach","coast","shore","valley","hill","pond","stream","bamboo","plant","plants","leaf","leaves","rainbow","dew","frost","tide","climate","temperature"],
  },
  direction: {
    ex: ["право","лево","справа","слева","перед","зад","сзади","впереди","позади","верх","низ","сверху","снизу","внутри","снаружи","наружи","восток","запад","север","юг","сторона","рядом","около","возле","между","середина","напротив","вдоль","прямо","над","под","там","здесь","тут","туда","сюда","где","куда","откуда"],
    st: ["направлен","частиц","связк","послелог","союз","суффикс","предлог","вопросительн","указательн","местоимен","впереди","позади","поблизости","окрестн","соседн","боковая","боковой","стороне","стороны","пространств","положени","напротив","рядом","внутр"],
    en: ["right","left","front","behind","above","below","inside","outside","beside","between","near","nearby","east","west","south","north","direction","side","middle","center","centre","opposite","across","along","particle","conjunction","auxiliary","copula","suffix","prefix","pronoun","here","there","where","because","toward","towards","beyond","interior","exterior"],
  },
};
const PARTICLES_KANA = new Set(["は","が","を","に","で","へ","と","の","も","から","まで","より","や","か","ね","よ","けど","ので","のに","だけ","しか","ほど","ずつ","です","だ","でした","ます","ない","たい","ながら","て","で","し","そして","しかし","だから","それから","でも"]);


if (typeof module !== "undefined") {
  module.exports = { CATEGORIES, KANJI_DATA, RADICALS, WORD_BREAKDOWN, CATEGORY_KEYWORDS, CATEGORY_ALIAS, normCat };
}

/* приводим категории встроенных кандзи к новым 9 темам */
KANJI_DATA.forEach((k) => { k.category = normCat(k.category); });
