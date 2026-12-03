// 語音播放服務：Web Speech API，ja-JP，同一時間只播放一段
const Speech = (() => {
  const synth = window.speechSynthesis;
  let voices = [];
  const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
  if (synth) {
    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);
  }
  // Android 可能回傳 "ja_JP"
  const findVoice = () => voices.find((v) => v.lang.replace("_", "-").toLowerCase() === "ja-jp")
    || voices.find((v) => /^ja/i.test(v.lang));

  const MESSAGES = {
    ok: "",
    unsupported: "此瀏覽器不支援語音播放，請改用較新的 Chrome、Edge 或 Safari。",
    "no-voice": "此裝置找不到日文語音，聲音可能不正確。請在系統設定中安裝日文語音。",
  };

  let token = 0; // 新的播放會讓舊的回呼失效
  return {
    // text 可為字串或字串陣列（陣列會依序播放，onStart(i) 在第 i 段開始時呼叫，onEnd 在全部結束時呼叫）
    // 回傳 "ok" | "unsupported" | "no-voice"
    speak(text, { slow = false, onStart, onEnd } = {}) {
      if (!synth) return "unsupported";
      const id = ++token;
      synth.cancel(); // 避免多段語音同時播放
      const voice = findVoice();
      const parts = [].concat(text);
      parts.forEach((part, i) => {
        const u = new SpeechSynthesisUtterance(part);
        u.lang = "ja-JP";
        if (voice) u.voice = voice;
        u.rate = slow ? 0.6 : 1;
        u.onstart = () => { if (id === token && onStart) onStart(i); };
        if (i === parts.length - 1) {
          const done = () => { if (id === token && onEnd) onEnd(); };
          u.onend = done;
          u.onerror = done;
        }
        synth.speak(u);
      });
      return voices.length && !voice ? "no-voice" : "ok";
    },
    cancel() { token++; if (synth) synth.cancel(); },
    message(status) { return MESSAGES[status] || ""; },
  };
})();
