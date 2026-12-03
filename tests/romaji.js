// 測試用：假名→修正式赫本（獨立於專案程式，涵蓋專案用到的假名）
const assert = require("assert");
const BASE = { あ: "a", い: "i", う: "u", え: "e", お: "o", か: "ka", き: "ki", く: "ku", さ: "sa", し: "shi",
  す: "su", そ: "so", た: "ta", ち: "chi", て: "te", と: "to", な: "na", に: "ni", は: "ha", ふ: "fu", ほ: "ho",
  ま: "ma", よ: "yo", む: "mu", の: "no", こ: "ko", ど: "do", が: "ga", び: "bi", だ: "da", わ: "wa", へ: "he", め: "me", げ: "ge", ね: "ne", も: "mo", ぜ: "ze", せ: "se", つ: "tsu", ぴ: "pi", ざ: "za", ひ: "hi", け: "ke", ぶ: "bu",  ら: "ra", ろ: "ro", れ: "re", ご: "go", ぜ: "ze", じ: "ji", ぷ: "pu", み: "mi", り: "ri", る: "ru", ぎ: "gi", ぐ: "gu", ず: "zu", で: "de", ば: "ba", べ: "be", ぼ: "bo", ぱ: "pa", ぽ: "po", ぺ: "pe", ぬ: "nu", を: "o", ん: "n", ゆ: "yu", ひ: "hi" };
const COMBO = { ひゃ: "hya", びゃ: "bya", ぴゃ: "pya", きゅ: "kyu", しょ: "sho", じゅ: "ju" };
function toRomaji(kana) {
  let out = "", gem = false;
  for (let i = 0; i < kana.length; i++) {
    const c = kana[i];
    if (c === "っ") { gem = true; continue; }
    let r;
    if (COMBO[c + kana[i + 1]]) { r = COMBO[c + kana[i + 1]]; i++; } else r = BASE[c];
    assert.ok(r, "unmapped kana " + c);
    if (gem) { r = r[0] + r; gem = false; }
    if (c === "ん" && /[あいうえおやゆよ]/.test(kana[i + 1] || "")) r = "n'"; // 修正式赫本：ん＋母音／y 之前加撇號
    if ((c === "う" && /[uo]$/.test(out)) || (c === "お" && out.endsWith("o"))) { out = out.slice(0, -1) + (out.endsWith("u") ? "ū" : "ō"); continue; }
    out += r;
  }
  return out;
}

module.exports = { toRomaji };
