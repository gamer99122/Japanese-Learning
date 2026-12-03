// 執行：node tests/time.test.js（不需安裝任何套件）
// 預期結果以「寫死的字串表」與獨立的「假名→羅馬拼音」轉換器產生，不重用 time-data.js 的組字邏輯。
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const T = require("../modules/time/time-data.js");

// ---- 獨立預期值 ----
const HOURS = ["れいじ", "いちじ", "にじ", "さんじ", "よじ", "ごじ", "ろくじ", "しちじ", "はちじ", "くじ",
  "じゅうじ", "じゅういちじ", "じゅうにじ", "じゅうさんじ", "じゅうよじ", "じゅうごじ", "じゅうろくじ",
  "じゅうしちじ", "じゅうはちじ", "じゅうくじ", "にじゅうじ", "にじゅういちじ", "にじゅうにじ", "にじゅうさんじ"];
const ONES = ["", "いっぷん", "にふん", "さんぷん", "よんぷん", "ごふん", "ろっぷん", "ななふん", "はっぷん", "きゅうふん"];
const ROUND = ["", "じゅっぷん", "にじゅっぷん", "さんじゅっぷん", "よんじゅっぷん", "ごじゅっぷん"];
const PREFIX = ["", "じゅう", "にじゅう", "さんじゅう", "よんじゅう", "ごじゅう"];
const minuteKana = (m) => (m % 10 === 0 ? ROUND[m / 10] : PREFIX[Math.floor(m / 10)] + ONES[m % 10]);

// 假名→修正式赫本（僅涵蓋本專案會出現的假名）
const BASE = { あ: "a", い: "i", う: "u", え: "e", お: "o", か: "ka", き: "ki", く: "ku", さ: "sa", し: "shi",
  す: "su", そ: "so", た: "ta", ち: "chi", て: "te", と: "to", な: "na", に: "ni", は: "ha", ふ: "fu", ほ: "ho",
  ま: "ma", よ: "yo", ら: "ra", ろ: "ro", れ: "re", ご: "go", ぜ: "ze", じ: "ji", ぷ: "pu", ん: "n", ゆ: "yu", ひ: "hi" };
const COMBO = { きゅ: "kyu", しょ: "sho", じゅ: "ju" };
function toRomaji(kana) {
  let out = "", gem = false;
  for (let i = 0; i < kana.length; i++) {
    const c = kana[i];
    if (c === "っ") { gem = true; continue; }
    let r;
    if (COMBO[c + kana[i + 1]]) { r = COMBO[c + kana[i + 1]]; i++; } else r = BASE[c];
    assert.ok(r, "unmapped kana " + c);
    if (gem) { r = r[0] + r; gem = false; }
    if (c === "う" && /[uo]$/.test(out)) { out = out.slice(0, -1) + (out.endsWith("u") ? "ū" : "ō"); continue; }
    out += r;
  }
  return out;
}
// 規則：ふん/ぷん 之前的 ん 在修正式赫本仍寫 n；hour 與 minute 之間以空白分隔，故只比較去除空白後的字串
const strip = (s) => s.replace(/ /g, "");

