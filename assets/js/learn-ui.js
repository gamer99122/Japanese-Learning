// 學習模組共用 UI：讀法卡片（逐段標讀音＋播放高亮）、顯示設定、成績。
// 各模組的讀音資料需提供 { segs: [[原文, 讀音], ...], romaji, zh }。
const LearnUI = (() => {
  const $ = (s) => document.querySelector(s);

  // 純函式（Node 測試用）
  const applyResult = (stats, ok) => ({
    correct: stats.correct + (ok ? 1 : 0),
    wrong: stats.wrong + (ok ? 0 : 1),
  });
  const accuracy = (s) => (s.correct + s.wrong ? Math.round((s.correct / (s.correct + s.wrong)) * 100) : null);

  // 顯示設定：[data-show] 核取方塊（kana/romaji/zh）與 #jmode 下拉選單，存於 `${prefix}:settings`
  function initDisplay(prefix) {
    const key = prefix + ":settings";
    const settings = { hide: [], jmode: "full", ...AppStorage.get(key, {}) };
    const root = document.documentElement;
    const apply = () => { root.dataset.hide = settings.hide.join(" "); root.dataset.jmode = settings.jmode; };
    document.querySelectorAll("[data-show]").forEach((cb) => {
      cb.checked = !settings.hide.includes(cb.dataset.show);
      cb.addEventListener("change", () => {
        settings.hide = settings.hide.filter((k) => k !== cb.dataset.show);
        if (!cb.checked) settings.hide.push(cb.dataset.show);
        AppStorage.set(key, settings);
        apply();
      });
    });
    const jm = $("#jmode");
    jm.value = settings.jmode;
    jm.addEventListener("change", () => { settings.jmode = jm.value; AppStorage.set(key, settings); apply(); });
    apply();
  }

  const segsOf = (r) => r.segs.map((s) => s[1]).join("|");
  function block(title, r) {
    return `<div class="reading"><h3>${title}</h3>
      <div class="ja" lang="ja">${r.segs.map(([t, k]) => `<span class="seg"><span class="kana">${k}</span><span class="kj">${t}</span></span>`).join("")}</div>
      <div class="romaji">${r.romaji}</div>
      <div class="zh">${r.zh}</div>
      <div class="actions">
        <button class="btn btn-sm" type="button" data-say="${segsOf(r)}">▶ 播放</button>
        <button class="btn btn-sm" type="button" data-say="${segsOf(r)}" data-slow>🐢 慢速</button>
      </div></div>`;
  }
  // blocks: [[標題, 讀法物件], ...]
  function renderReadings(el, blocks) {
    el.innerHTML = `<div class="card">${blocks.map(([t, r]) => block(t, r)).join("")}</div>`;
  }

  const clearSpeaking = () => document.querySelectorAll(".speaking").forEach((e) => e.classList.remove("speaking"));
  // 必須在 click 事件處理函式中同步呼叫（iOS 的限制）。錯誤會顯示在 #speech-msg，並清除高亮。
  function say(text, slow, hooks = {}) {
    clearSpeaking();
    const show = (code) => { $("#speech-msg").textContent = Speech.message(code); };
    show("ok");
    let st = "";
    st = Speech.speak(text, {
      slow,
      onStart: (i) => { if (st === "no-voices") show("ok"); if (hooks.onStart) hooks.onStart(i); }, // 清單雖空但實際有播放，清除警告
      onEnd: hooks.onEnd,
      onError: (code) => { clearSpeaking(); show(code); if (hooks.onError) hooks.onError(code); },
    });
    if (st !== "ok") show(st);
  }
  // 讓所有 [data-say] 按鈕可用：逐段播放並高亮正在念的那一段
  function bindPlayButtons() {
    document.addEventListener("click", (e) => {
      const cell = e.target.closest("[data-speak]"); // 速查表：點整格即播放
      if (cell) {
        say(cell.dataset.speak, false, { onStart: () => cell.classList.add("speaking"), onEnd: clearSpeaking });
        return;
      }
      const b = e.target.closest("[data-say]");
      if (!b) return;
      const segs = [...b.closest(".reading").querySelectorAll(".seg")];
      say(b.dataset.say.split("|"), "slow" in b.dataset, {
        onStart: (i) => { clearSpeaking(); if (segs[i]) segs[i].classList.add("speaking"); },
        onEnd: clearSpeaking,
      });
    });
  }

  // 成績：存於 `${prefix}:stats`，頁面需有 #stat-correct #stat-wrong #stat-rate #stat-reset
  function createStats(prefix) {
    const key = prefix + ":stats";
    let stats = { correct: 0, wrong: 0, ...AppStorage.get(key, {}) };
    const render = () => {
      const rate = accuracy(stats);
      $("#stat-correct").textContent = stats.correct;
      $("#stat-wrong").textContent = stats.wrong;
      $("#stat-rate").textContent = rate === null ? "－" : rate + "%";
    };
    $("#stat-reset").addEventListener("click", () => {
      if (!confirm("確定要重置答對、答錯紀錄嗎？")) return;
      stats = { correct: 0, wrong: 0 };
      AppStorage.set(key, stats);
      render();
    });
    render();
    return { record(ok) { stats = applyResult(stats, ok); AppStorage.set(key, stats); render(); } };
  }

  // 語音診斷面板：頁面需有 #diag-test #diag-refresh #diag-copy #diag-out
  function initDiagnostics() {
    const out = $("#diag-out");
    const render = () => {
      const d = Speech.diagnose();
      out.textContent = [
        "瀏覽器：" + d.userAgent,
        "支援語音合成：" + (d.supported ? "是" : "否"),
        `語音清單：${d.voiceCount} 個，語言 ${d.langs.join(", ") || "（無）"}`,
        "日文語音：" + (d.jaVoices.length ? "\n  " + d.jaVoices.join("\n  ") : "（無）"),
        "選定語音：" + (d.selected || "（無，將使用系統預設）"),
        "狀態：" + (d.state ? `speaking=${d.state.speaking} pending=${d.state.pending} paused=${d.state.paused}` : "—"),
        "最後錯誤：" + (d.lastError || "（無）"),
        "最近事件：" + (d.events.length ? "\n  " + d.events.map((e) => JSON.stringify(e)).join("\n  ") : "（無）"),
      ].join("\n");
    };
    $("#diag-test").addEventListener("click", () => {
      say(["こんにちは"], false, { onEnd: render, onError: render });
      render();
      setTimeout(render, 3000); // 若沒有任何事件，3 秒後可看到 no-start 等結果
    });
    $("#diag-refresh").addEventListener("click", render);
    $("#diag-copy").addEventListener("click", () => {
      render();
      if (navigator.clipboard) navigator.clipboard.writeText(out.textContent).catch(() => {});
    });
    render();
  }

  return { applyResult, accuracy, initDisplay, renderReadings, say, bindPlayButtons, createStats, initDiagnostics };
})();

if (typeof module !== "undefined") module.exports = LearnUI;
