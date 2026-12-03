// 日期學習：畫面與互動邏輯（讀音計算在 date-data.js，共用 UI 在 assets/js/learn-ui.js）
(() => {
  const $ = (s) => document.querySelector(s);
  const { say, renderReadings: renderBlocks } = LearnUI;
  let stats;
  let cur; // 目前顯示的日期 {y, m, d}
  let listenQ = null;
  let mode = "free";

  // ---------- 月曆 ----------
  function renderStage() {
    const d = DateData.describe(cur.y, cur.m, cur.d);
    $("#digital").textContent = `${d.digital}（${d.wd[0]}）`;
    const first = DateData.weekday(cur.y, cur.m, 1);
    let s = "";
    "日月火水木金土".split("").forEach((w, i) => { s += `<span class="head${i === 0 ? " sun" : ""}">${w}</span>`; });
    s += "<span></span>".repeat(first);
    for (let i = 1; i <= DateData.daysInMonth(cur.y, cur.m); i++) {
      const cls = [i === cur.d ? "today" : "", (first + i - 1) % 7 === 0 ? "sun" : ""].join(" ").trim();
      s += `<span${cls ? ` class="${cls}"` : ""}>${i}</span>`;
    }
    $("#cal").innerHTML = `<div class="cal-title">${cur.y}年${cur.m}月</div><div class="cal-grid">${s}</div>`;
    $("#cal").setAttribute("aria-label", `月曆 ${d.digital}`);
  }

  function renderReadings(el, t) {
    const d = DateData.describe(t.y, t.m, t.d);
    const now = new Date();
    const future = t.y > now.getFullYear() || (t.y === now.getFullYear() && (t.m > now.getMonth() + 1 || (t.m === now.getMonth() + 1 && t.d > now.getDate())));
    renderBlocks(el, [["西曆", d.seiyo], [future ? "和曆（假設令和延續）" : "和曆（年號）", d.wareki]]);
  }

  // ---------- 自由學習 ----------
  function fillDays(y, m, keep) {
    const n = DateData.daysInMonth(y, m);
    $("#sel-day").innerHTML = Array.from({ length: n }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join("");
    $("#sel-day").value = Math.min(keep, n);
  }
  function setDate(t) {
    cur = t;
    $("#in-year").value = t.y;
    $("#sel-month").value = t.m;
    fillDays(t.y, t.m, t.d);
    cur.d = Number($("#sel-day").value);
    renderStage();
    renderReadings($("#free-readings"), cur);
  }
  function fromInputs() {
    let y = Number($("#in-year").value);
    if (!Number.isInteger(y)) y = cur.y;
    y = Math.min(DateData.MAX_YEAR, Math.max(DateData.MIN_YEAR, y)); // 超出範圍時夾到邊界
    setDate({ y, m: Number($("#sel-month").value), d: Number($("#sel-day").value) });
  }
  const today = () => { const n = new Date(); return { y: Math.min(DateData.MAX_YEAR, Math.max(DateData.MIN_YEAR, n.getFullYear())), m: n.getMonth() + 1, d: n.getDate() }; };

  // ---------- 隨機測驗 ----------
  function newQuiz() {
    cur = DateData.randomDate();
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
    stats.record(ok);
    $("#quiz-judge").hidden = true;
    $("#quiz-next").hidden = false;
  }

  // ---------- 聽力練習 ----------
  function newListen(play) {
    const t = DateData.randomDate();
    const d = DateData.describe(t.y, t.m, t.d);
    // 只念「年月日」，不念星期
    listenQ = { t, kana: d.seiyo.segs.slice(0, 3).map((s) => s[1]).join(""), answered: false };
    $("#l-form").reset();
    $("#l-result").textContent = "";
    $("#listen-readings").hidden = true;
    $("#l-submit").disabled = false;
    $("#l-reveal").disabled = false;
    $("#l-next").disabled = true; // 答完或看答案後才能下一題，避免反覆聽時誤按
    if (play) say(listenQ.kana, false);
  }
  function finishListen() {
    listenQ.answered = true;
    $("#l-submit").disabled = true;
    $("#l-reveal").disabled = true;
    $("#l-next").disabled = false;
    renderReadings($("#listen-readings"), listenQ.t);
    $("#listen-readings").hidden = false;
  }
  function revealListen() {
    if (listenQ.answered) return;
    finishListen();
    $("#l-result").textContent = "答案：" + (DateData.describe(listenQ.t.y, listenQ.t.m, listenQ.t.d).digital);
  }
  function submitListen(e) {
    e.preventDefault();
    if (listenQ.answered) return;
    const y = Number($("#l-year").value), m = Number($("#l-month").value), d = Number($("#l-day").value);
    if (![y, m, d].every(Number.isInteger) || y < DateData.MIN_YEAR || y > DateData.MAX_YEAR || m < 1 || m > 12 || d < 1 || d > 31) {
      $("#l-result").textContent = "請輸入 1900～2100 的年、1～12 的月、1～31 的日。";
      return;
    }
    const ok = DateData.checkAnswer(listenQ.t, y, m, d);
    listenQ.answered = true;
    stats.record(ok);
    finishListen();
    $("#l-result").textContent = ok ? "✅ 正確！" : `❌ 不正確，答案是 ${DateData.describe(listenQ.t.y, listenQ.t.m, listenQ.t.d).digital}`;
  }

  // ---------- 模式切換 ----------
  function setMode(next) {
    mode = next;
    Speech.cancel();
    document.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-selected", b.dataset.mode === mode));
    ["free", "quiz", "listen"].forEach((m) => { $("#panel-" + m).hidden = m !== mode; });
    $("#stage").hidden = mode === "listen";
    if (mode === "free") setDate(cur || today());
    if (mode === "quiz") newQuiz();
    if (mode === "listen" && !listenQ) newListen(false);
  }

  // ---------- 速查表 ----------
  function buildTables() {
    const cell = (main, kana, romaji, special, zh) =>
      `<button type="button" class="cell${special ? " special" : ""}" data-speak="${kana}"><b>${main}</b><span class="kana" lang="ja">${kana}</span><span class="romaji">${romaji}</span>${zh ? `<span class="zh">${zh}</span>` : ""}</button>`;
    let s = "";
    for (let m = 1; m <= 12; m++) s += cell(m + "月", ...DateData.MONTHS[m], m === 4 || m === 7 || m === 9);
    $("#month-table").innerHTML = s;
    s = "";
    for (let d = 1; d <= 31; d++) s += cell(d + "日", ...DateData.dayReading(d), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 20, 24].includes(d));
    $("#day-table").innerHTML = s;
    $("#week-table").innerHTML = DateData.WEEKDAYS.map((w) => cell(w[0] + "曜日", w[1], w[2], false, "星期" + w[3])).join("");
    $("#vocab-table").innerHTML = DateData.VOCAB.map((v) => cell(v[0], v[1], v[2], false, v[3])).join("");
  }

  function init() {
    buildTables();
    $("#sel-month").innerHTML = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join("");

    LearnUI.initDisplay("date");
    LearnUI.bindPlayButtons();
    LearnUI.initDiagnostics();
    stats = LearnUI.createStats("date");

    document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
    ["#in-year", "#sel-month", "#sel-day"].forEach((id) => $(id).addEventListener("change", fromInputs));
    $("#btn-today").addEventListener("click", () => setDate(today()));
    $("#btn-random").addEventListener("click", () => setDate(DateData.randomDate()));

    $("#quiz-reveal").addEventListener("click", quizReveal);
    $("#quiz-right").addEventListener("click", () => quizJudge(true));
    $("#quiz-wrong").addEventListener("click", () => quizJudge(false));
    $("#quiz-next").addEventListener("click", newQuiz);

    $("#l-play").addEventListener("click", () => say(listenQ.kana, false));
    $("#l-slow").addEventListener("click", () => say(listenQ.kana, true));
    $("#l-next").addEventListener("click", () => newListen(true));
    $("#l-reveal").addEventListener("click", revealListen);
    $("#l-form").addEventListener("submit", submitListen);

    setMode("free");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