// ---- 1,440 種組合 ----
let n = 0;
for (let h = 0; h < 24; h++) {
  for (let m = 0; m < 60; m++) {
    const d = T.describe(h, m), tag = `${h}:${m}`;
    n++;
    // 24 小時制
    const k24 = HOURS[h] + (m ? minuteKana(m) : "");
    assert.strictEqual(d.h24.kana, k24, "24h kana " + tag);
    assert.strictEqual(strip(d.h24.romaji), toRomaji(k24), "24h romaji " + tag);
    assert.strictEqual(d.h24.ja, `${h}時${m ? m + "分" : ""}`, "24h ja " + tag);
    // 12 小時制
    let k12, ja12;
    const h12 = h % 12;
    if (h === 12 && m === 0) { k12 = "しょうご"; ja12 = "正午"; }
    else {
      const rest = m === 30 ? "はん" : m ? minuteKana(m) : "";
      k12 = (h < 12 ? "ごぜん" : "ごご") + HOURS[h12] + rest;
      ja12 = (h < 12 ? "午前" : "午後") + h12 + "時" + (m === 30 ? "半" : m ? m + "分" : "");
    }
    assert.strictEqual(d.h12.kana, k12, "12h kana " + tag);
    for (const f of [d.h24, d.h12]) { // 振り仮名分段合併後必須等於整句
      assert.strictEqual(f.segs.map((x) => x[0]).join(""), f.ja, "segs ja " + tag);
      assert.strictEqual(f.segs.map((x) => x[1]).join(""), f.kana, "segs kana " + tag);
    }
    assert.strictEqual(d.h12.ja, ja12, "12h ja " + tag);
    assert.strictEqual(strip(d.h12.romaji), toRomaji(k12), "12h romaji " + tag);
    assert.strictEqual(d.digital, `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    // 時鐘指針與數位時間一致：由角度反推時間
    const a = T.handAngles(h, m);
    assert.strictEqual(a.minute / 6, m, "minute hand " + tag);
    assert.strictEqual(a.hour * 2, h12 * 60 + m, "hour hand " + tag);
    assert.ok(a.hour >= 0 && a.hour < 360 && a.minute >= 0 && a.minute < 360);
  }
}
assert.strictEqual(n, 1440);

// ---- 規格中明列的特殊值（直接寫死）----
const hourCases = { 4: "よじ", 7: "しちじ", 9: "くじ", 14: "じゅうよじ", 17: "じゅうしちじ", 19: "じゅうくじ" };
for (const [h, k] of Object.entries(hourCases)) assert.strictEqual(T.hourReading(+h)[0], k);
const minCases = { 1: "いっぷん", 3: "さんぷん", 4: "よんぷん", 6: "ろっぷん", 8: "はっぷん", 10: "じゅっぷん", 30: "さんじゅっぷん" };
for (const [m, k] of Object.entries(minCases)) assert.strictEqual(T.minuteReading(+m)[0], k);

let d = T.describe(21, 30);
assert.deepStrictEqual([d.h24.ja, d.h24.kana, d.h24.romaji], ["21時30分", "にじゅういちじさんじゅっぷん", "nijūichiji sanjuppun"]);
assert.deepStrictEqual([d.h12.ja, d.h12.kana, d.h12.romaji, d.h12.zh], ["午後9時半", "ごごくじはん", "gogo kuji han", "晚上九點半"]);
assert.deepStrictEqual(T.describe(22, 40).h24.segs, [["22時", "にじゅうにじ"], ["40分", "よんじゅっぷん"]]);
assert.deepStrictEqual(T.describe(21, 30).h12.segs, [["午後", "ごご"], ["9時", "くじ"], ["半", "はん"]]);
assert.strictEqual(T.describe(0, 0).h12.ja, "午前0時");
assert.strictEqual(T.describe(12, 0).h12.ja, "正午");
assert.strictEqual(T.describe(12, 0).h12.romaji, "shōgo");
assert.strictEqual(T.describe(12, 1).h12.ja, "午後0時1分");
assert.strictEqual(T.describe(12, 59).h12.ja, "午後0時59分");
assert.strictEqual(T.describe(9, 0).h24.ja, "9時"); // 整點不顯示 0 分
assert.strictEqual(T.describe(9, 0).h24.kana, "くじ");
assert.strictEqual(T.describe(14, 30).h12.ja, "午後2時半");
assert.strictEqual(T.describe(14, 30).h12.zh, "下午兩點半");
assert.strictEqual(T.describe(3, 5).h12.zh, "凌晨三點零五分");
assert.throws(() => T.describe(24, 0), RangeError);
assert.throws(() => T.describe(0, 60), RangeError);
assert.throws(() => T.describe(1.5, 0), RangeError);

// ---- 測驗答案與學習紀錄 ----
assert.ok(T.checkAnswer({ h: 7, m: 5 }, 7, 5));
assert.ok(!T.checkAnswer({ h: 7, m: 5 }, 19, 5));
assert.ok(!T.checkAnswer({ h: 7, m: 5 }, 7, 6));
let s = { correct: 0, wrong: 0 };
assert.strictEqual(T.accuracy(s), null);
s = T.applyResult(T.applyResult(T.applyResult(s, true), true), false);
assert.deepStrictEqual(s, { correct: 2, wrong: 1 });
assert.strictEqual(T.accuracy(s), 67);
const r = T.randomTime(() => 0.9999999);
assert.deepStrictEqual(r, { h: 23, m: 59 });

// ---- GitHub Pages 子路徑：所有資源與連結必須是存在的相對路徑 ----
const rootDir = path.join(__dirname, "..");
(function scan(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (f.name === "node_modules" || f.name.startsWith(".")) continue;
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
// app.js 中的模組連結（相對於首頁）
const app = fs.readFileSync(path.join(rootDir, "assets/js/app.js"), "utf8");
for (const [, url] of app.matchAll(/path:\s*"([^"]+)"/g)) assert.ok(fs.existsSync(path.join(rootDir, url)), "模組路徑不存在 " + url);

console.log("OK：1,440 種時間組合與其他檢查全部通過");
