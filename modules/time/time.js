// 時間學習：畫面與互動邏輯（讀音計算在 time-data.js）
(() => {
  const $ = (s) => document.querySelector(s);
  const SETTINGS_KEY = "time:settings", STATS_KEY = "time:stats";
  const root = document.documentElement;

  const settings = { hide: [], jmode: "full", ...AppStorage.get(SETTINGS_KEY, {}) };
  let stats = { correct: 0, wrong: 0, ...AppStorage.get(STATS_KEY, {}) };
  let cur; // 自由學習／隨機測驗目前顯示的時間 {h, m}
  let listenQ = null; // 聽力練習 { t, kana, answered }
  let mode = "free";

  // ---------- 時鐘 ----------
  const NS = "http://www.w3.org/2000/svg";
  const polar = (r, deg) => [100 + r * Math.sin((deg * Math.PI) / 180), 100 - r * Math.cos((deg * Math.PI) / 180)];
  function buildClock() {
    let s = '<circle class="face" cx="100" cy="100" r="96"/>';
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0;
      const [x1, y1] = polar(90, i * 6), [x2, y2] = polar(major ? 80 : 85, i * 6);
      s += `<line class="tick${major ? " major" : ""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    }
    for (let n = 1; n <= 12; n++) {
      const [x, y] = polar(66, n * 30);
      s += `<text x="${x}" y="${y}">${n}</text>`;
    }
    s += '<line id="hand-h" class="hand-h" x1="100" y1="100" x2="100" y2="52"/>'
      + '<line id="hand-m" class="hand-m" x1="100" y1="100" x2="100" y2="30"/>'
      + '<circle class="pin" cx="100" cy="100" r="5"/>';
    $("#clock").innerHTML = s;
  }

  function renderStage() {
    const a = TimeData.handAngles(cur.h, cur.m);
    $("#hand-h").setAttribute("transform", `rotate(${a.hour} 100 100)`);
    $("#hand-m").setAttribute("transform", `rotate(${a.minute} 100 100)`);
    const d = TimeData.describe(cur.h, cur.m).digital;
    $("#digital").textContent = d;
    $("#clock").setAttribute("aria-label", `類比時鐘 ${d}`);
  }

  // ---------- 讀法顯示 ----------
  const segsOf = (r) => r.segs.map((s) => s[1]).join("|"); // 逐段播放用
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
  function renderReadings(el, t) {
    const d = TimeData.describe(t.h, t.m);
    el.innerHTML = `<div class="card">${block("24 小時制", d.h24)}${block("12 小時制", d.h12)}</div>`;
  }

  const clearSpeaking = () => document.querySelectorAll(".seg.speaking").forEach((e) => e.classList.remove("speaking"));
  function say(text, slow, hooks) {
    clearSpeaking();
    $("#speech-msg").textContent = Speech.message(Speech.speak(text, { slow, ...hooks }));
  }

  // ---------- 成績 ----------
  function renderStats() {
    const rate = TimeData.accuracy(stats);
    $("#stat-correct").textContent = stats.correct;
    $("#stat-wrong").textContent = stats.wrong;
    $("#stat-rate").textContent = rate === null ? "－" : rate + "%";
  }
  function record(ok) {
    stats = TimeData.applyResult(stats, ok);
    AppStorage.set(STATS_KEY, stats);
    renderStats();
  }

  // ---------- 自由學習 ----------
  function setTime(t) {
    cur = t;
    $("#sel-hour").value = t.h;
    $("#sel-min").value = t.m;
    renderStage();
    renderReadings($("#free-readings"), t);
  }
  const nowTime = () => { const d = new Date(); return { h: d.getHours(), m: d.getMinutes() }; };

  // ---------- 隨機測驗 ----------
  function newQuiz() {
    cur = TimeData.randomTime();
    renderStage();
    $("#quiz-readings").hidden = true;
    $("#quiz-reveal").hidden = false;
    $("#quiz-judge").hidden = true;
    $("#quiz-next").hidden = true;
  }
  function quizReveal() {
    renderReadings($("#quiz-readings"), cur);
    $("#quiz-readings").hidden = false;
    $("#quiz-reveal").hidden = true;
    $("#quiz-judge").hidden = false;
  }
  function quizJudge(ok) {
    record(ok);
    $("#quiz-judge").hidden = true;
    $("#quiz-next").hidden = false;
  }

  // ---------- 聽力練習 ----------
  function newListen(play) {
    const t = TimeData.randomTime();
    const d = TimeData.describe(t.h, t.m);
    listenQ = { t, kana: Math.random() < 0.5 ? d.h24.kana : d.h12.kana, answered: false };
    $("#l-form").reset();
    $("#l-result").textContent = "";
    $("#listen-readings").hidden = true;
    $("#l-submit").disabled = false;
    if (play) say(listenQ.kana, false);
  }
  function submitListen(e) {
    e.preventDefault();
    if (listenQ.answered) return;
    const h = Number($("#l-hour").value), m = Number($("#l-min").value);
    if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
      $("#l-result").textContent = "請輸入 0～23 的小時與 0～59 的分鐘。";
      return;
    }
    const ok = TimeData.checkAnswer(listenQ.t, h, m);
    listenQ.answered = true;
    record(ok);
    $("#l-submit").disabled = true;
    $("#l-result").textContent = ok ? "✅ 正確！" : `❌ 不正確，答案是 ${TimeData.describe(listenQ.t.h, listenQ.t.m).digital}`;
    renderReadings($("#listen-readings"), listenQ.t);
    $("#listen-readings").hidden = false;
  }

  // ---------- 模式切換 ----------
  function setMode(next) {
    mode = next;
    Speech.cancel();
    document.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-selected", b.dataset.mode === mode));
    ["free", "quiz", "listen"].forEach((m) => { $("#panel-" + m).hidden = m !== mode; });
    $("#stage").hidden = mode === "listen";
    if (mode === "free") setTime(cur || nowTime());
    if (mode === "quiz") newQuiz();
    if (mode === "listen" && !listenQ) newListen(false);
  }

  // ---------- 速查表 ----------
  function buildTables() {
    const cell = (main, kana, romaji, special) =>
      `<div class="cell${special ? " special" : ""}"><b>${main}</b><span class="kana" lang="ja">${kana}</span><span class="romaji">${romaji}</span></div>`;
    let s = "";
    for (let h = 0; h < 24; h++) {
      const [k, r] = TimeData.hourReading(h);
      s += cell(h + "時", k, r, [4, 7, 9].includes(h % 10));
    }
    $("#hour-table").innerHTML = s;
    s = "";
    for (let m = 1; m < 60; m++) {
      const [k, r] = TimeData.minuteReading(m);
      s += cell(m + "分", k, r, k.endsWith("ぷん") || m % 10 === 4 || m % 10 === 7 || m % 10 === 9);
    }
    $("#min-table").innerHTML = s;
    $("#period-table").innerHTML = TimeData.PERIODS.map((p) => cell(p.ja, p.kana, p.romaji, false)
      .replace("</div>", `<span class="zh">${p.zh}</span></div>`)).join("");
  }

  // ---------- 初始化 ----------
  function init() {
    buildClock();
    buildTables();
    const opt = (n) => `<option value="${n}">${String(n).padStart(2, "0")}</option>`;
    $("#sel-hour").innerHTML = Array.from({ length: 24 }, (_, i) => opt(i)).join("");
    $("#sel-min").innerHTML = Array.from({ length: 60 }, (_, i) => opt(i)).join("");

    const applyHide = () => { root.dataset.hide = settings.hide.join(" "); };
    document.querySelectorAll("[data-show]").forEach((cb) => {
      cb.checked = !settings.hide.includes(cb.dataset.show);
      cb.addEventListener("change", () => {
        settings.hide = settings.hide.filter((k) => k !== cb.dataset.show);
        if (!cb.checked) settings.hide.push(cb.dataset.show);
        AppStorage.set(SETTINGS_KEY, settings);
        applyHide();
      });
    });
    applyHide();
    const jm = $("#jmode");
    jm.value = settings.jmode;
    const applyJmode = () => { root.dataset.jmode = jm.value; };
    jm.addEventListener("change", () => { settings.jmode = jm.value; AppStorage.set(SETTINGS_KEY, settings); applyJmode(); });
    applyJmode();

    document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-say]");
      if (!b) return;
      // 逐段播放，並高亮正在念的那一段（時／分）
      const segs = [...b.closest(".reading").querySelectorAll(".seg")];
      say(b.dataset.say.split("|"), "slow" in b.dataset, {
        onStart: (i) => { clearSpeaking(); if (segs[i]) segs[i].classList.add("speaking"); },
        onEnd: clearSpeaking,
      });
    });
    const fromSelects = () => setTime({ h: Number($("#sel-hour").value), m: Number($("#sel-min").value) });
    $("#sel-hour").addEventListener("change", fromSelects);
    $("#sel-min").addEventListener("change", fromSelects);
    $("#btn-now").addEventListener("click", () => setTime(nowTime()));
    $("#btn-random").addEventListener("click", () => setTime(TimeData.randomTime()));

    $("#quiz-reveal").addEventListener("click", quizReveal);
    $("#quiz-right").addEventListener("click", () => quizJudge(true));
    $("#quiz-wrong").addEventListener("click", () => quizJudge(false));
    $("#quiz-next").addEventListener("click", newQuiz);

    $("#l-play").addEventListener("click", () => say(listenQ.kana, false));
    $("#l-slow").addEventListener("click", () => say(listenQ.kana, true));
    $("#l-next").addEventListener("click", () => newListen(true));
    $("#l-form").addEventListener("submit", submitListen);

    $("#stat-reset").addEventListener("click", () => {
      if (!confirm("確定要重置答對、答錯紀錄嗎？")) return;
      stats = { correct: 0, wrong: 0 };
      AppStorage.set(STATS_KEY, stats);
      renderStats();
    });

    renderStats();
    setMode("free");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
