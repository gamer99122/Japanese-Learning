// 語音播放服務：Web Speech API（ja-JP），針對 iOS Safari 的特性做了防護。
// 重點：
// - 必須由使用者 click 同步呼叫 speak()，不可用 setTimeout 延後（iOS 會視為非使用者操作而靜默失敗）
// - 每次播放前重新取得語音清單（iOS 的清單常常一開始是空的）
// - 只在確實有語音播放／排隊時才 cancel()，且先 resume() 解除卡住的暫停狀態
// - 保留 utterance 參照，避免播放中被回收而收不到 onend
// - 錯誤一律透過 onError 回報，不當作正常結束
const Speech = (() => {
  const synth = window.speechSynthesis;
  const supported = !!synth && typeof SpeechSynthesisUtterance !== "undefined";
  let voices = [];
  let token = 0; // 每次 speak／cancel 遞增，使舊播放的回呼失效
  let active = []; // 目前播放中的 utterance（保持參照）
  let watchdog = null;
  let selected = null;
  let lastError = null;
  const events = []; // 最近事件，供診斷用

  const note = (ev, extra) => {
    events.push({ t: new Date().toISOString().slice(11, 23), ev, ...extra });
    if (events.length > 30) events.shift();
  };
  const norm = (l) => (l || "").replace("_", "-").toLowerCase(); // Android 可能是 ja_JP
  function refreshVoices() {
    voices = supported ? synth.getVoices() : [];
    return voices;
  }
  const pickVoice = () => voices.find((v) => norm(v.lang) === "ja-jp") || voices.find((v) => /^ja/.test(norm(v.lang))) || null;

  if (supported) {
    refreshVoices();
    synth.onvoiceschanged = () => { refreshVoices(); note("voiceschanged", { count: voices.length }); };
  }

  const MESSAGES = {
    ok: "",
    unsupported: "此瀏覽器不支援語音播放，請改用 Safari、Chrome 或 Edge 直接開啟網頁。",
    "no-voice": "此裝置找不到日文語音，聲音可能不正確。請在系統設定中安裝日文語音。",
    "no-voices": "尚未取得語音清單，已嘗試用預設語音播放。若沒有聲音，請看頁面下方的「語音診斷」。",
    empty: "沒有可播放的內容。",
    "no-start": "播放沒有開始。請確認手機未靜音、音量已開，並已安裝日文語音；詳見頁面下方的「語音診斷」。",
    "not-allowed": "瀏覽器阻擋了播放，請再點一次按鈕。",
    "audio-busy": "音訊裝置忙碌中，請稍後再試。",
    "audio-hardware": "無法輸出聲音，請檢查靜音開關、音量與藍牙裝置。",
    "language-unavailable": "此裝置不支援日文語音（ja-JP）。",
    "voice-unavailable": "選定的語音無法使用。",
    "synthesis-unavailable": "此裝置的語音合成目前無法使用。",
    "synthesis-failed": "語音合成失敗。",
    network: "語音需要網路，但連線失敗。",
    canceled: "播放被取消。",
    interrupted: "播放被中斷（可能是來電或其他 App 佔用音訊）。",
  };
  const message = (code) => (code in MESSAGES ? MESSAGES[code] : `播放失敗（錯誤：${code}）`);

  // text 可為字串或字串陣列（陣列依序播放）。
  // 回傳同步狀態："ok" | "no-voice" | "no-voices" | "unsupported" | "empty"；
  // 播放過程的錯誤透過 onError(code) 非同步回報。onStart(i)：第 i 段開始；onEnd()：全部正常結束。
  function speak(text, { slow = false, onStart, onEnd, onError, startTimeout = 2500 } = {}) {
    if (!supported) return "unsupported";
    const parts = [].concat(text).filter(Boolean);
    if (!parts.length) return "empty";

    const id = ++token;
    clearTimeout(watchdog);
    lastError = null;
    active = [];
    if (synth.paused) synth.resume(); // iOS／Chrome 可能卡在暫停狀態
    if (synth.speaking || synth.pending) synth.cancel(); // 沒有東西在播時不要 cancel（iOS 會吞掉隨後的 speak）

    refreshVoices();
    selected = pickVoice();
    note("speak", { voices: voices.length, voice: selected ? selected.name : null, parts: parts.length, slow });

    let started = false, failed = false;
    const fail = (code) => {
      if (id !== token || failed) return;
      failed = true;
      lastError = code;
      clearTimeout(watchdog);
      note("error", { code });
      synth.cancel();
      if (onError) onError(code);
    };

    active = parts.map((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = "ja-JP";
      if (selected) u.voice = selected;
      u.rate = slow ? 0.6 : 1;
      u.onstart = () => {
        if (id !== token || failed) return;
        started = true;
        clearTimeout(watchdog);
        note("start", { i });
        if (onStart) onStart(i);
      };
      u.onerror = (e) => fail((e && e.error) || "unknown"); // 自己發起的 cancel 已使 token 失效，走到這裡的都是真的錯誤
      if (i === parts.length - 1) {
        u.onend = () => {
          if (id !== token || failed) return;
          note("end");
          if (onEnd) onEnd();
        };
      }
      return u;
    });
    active.forEach((u) => synth.speak(u));
    watchdog = setTimeout(() => { if (!started) fail("no-start"); }, startTimeout);

    return !voices.length ? "no-voices" : selected ? "ok" : "no-voice";
  }

  function cancel() {
    token++;
    clearTimeout(watchdog);
    active = [];
    if (supported) synth.cancel();
  }

  // 診斷資訊（純資料，由 UI 負責顯示）
  function diagnose() {
    refreshVoices();
    const v = (x) => `${x.name} [${x.lang}]${x.localService ? " 本機" : " 網路"}${x.default ? " 預設" : ""}`;
    return {
      userAgent: navigator.userAgent,
      supported,
      voiceCount: voices.length,
      langs: [...new Set(voices.map((x) => x.lang))].sort(),
      jaVoices: voices.filter((x) => /^ja/.test(norm(x.lang))).map(v),
      selected: selected ? v(selected) : pickVoice() ? v(pickVoice()) : null,
      state: supported ? { speaking: synth.speaking, pending: synth.pending, paused: synth.paused } : null,
      lastError,
      events: events.slice(),
    };
  }

  return { speak, cancel, diagnose, message };
})();

if (typeof module !== "undefined") module.exports = Speech;
