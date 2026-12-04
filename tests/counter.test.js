const assert = require("assert");
const CounterData = require("../modules/counter/counter-data.js");
const expected = {
  tsu: ["ひとつ", "ふたつ", "みっつ", "よっつ", "いつつ", "むっつ", "ななつ", "やっつ", "ここのつ", "とお", "いくつ"],
  nin: ["ひとり", "ふたり", "さんにん", "よにん", "ごにん", "ろくにん", "しちにん", "はちにん", "きゅうにん", "じゅうにん", "なんにん"],
  mai: ["いちまい", "にまい", "さんまい", "よんまい", "ごまい", "ろくまい", "ななまい", "はちまい", "きゅうまい", "じゅうまい", "なんまい"],
  dai: ["いちだい", "にだい", "さんだい", "よんだい", "ごだい", "ろくだい", "ななだい", "はちだい", "きゅうだい", "じゅうだい", "なんだい"],
  ko: ["いっこ", "にこ", "さんこ", "よんこ", "ごこ", "ろっこ", "ななこ", "はっこ", "きゅうこ", "じゅっこ", "なんこ"],
  satsu: ["いっさつ", "にさつ", "さんさつ", "よんさつ", "ごさつ", "ろくさつ", "ななさつ", "はっさつ", "きゅうさつ", "じゅっさつ", "なんさつ"],
  hiki: ["いっぴき", "にひき", "さんびき", "よんひき", "ごひき", "ろっぴき", "ななひき", "はっぴき", "きゅうひき", "じゅっぴき", "なんびき"],
  hon: ["いっぽん", "にほん", "さんぼん", "よんほん", "ごほん", "ろっぽん", "ななほん", "はっぽん", "きゅうほん", "じゅっぽん", "なんぼん"],
};
assert.deepStrictEqual(CounterData.groups.map((g) => g.id), Object.keys(expected));
for (const group of CounterData.groups) {
  for (let n = 1; n <= 11; n++) {
    const item = CounterData.entry(group.id, n);
    assert.strictEqual(item.kana, expected[group.id][n - 1], `${group.id} ${n}`);
    assert.strictEqual(item.segs[0][0], item.ja);
    assert.strictEqual(item.segs[0][1], item.kana);
    assert.ok(item.romaji && item.zh);
  }
}
assert.strictEqual(CounterData.entry("satsu", 1).ja, "一冊");
assert.strictEqual(CounterData.entry("hon", 1).ja, "一本");
assert.throws(() => CounterData.entry("missing", 1), RangeError);
assert.throws(() => CounterData.entry("nin", 0), RangeError);
assert.throws(() => CounterData.entry("nin", 12), RangeError);
assert.strictEqual(CounterData.random(() => 0).ja, "一つ");
console.log("OK：8 種量詞、88 個讀法及邊界檢查通過");
