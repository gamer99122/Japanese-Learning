// 執行：node tests/date.test.js
// 範圍：1900-01-01～2100-12-31 全部日期。預期值為寫死的字串表／獨立演算法，不重用 date-data.js 的組字邏輯。
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const D = require("../modules/date/date-data.js");
const { toRomaji } = require("./romaji.js");
const strip = (s) => s.replace(/[ ']/g, ""); // 詞與詞相接處的撇號由空白取代

const MONTHS = ["", "いちがつ", "にがつ", "さんがつ", "しがつ", "ごがつ", "ろくがつ", "しちがつ", "はちがつ", "くがつ", "じゅうがつ", "じゅういちがつ", "じゅうにがつ"];
const DAYS = ["", "ついたち", "ふつか", "みっか", "よっか", "いつか", "むいか", "なのか", "ようか", "ここのか", "とおか",
  "じゅういちにち", "じゅうににち", "じゅうさんにち", "じゅうよっか", "じゅうごにち", "じゅうろくにち", "じゅうしちにち", "じゅうはちにち", "じゅうくにち", "はつか",
  "にじゅういちにち", "にじゅうににち", "にじゅうさんにち", "にじゅうよっか", "にじゅうごにち", "にじゅうろくにち", "にじゅうしちにち", "にじゅうはちにち", "にじゅうくにち",
  "さんじゅうにち", "さんじゅういちにち"];
const WD = ["にちようび", "げつようび", "かようび", "すいようび", "もくようび", "きんようび", "どようび"];

// 年：逐位數查表（與實作分開撰寫）
const TH = { 1: "せん", 2: "にせん" };
const HU = { 0: "", 9: "きゅうひゃく" }; // 其餘用函式
const hundred = (d) => (d === 0 ? "" : d === 3 ? "さんびゃく" : d === 6 ? "ろっぴゃく" : d === 8 ? "はっぴゃく" : (["", "", "に", "", "よん", "ご", "", "なな", "", "きゅう"][d] || "") + "ひゃく");
const tenWord = (d) => (d === 0 ? "" : d === 1 ? "じゅう" : ["", "", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう"][d] + "じゅう");
const oneWord = (d) => ["", "いち", "に", "さん", "よ", "ご", "ろく", "しち", "はち", "く"][d];
const yearKana = (y) => TH[Math.floor(y / 1000)] + hundred(Math.floor(y / 100) % 10) + tenWord(Math.floor(y / 10) % 10) + oneWord(y % 10) + "ねん";
const smallYearKana = (n) => tenWord(Math.floor(n / 10)) + oneWord(n % 10) + "ねん"; // 1～99

// 獨立的星期演算法：Hinnant days_from_civil，錨點 2000-01-01 = 星期六
function daysFromCivil(y, m, d) {
  y -= m <= 2;
  const era = Math.floor(y / 400), yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
}
const ANCHOR = daysFromCivil(2000, 1, 1);
const wdExpected = (y, m, d) => (((daysFromCivil(y, m, d) - ANCHOR + 6) % 7) + 7) % 7;
const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const dim = (y, m) => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

// 年號：以「是否 >= 起始日」的字串比較
const ERA = [["令和", "れいわ", 2019, "20190501"], ["平成", "へいせい", 1989, "19890108"], ["昭和", "しょうわ", 1926, "19261225"],
  ["大正", "たいしょう", 1912, "19120730"], ["明治", "めいじ", 1868, "00000000"]];

let count = 0;
for (let y = 1900; y <= 2100; y++) {
  for (let m = 1; m <= 12; m++) {
    for (let d = 1; d <= dim(y, m); d++) {
      count++;
      const r = D.describe(y, m, d), tag = `${y}-${m}-${d}`;
      const w = wdExpected(y, m, d);
      // 西曆
      const k1 = yearKana(y) + MONTHS[m] + DAYS[d] + WD[w];
      assert.strictEqual(r.seiyo.kana, k1, "seiyo kana " + tag);
      assert.strictEqual(r.seiyo.ja, `${y}年${m}月${d}日${"日月火水木金土"[w]}曜日`, "seiyo ja " + tag);
      assert.strictEqual(strip(r.seiyo.romaji), strip(toRomaji(k1)), "seiyo romaji " + tag);
      // 和曆
      const key = String(y) + String(m).padStart(2, "0") + String(d).padStart(2, "0");
      const [eja, ek, ey] = ERA.find((e) => key >= e[3]);
      const n = y - ey + 1;
      const k2 = ek + (n === 1 ? "がんねん" : smallYearKana(n)) + MONTHS[m] + DAYS[d] + WD[w];
      assert.strictEqual(r.wareki.kana, k2, "wareki kana " + tag);
      assert.strictEqual(r.wareki.ja.slice(0, 2), eja, "era " + tag);
      assert.ok(r.wareki.ja.startsWith(`${eja}${n === 1 ? "元" : n}年${m}月`), "wareki ja " + tag);
      assert.strictEqual(strip(r.wareki.romaji), strip(toRomaji(k2)), "wareki romaji " + tag);
      // 分段合併後等於整句
      for (const f of [r.seiyo, r.wareki]) {
        assert.strictEqual(f.segs.map((s) => s[0]).join(""), f.ja, "segs ja " + tag);
        assert.strictEqual(f.segs.map((s) => s[1]).join(""), f.kana, "segs kana " + tag);
      }
      assert.strictEqual(r.seiyo.zh, `${y}年${m}月${d}日 星期${"日一二三四五六"[w]}`, "zh " + tag);
    }
  }
}
assert.strictEqual(count, 73414); // 201 年，含 49 個閏日

// ---- 規格列舉的特殊值（寫死）----
const days = { 1: "ついたち", 2: "ふつか", 3: "みっか", 4: "よっか", 7: "なのか", 8: "ようか", 9: "ここのか", 10: "とおか", 14: "じゅうよっか", 17: "じゅうしちにち", 19: "じゅうくにち", 20: "はつか", 24: "にじゅうよっか", 27: "にじゅうしちにち", 29: "にじゅうくにち", 30: "さんじゅうにち" };
for (const [d, k] of Object.entries(days)) assert.strictEqual(D.dayReading(+d)[0], k);
assert.strictEqual(D.dayReading(8)[1], "yōka");
assert.strictEqual(D.dayReading(10)[1], "tōka");
const years = { 1900: "せんきゅうひゃくねん", 2000: "にせんねん", 2007: "にせんしちねん", 2019: "にせんじゅうくねん", 2024: "にせんにじゅうよねん", 2026: "にせんにじゅうろくねん", 1989: "せんきゅうひゃくはちじゅうくねん", 2100: "にせんひゃくねん", 1936: "せんきゅうひゃくさんじゅうろくねん" };
for (const [y, k] of Object.entries(years)) assert.strictEqual(D.numberYear(+y)[0], k);
assert.strictEqual(D.numberYear(1993)[1], "senkyūhyakukyūjūsannen");

assert.deepStrictEqual(D.WEEKDAYS.map((w) => w[2]), ["nichiyōbi", "getsuyōbi", "kayōbi", "suiyōbi", "mokuyōbi", "kin'yōbi", "doyōbi"]);
assert.strictEqual(toRomaji("きんようび"), "kin'yōbi");

// 年號邊界
assert.strictEqual(D.describe(2019, 4, 30).wareki.segs[0][0], "平成31年");
assert.strictEqual(D.describe(2019, 5, 1).wareki.segs[0][0], "令和元年");
assert.strictEqual(D.describe(2019, 5, 1).wareki.segs[0][1].slice(0, 7), "れいわがんねん");
assert.strictEqual(D.describe(1989, 1, 7).wareki.segs[0][0], "昭和64年");
assert.strictEqual(D.describe(1989, 1, 8).wareki.segs[0][0], "平成元年");
assert.strictEqual(D.describe(1926, 12, 24).wareki.segs[0][0], "大正15年");
assert.strictEqual(D.describe(1926, 12, 25).wareki.segs[0][0], "昭和元年");
assert.strictEqual(D.describe(1912, 7, 29).wareki.segs[0][0], "明治45年");
assert.strictEqual(D.describe(1912, 7, 30).wareki.segs[0][0], "大正元年");
assert.strictEqual(D.describe(2026, 12, 3).seiyo.kana, "にせんにじゅうろくねんじゅうにがつみっかもくようび"); // 2026-12-03 是星期四
assert.strictEqual(D.describe(2026, 12, 3).seiyo.romaji, "nisennijūrokunen jūnigatsu mikka mokuyōbi");

// 無效日期
assert.throws(() => D.describe(2026, 2, 29), RangeError);
assert.throws(() => D.describe(2024, 2, 30), RangeError);
assert.doesNotThrow(() => D.describe(2024, 2, 29));
assert.throws(() => D.describe(1899, 1, 1), RangeError);
assert.throws(() => D.describe(2026, 13, 1), RangeError);
assert.strictEqual(D.daysInMonth(2100, 2), 28);
assert.strictEqual(D.daysInMonth(2000, 2), 29);

// 答案與隨機
assert.ok(D.checkAnswer({ y: 2026, m: 12, d: 3 }, 2026, 12, 3));
assert.ok(!D.checkAnswer({ y: 2026, m: 12, d: 3 }, 2026, 3, 12));
assert.deepStrictEqual(D.randomDate(() => 0), { y: 1900, m: 1, d: 1 });
assert.deepStrictEqual(D.randomDate(() => 0.9999999), { y: 2100, m: 12, d: 31 });

// ---- 相對路徑檢查（GitHub Pages 子路徑）----
const rootDir = path.join(__dirname, "..");
(function scan(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (f.name.startsWith(".") || f.name === "node_modules") continue;
    const p = path.join(dir, f.name);
    if (f.isDirectory()) scan(p);
    else if (f.name.endsWith(".html")) {
      for (const [, url] of fs.readFileSync(p, "utf8").matchAll(/(?:href|src)="([^"#]+)"/g)) {
        assert.ok(!/^(\/|[a-z]+:)/i.test(url), `${p}: 不可使用絕對路徑 ${url}`);
        assert.ok(fs.existsSync(path.resolve(dir, url)), `${p}: 找不到 ${url}`);
      }
    }
  }
})(rootDir);

console.log("OK：1900～2100 年共 " + count + " 個日期全部通過");
