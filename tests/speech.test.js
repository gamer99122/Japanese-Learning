// 執行：node tests/speech.test.js —— 以假的 speechSynthesis 驗證 speech.js 的行為（不是驗證真實聲音）
const assert = require("assert");
const path = require("path");

function load(voices, opts = {}) {
  const calls = [];
  const synth = {
    speaking: opts.speaking || false, pending: opts.pending || false, paused: opts.paused || false,
    utts: [],
    getVoices: () => voices,
    speak(u) { calls.push("speak"); this.utts.push(u); },
    cancel() { calls.push("cancel"); this.speaking = this.pending = false; },
    resume() { calls.push("resume"); this.paused = false; },
  };
  global.window = { speechSynthesis: synth };
  global.SpeechSynthesisUtterance = function (t) { this.text = t; };
  global.navigator = { userAgent: "test" };
  const p = path.join(__dirname, "../assets/js/speech.js");
  delete require.cache[p];
  return { S: require(p), synth, calls };
}
const JA = { name: "Kyoko", lang: "ja-JP", localService: true };
const JA2 = { name: "Android JA", lang: "ja_JP" };
const EN = { name: "Samantha", lang: "en-US" };

(async () => {
  // 清單為空：不可回報成功，但仍嘗試播放
  let { S, synth } = load([]);
  assert.strictEqual(S.speak("こんにちは"), "no-voices");
  assert.strictEqual(synth.utts.length, 1);
  assert.strictEqual(synth.utts[0].lang, "ja-JP");

  // 有清單但沒有日文
  ({ S } = load([EN]));
  assert.strictEqual(S.speak("あ"), "no-voice");

  // 選到日文語音（含 ja_JP 寫法）
  ({ S, synth } = load([EN, JA]));
  assert.strictEqual(S.speak("あ"), "ok");
  assert.strictEqual(synth.utts[0].voice, JA);
  ({ S, synth } = load([EN, JA2]));
  assert.strictEqual(S.speak("あ"), "ok");
  assert.strictEqual(synth.utts[0].voice, JA2);

  // 慢速、陣列分段
  ({ S, synth } = load([JA]));
  S.speak(["a", "b"], { slow: true });
  assert.deepStrictEqual(synth.utts.map((u) => u.rate), [0.6, 0.6]);

  // 沒有東西在播時不 cancel；有在播才 cancel；暫停時先 resume
  let r = load([JA]);
  r.S.speak("あ");
  assert.deepStrictEqual(r.calls, ["speak"]);
  r = load([JA], { speaking: true });
  r.S.speak("あ");
  assert.deepStrictEqual(r.calls, ["cancel", "speak"]);
  r = load([JA], { paused: true, pending: true });
  r.S.speak("あ");
  assert.deepStrictEqual(r.calls, ["resume", "cancel", "speak"]);

  // 事件：逐段 onStart、最後一段 onend 才呼叫 onEnd
  ({ S, synth } = load([JA]));
  const seen = [];
  S.speak(["a", "b"], { onStart: (i) => seen.push("s" + i), onEnd: () => seen.push("end"), onError: (c) => seen.push("err:" + c) });
  synth.utts[0].onstart(); synth.utts[0].onend && assert.fail("only last part has onend");
  synth.utts[1].onstart(); synth.utts[1].onend();
  assert.deepStrictEqual(seen, ["s0", "s1", "end"]);

  // 錯誤：回報 onError，不呼叫 onEnd，且只回報一次
  ({ S, synth } = load([JA]));
  const errs = [];
  S.speak(["a", "b"], { onEnd: () => errs.push("end"), onError: (c) => errs.push(c) });
  synth.utts[0].onerror({ error: "audio-hardware" });
  synth.utts[1].onerror({ error: "interrupted" });
  synth.utts[1].onend();
  assert.deepStrictEqual(errs, ["audio-hardware"]);
  assert.strictEqual(S.diagnose().lastError, "audio-hardware");

  // 新的播放使舊播放的回呼失效（舊的 cancel 錯誤不應當成錯誤）
  ({ S, synth } = load([JA]));
  const log2 = [];
  S.speak("a", { onError: (c) => log2.push("old:" + c), onEnd: () => log2.push("old-end") });
  const first = synth.utts[0];
  S.speak("b", {});
  first.onerror({ error: "canceled" });
  first.onend();
  assert.deepStrictEqual(log2, []);
  S.cancel();
  synth.utts[1].onerror({ error: "interrupted" }); // cancel() 之後的回呼也要忽略

  // watchdog：一直沒有 start 事件要回報 no-start
  ({ S, synth } = load([JA]));
  const code = await new Promise((res) => S.speak("a", { startTimeout: 30, onError: res }));
  assert.strictEqual(code, "no-start");
  // 有 start 則不觸發
  ({ S, synth } = load([JA]));
  let fired = false;
  S.speak("a", { startTimeout: 30, onError: () => (fired = true) });
  synth.utts[0].onstart();
  await new Promise((r) => setTimeout(r, 80));
  assert.ok(!fired);

  // 不支援／空內容
  global.window = {}; delete global.SpeechSynthesisUtterance;
  const p = path.join(__dirname, "../assets/js/speech.js"); delete require.cache[p];
  assert.strictEqual(require(p).speak("あ"), "unsupported");
  ({ S } = load([JA]));
  assert.strictEqual(S.speak(""), "empty");

  // 訊息：每個狀態都有明確文字，未知錯誤碼會帶出原碼
  assert.ok(S.message("no-voices") && S.message("audio-hardware") && S.message("no-start"));
  assert.strictEqual(S.message("ok"), "");
  assert.ok(S.message("weird-code").includes("weird-code"));

  // 診斷資訊
  ({ S } = load([EN, JA]));
  S.speak("あ");
  const d = S.diagnose();
  assert.strictEqual(d.voiceCount, 2);
  assert.ok(d.jaVoices[0].includes("Kyoko") && d.selected.includes("Kyoko"));
  assert.ok(d.events.some((e) => e.ev === "speak"));

  console.log("OK：speech.js 行為測試全部通過");
})().catch((e) => { console.error(e); process.exit(1); });
