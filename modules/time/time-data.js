// 時間學習：純函式（時間 → 日文讀法、指針角度、答案判定、成績統計）與靜態資料。
// 不依賴 DOM，Node 可直接 require 進行測試。
const TimeData = (() => {
  const HOUR_ONES = [["れい", "rei"], ["いち", "ichi"], ["に", "ni"], ["さん", "san"], ["よ", "yo"],
    ["ご", "go"], ["ろく", "roku"], ["しち", "shichi"], ["はち", "hachi"], ["く", "ku"]];
  const TENS = [["", ""], ["じゅう", "jū"], ["にじゅう", "nijū"], ["さんじゅう", "sanjū"],
    ["よんじゅう", "yonjū"], ["ごじゅう", "gojū"]];
  // 分的個位數（含 ふん／ぷん 變化）
  const MIN_ONES = [null, ["いっぷん", "ippun"], ["にふん", "nifun"], ["さんぷん", "sanpun"],
    ["よんぷん", "yonpun"], ["ごふん", "gofun"], ["ろっぷん", "roppun"], ["ななふん", "nanafun"],
    ["はっぷん", "happun"], ["きゅうふん", "kyūfun"]];
  const ZH_DIGITS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

  const check = (h, m) => {
    if (!Number.isInteger(h) || h < 0 || h > 23) throw new RangeError("hour must be 0-23: " + h);
    if (!Number.isInteger(m) || m < 0 || m > 59) throw new RangeError("minute must be 0-59: " + m);
  };

  // 0-23 時 → [平假名, 羅馬拼音]
  function hourReading(h) {
    check(h, 0);
    if (h < 10) return [HOUR_ONES[h][0] + "じ", HOUR_ONES[h][1] + "ji"];
    const tens = TENS[Math.floor(h / 10)], o = h % 10;
    return o === 0
      ? [tens[0] + "じ", tens[1] + "ji"]
      : [tens[0] + HOUR_ONES[o][0] + "じ", tens[1] + HOUR_ONES[o][1] + "ji"];
  }

  // 1-59 分 → [平假名, 羅馬拼音]
  function minuteReading(m) {
    check(0, m);
    if (m === 0) throw new RangeError("0 minutes has no reading");
    const t = Math.floor(m / 10), o = m % 10;
    if (o === 0) return [TENS[t][0].replace(/う$/, "っ") + "ぷん", TENS[t][1].replace(/ū$/, "up") + "pun"];
    return [TENS[t][0] + MIN_ONES[o][0], TENS[t][1] + MIN_ONES[o][1]];
  }

  function zhNum(n) { // 0-59
    if (n < 10) return ZH_DIGITS[n];
    const t = Math.floor(n / 10), o = n % 10;
    return (t === 1 ? "十" : ZH_DIGITS[t] + "十") + (o ? ZH_DIGITS[o] : "");
  }

  // 回傳 { digital, h24: {ja,kana,romaji,zh}, h12: {...} }
  function describe(h, m) {
    check(h, m);
    const [hk, hr] = hourReading(h);
    const [mk, mr] = m ? minuteReading(m) : ["", ""];

    const h24 = {
      ja: `${h}時${m ? m + "分" : ""}`,
      kana: hk + mk,
      segs: m ? [[`${h}時`, hk], [`${m}分`, mk]] : [[`${h}時`, hk]], // [原文, 讀音]，顯示用（振り仮名）
      romaji: m ? `${hr} ${mr}` : hr,
      zh: `${h}點${m ? m + "分" : "整"}`,
    };

    let h12;
    if (h === 12 && m === 0) {
      h12 = { ja: "正午", kana: "しょうご", segs: [["正午", "しょうご"]], romaji: "shōgo", zh: "中午十二點整" };
    } else {
      const pm = h >= 12, n = h % 12;
      const [pk, pr] = pm ? ["ごご", "gogo"] : ["ごぜん", "gozen"];
      const [nk, nr] = hourReading(n);
      const rest = m === 30 ? ["半", "はん", "han"] : m ? [m + "分", mk, mr] : null;
      const period = h < 6 ? "凌晨" : h < 12 ? "上午" : h === 12 ? "中午" : h < 18 ? "下午" : "晚上";
      const zhHour = h === 0 ? "零" : n === 0 ? "十二" : n === 2 ? "兩" : zhNum(n);
      const zhMin = m === 30 ? "半" : m ? (m < 10 ? "零" : "") + zhNum(m) + "分" : "整";
      h12 = {
        ja: `${pm ? "午後" : "午前"}${n}時${rest ? rest[0] : ""}`,
        kana: pk + nk + (rest ? rest[1] : ""),
        segs: [[pm ? "午後" : "午前", pk], [`${n}時`, nk], ...(rest ? [[rest[0], rest[1]]] : [])],
        romaji: [pr, nr, rest && rest[2]].filter(Boolean).join(" "),
        zh: `${period}${zhHour}點${zhMin}`,
      };
    }
    return { digital: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`, h24, h12 };
  }

  // 時針、分針角度（自 12 點方向順時針，單位：度）
  function handAngles(h, m) {
    check(h, m);
    return { hour: (h % 12) * 30 + m * 0.5, minute: m * 6 };
  }

  function randomTime(rng = Math.random) {
    return { h: Math.floor(rng() * 24), m: Math.floor(rng() * 60) };
  }

  const checkAnswer = (t, h, m) => h === t.h && m === t.m;
  const applyResult = (stats, ok) => ({
    correct: stats.correct + (ok ? 1 : 0),
    wrong: stats.wrong + (ok ? 0 : 1),
  });
  const accuracy = (s) => (s.correct + s.wrong ? Math.round((s.correct / (s.correct + s.wrong)) * 100) : null);

  // 時段單字表
  const PERIODS = [
    { ja: "午前", kana: "ごぜん", romaji: "gozen", zh: "上午（中午以前）" },
    { ja: "午後", kana: "ごご", romaji: "gogo", zh: "下午（中午以後）" },
    { ja: "朝", kana: "あさ", romaji: "asa", zh: "早上" },
    { ja: "昼", kana: "ひる", romaji: "hiru", zh: "中午、白天" },
    { ja: "夕方", kana: "ゆうがた", romaji: "yūgata", zh: "傍晚" },
    { ja: "晩", kana: "ばん", romaji: "ban", zh: "晚上" },
    { ja: "夜", kana: "よる", romaji: "yoru", zh: "夜晚" },
    { ja: "正午", kana: "しょうご", romaji: "shōgo", zh: "正午（12:00）" },
    { ja: "半", kana: "はん", romaji: "han", zh: "半（30 分）" },
  ];

  return { hourReading, minuteReading, describe, handAngles, randomTime, checkAnswer, applyResult, accuracy, PERIODS };
})();

if (typeof module !== "undefined") module.exports = TimeData;
