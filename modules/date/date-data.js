// 日期學習：純函式（年月日 → 日文讀法、星期、年號）與靜態資料。不依賴 DOM，Node 可直接 require。
const DateData = (() => {
  const MIN_YEAR = 1900, MAX_YEAR = 2100;

  // ---- 月 ----
  const MONTHS = [null, ["いちがつ", "ichigatsu"], ["にがつ", "nigatsu"], ["さんがつ", "sangatsu"], ["しがつ", "shigatsu"],
    ["ごがつ", "gogatsu"], ["ろくがつ", "rokugatsu"], ["しちがつ", "shichigatsu"], ["はちがつ", "hachigatsu"],
    ["くがつ", "kugatsu"], ["じゅうがつ", "jūgatsu"], ["じゅういちがつ", "jūichigatsu"], ["じゅうにがつ", "jūnigatsu"]];

  // ---- 日：1～10、14、20、24 為特殊讀法，其餘為「數字＋にち」----
  const SPECIAL_DAYS = { 1: ["ついたち", "tsuitachi"], 2: ["ふつか", "futsuka"], 3: ["みっか", "mikka"], 4: ["よっか", "yokka"],
    5: ["いつか", "itsuka"], 6: ["むいか", "muika"], 7: ["なのか", "nanoka"], 8: ["ようか", "yōka"],
    9: ["ここのか", "kokonoka"], 10: ["とおか", "tōka"], 14: ["じゅうよっか", "jūyokka"], 20: ["はつか", "hatsuka"],
    24: ["にじゅうよっか", "nijūyokka"] };
  const DAY_ONES = [null, ["いち", "ichi"], ["に", "ni"], ["さん", "san"], ["よん", "yon"], ["ご", "go"],
    ["ろく", "roku"], ["しち", "shichi"], ["はち", "hachi"], ["く", "ku"]];
  const DAY_TENS = [null, null, ["にじゅう", "nijū"], ["さんじゅう", "sanjū"]];

  function dayReading(d) {
    if (!Number.isInteger(d) || d < 1 || d > 31) throw new RangeError("day must be 1-31: " + d);
    if (SPECIAL_DAYS[d]) return SPECIAL_DAYS[d];
    const t = Math.floor(d / 10), o = d % 10;
    const tens = t === 1 ? ["じゅう", "jū"] : DAY_TENS[t];
    return o === 0
      ? [tens[0] + "にち", tens[1] + "nichi"] // 30
      : [tens[0] + DAY_ONES[o][0] + "にち", tens[1] + DAY_ONES[o][1] + "nichi"];
  }

  // ---- 年（1000～2999）----
  const THOUSANDS = [null, ["せん", "sen"], ["にせん", "nisen"], ["さんぜん", "sanzen"]];
  const HUNDREDS = [null, ["ひゃく", "hyaku"], ["にひゃく", "nihyaku"], ["さんびゃく", "sanbyaku"], ["よんひゃく", "yonhyaku"],
    ["ごひゃく", "gohyaku"], ["ろっぴゃく", "roppyaku"], ["ななひゃく", "nanahyaku"], ["はっぴゃく", "happyaku"], ["きゅうひゃく", "kyūhyaku"]];
  const TENS = [null, ["じゅう", "jū"], ["にじゅう", "nijū"], ["さんじゅう", "sanjū"], ["よんじゅう", "yonjū"], ["ごじゅう", "gojū"],
    ["ろくじゅう", "rokujū"], ["ななじゅう", "nanajū"], ["はちじゅう", "hachijū"], ["きゅうじゅう", "kyūjū"]];
  // 個位數在「年」之前：4 讀よ、7 讀しち、9 讀く
  const YEAR_ONES = [null, ["いち", "ichi"], ["に", "ni"], ["さん", "san"], ["よ", "yo"], ["ご", "go"],
    ["ろく", "roku"], ["しち", "shichi"], ["はち", "hachi"], ["く", "ku"]];

  // 1～2999 + 「年」→ [平假名, 羅馬拼音]
  function numberYear(n) {
    let k = "", r = "";
    const add = (p) => { if (p) { k += p[0]; r += p[1]; } };
    add(THOUSANDS[Math.floor(n / 1000)]);
    add(HUNDREDS[Math.floor(n / 100) % 10]);
    add(TENS[Math.floor(n / 10) % 10]);
    add(YEAR_ONES[n % 10]);
    return [k + "ねん", r + "nen"];
  }

  // ---- 年號（西元 1912-07-30 起）----
  const ERAS = [
    { ja: "令和", kana: "れいわ", romaji: "reiwa", zh: "令和", start: [2019, 5, 1] },
    { ja: "平成", kana: "へいせい", romaji: "heisei", zh: "平成", start: [1989, 1, 8] },
    { ja: "昭和", kana: "しょうわ", romaji: "shōwa", zh: "昭和", start: [1926, 12, 25] },
    { ja: "大正", kana: "たいしょう", romaji: "taishō", zh: "大正", start: [1912, 7, 30] },
    { ja: "明治", kana: "めいじ", romaji: "meiji", zh: "明治", start: [1868, 1, 25] }, // 1900 年起的範圍內只會用到終點 1912-07-29
  ];
  const cmp = (y, m, d, s) => y - s[0] || m - s[1] || d - s[2];
  function eraOf(y, m, d) {
    const e = ERAS.find((x) => cmp(y, m, d, x.start) >= 0);
    return { era: e, n: y - e.start[0] + 1 };
  }

  const WEEKDAYS = [["日", "にちようび", "nichiyōbi", "日"], ["月", "げつようび", "getsuyōbi", "一"],
    ["火", "かようび", "kayōbi", "二"], ["水", "すいようび", "suiyōbi", "三"], ["木", "もくようび", "mokuyōbi", "四"],
    ["金", "きんようび", "kin'yōbi", "五"], ["土", "どようび", "doyōbi", "六"]];

  const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const weekday = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=日

  const check = (y, m, d) => {
    if (!Number.isInteger(y) || y < MIN_YEAR || y > MAX_YEAR) throw new RangeError("year must be 1900-2100: " + y);
    if (!Number.isInteger(m) || m < 1 || m > 12) throw new RangeError("month must be 1-12: " + m);
    if (!Number.isInteger(d) || d < 1 || d > daysInMonth(y, m)) throw new RangeError("invalid day: " + y + "-" + m + "-" + d);
  };

  // 回傳 { digital, wd, seiyo: {ja,kana,romaji,zh,segs}, wareki: {...} }
  function describe(y, m, d) {
    check(y, m, d);
    const [mk, mr] = MONTHS[m], [dk, dr] = dayReading(d);
    const w = WEEKDAYS[weekday(y, m, d)];
    const build = (yearSeg, zhYear) => {
      const segs = [[yearSeg[0], yearSeg[1]], [`${m}月`, mk], [`${d}日`, dk], [`${w[0]}曜日`, w[1]]];
      return {
        ja: segs.map((s) => s[0]).join(""),
        kana: segs.map((s) => s[1]).join(""),
        romaji: [yearSeg[2], mr, dr, w[2]].join(" "),
        zh: `${zhYear}${m}月${d}日 星期${w[3]}`,
        segs,
      };
    };
    const [yk, yr] = numberYear(y);
    const seiyo = build([`${y}年`, yk, yr], y + "年");

    const { era, n } = eraOf(y, m, d);
    const [ek, er] = n === 1 ? ["がんねん", "gannen"] : numberYear(n);
    const wareki = build(
      [`${era.ja}${n === 1 ? "元" : n}年`, era.kana + ek, `${era.romaji} ${er}`],
      `${era.zh}${n === 1 ? "元" : n}年（${y}年）`,
    );
    return { digital: `${y}/${String(m).padStart(2, "0")}/${String(d).padStart(2, "0")}`, wd: w, seiyo, wareki };
  }

  function randomDate(rng = Math.random) {
    const y = MIN_YEAR + Math.floor(rng() * (MAX_YEAR - MIN_YEAR + 1));
    const m = 1 + Math.floor(rng() * 12);
    return { y, m, d: 1 + Math.floor(rng() * daysInMonth(y, m)) };
  }

  const checkAnswer = (t, y, m, d) => y === t.y && m === t.m && d === t.d;

  // ---- 靜態資料 ----
  const VOCAB = [
    ["一昨日", "おととい", "ototoi", "前天"], ["昨日", "きのう", "kinō", "昨天"], ["今日", "きょう", "kyō", "今天"],
    ["明日", "あした", "ashita", "明天"], ["明後日", "あさって", "asatte", "後天"],
    ["先週", "せんしゅう", "senshū", "上週"], ["今週", "こんしゅう", "konshū", "這週"], ["来週", "らいしゅう", "raishū", "下週"],
    ["先月", "せんげつ", "sengetsu", "上個月"], ["今月", "こんげつ", "kongetsu", "這個月"], ["来月", "らいげつ", "raigetsu", "下個月"],
    ["去年", "きょねん", "kyonen", "去年"], ["今年", "ことし", "kotoshi", "今年"], ["来年", "らいねん", "rainen", "明年"],
    ["誕生日", "たんじょうび", "tanjōbi", "生日"], ["毎日", "まいにち", "mainichi", "每天"],
  ];

  return { MIN_YEAR, MAX_YEAR, dayReading, numberYear, eraOf, daysInMonth, weekday, describe, randomDate, checkAnswer, WEEKDAYS, MONTHS, VOCAB };
})();

if (typeof module !== "undefined") module.exports = DateData;
