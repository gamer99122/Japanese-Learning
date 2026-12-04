// 常用數量詞：每列依序為 1～10、疑問詞。資料與畫面分離，方便逐項核對。
const CounterData = (() => {
  const split = (s) => s.split(" ");
  const groups = [
    {
      id: "tsu", title: "～つ", use: "一般物品、抽象事物", unit: "個", question: "幾つ", questionZh: "幾個／多少",
      labels: split("一つ 二つ 三つ 四つ 五つ 六つ 七つ 八つ 九つ 十 幾つ"),
      kana: split("ひとつ ふたつ みっつ よっつ いつつ むっつ ななつ やっつ ここのつ とお いくつ"),
      romaji: split("hitotsu futatsu mittsu yottsu itsutsu muttsu nanatsu yattsu kokonotsu tō ikutsu"),
    },
    {
      id: "nin", title: "～人", use: "人數", unit: "人", question: "何人", questionZh: "幾個人",
      labels: split("一人 二人 三人 四人 五人 六人 七人 八人 九人 十人 何人"),
      kana: split("ひとり ふたり さんにん よにん ごにん ろくにん しちにん はちにん きゅうにん じゅうにん なんにん"),
      romaji: split("hitori futari sannin yonin gonin rokunin shichinin hachinin kyūnin jūnin nannin"),
    },
    {
      id: "mai", title: "～枚", use: "紙、票、照片等扁平物", unit: "張", question: "何枚", questionZh: "幾張",
      labels: split("一枚 二枚 三枚 四枚 五枚 六枚 七枚 八枚 九枚 十枚 何枚"),
      kana: split("いちまい にまい さんまい よんまい ごまい ろくまい ななまい はちまい きゅうまい じゅうまい なんまい"),
      romaji: split("ichimai nimai sanmai yonmai gomai rokumai nanamai hachimai kyūmai jūmai nanmai"),
    },
    {
      id: "dai", title: "～台", use: "汽車、電腦、機器", unit: "台", question: "何台", questionZh: "幾台",
      labels: split("一台 二台 三台 四台 五台 六台 七台 八台 九台 十台 何台"),
      kana: split("いちだい にだい さんだい よんだい ごだい ろくだい ななだい はちだい きゅうだい じゅうだい なんだい"),
      romaji: split("ichidai nidai sandai yondai godai rokudai nanadai hachidai kyūdai jūdai nandai"),
    },
    {
      id: "ko", title: "～個", use: "小型物品、顆粒", unit: "個", question: "何個", questionZh: "幾個",
      labels: split("一個 二個 三個 四個 五個 六個 七個 八個 九個 十個 何個"),
      kana: split("いっこ にこ さんこ よんこ ごこ ろっこ ななこ はっこ きゅうこ じゅっこ なんこ"),
      romaji: split("ikko niko sanko yonko goko rokko nanako hakko kyūko jukko nanko"),
    },
    {
      id: "satsu", title: "～冊", use: "書、雜誌、筆記本", unit: "本", question: "何冊", questionZh: "幾本書",
      labels: split("一冊 二冊 三冊 四冊 五冊 六冊 七冊 八冊 九冊 十冊 何冊"),
      kana: split("いっさつ にさつ さんさつ よんさつ ごさつ ろくさつ ななさつ はっさつ きゅうさつ じゅっさつ なんさつ"),
      romaji: split("issatsu nisatsu sansatsu yonsatsu gosatsu rokusatsu nanasatsu hassatsu kyūsatsu jussatsu nansatsu"),
    },
    {
      id: "hiki", title: "～匹", use: "貓、狗、魚、昆蟲等小動物", unit: "隻", question: "何匹", questionZh: "幾隻",
      labels: split("一匹 二匹 三匹 四匹 五匹 六匹 七匹 八匹 九匹 十匹 何匹"),
      kana: split("いっぴき にひき さんびき よんひき ごひき ろっぴき ななひき はっぴき きゅうひき じゅっぴき なんびき"),
      romaji: split("ippiki nihiki sanbiki yonhiki gohiki roppiki nanahiki happiki kyūhiki juppiki nanbiki"),
    },
    {
      id: "hon", title: "～本", use: "筆、瓶子、傘等細長物", unit: "支／瓶", question: "何本", questionZh: "幾支／幾瓶",
      labels: split("一本 二本 三本 四本 五本 六本 七本 八本 九本 十本 何本"),
      kana: split("いっぽん にほん さんぼん よんほん ごほん ろっぽん ななほん はっぽん きゅうほん じゅっぽん なんぼん"),
      romaji: split("ippon nihon sanbon yonhon gohon roppon nanahon happon kyūhon juppon nanbon"),
    },
  ];

  function entry(id, number) {
    const group = groups.find((g) => g.id === id);
    if (!group || !Number.isInteger(number) || number < 1 || number > 11) throw new RangeError("invalid counter entry");
    const i = number - 1;
    return {
      id, number, ja: group.labels[i], kana: group.kana[i], romaji: group.romaji[i],
      zh: number === 11 ? group.questionZh : `${number} ${group.unit}`,
      segs: [[group.labels[i], group.kana[i]]],
    };
  }
  const random = (rng = Math.random) => entry(groups[Math.floor(rng() * groups.length)].id, 1 + Math.floor(rng() * 10));
  return { groups, entry, random };
})();

if (typeof module !== "undefined") module.exports = CounterData;
