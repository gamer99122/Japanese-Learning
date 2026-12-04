(() => {
  const $ = (selector) => document.querySelector(selector);
  let stats;
  let quiz = null;
  let listen = null;

  function reading(item) {
    return { segs: item.segs, romaji: item.romaji, zh: item.zh };
  }
  function showReading(target, item) {
    LearnUI.renderReadings($(target), [["讀法", reading(item)]]);
  }
  function options() {
    const groups = CounterData.groups.map((g) => `<option value="${g.id}">${g.title}｜${g.use}</option>`).join("");
    $("#sel-counter").innerHTML = groups;
    $("#l-counter").innerHTML = `<option value="">請選擇</option>${groups}`;
    $("#sel-number").innerHTML = Array.from({ length: 11 }, (_, i) => `<option value="${i + 1}">${i === 10 ? "幾？" : i + 1}</option>`).join("");
    $("#l-number").innerHTML = `<option value="">請選擇</option>${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join("")}`;
  }
  function showFree() {
    showReading("#free-reading", CounterData.entry($("#sel-counter").value, Number($("#sel-number").value)));
  }
  function newQuiz() {
    quiz = CounterData.random();
    $("#quiz-prompt").textContent = quiz.ja;
    $("#quiz-hint").textContent = quiz.zh;
    $("#quiz-reading").hidden = true;
    $("#quiz-reveal").hidden = false;
    $("#quiz-judge").hidden = true;
    $("#quiz-next").hidden = true;
  }
  function revealQuiz() {
    showReading("#quiz-reading", quiz);
    $("#quiz-reading").hidden = false;
    $("#quiz-reveal").hidden = true;
    $("#quiz-judge").hidden = false;
  }
  function judgeQuiz(ok) {
    stats.record(ok);
    $("#quiz-judge").hidden = true;
    $("#quiz-next").hidden = false;
  }
  function newListen(play) {
    listen = CounterData.random();
    $("#l-form").reset();
    $("#l-result").textContent = "";
    $("#listen-reading").hidden = true;
    $("#l-submit").disabled = false;
    $("#l-reveal").disabled = false;
    $("#l-next").disabled = true;
    if (play) LearnUI.say(listen.kana, false);
  }
  function finishListen(message) {
    $("#l-result").textContent = message;
    $("#l-submit").disabled = true;
    $("#l-reveal").disabled = true;
    $("#l-next").disabled = false;
    showReading("#listen-reading", listen);
    $("#listen-reading").hidden = false;
  }
  function submitListen(event) {
    event.preventDefault();
    const ok = $("#l-counter").value === listen.id && Number($("#l-number").value) === listen.number;
    stats.record(ok);
    finishListen(ok ? "✅ 正確！" : `❌ 不正確，答案是 ${listen.ja}（${listen.kana}）。`);
  }
  function buildReference() {
    $("#counter-reference").innerHTML = CounterData.groups.map((group) => {
      const items = Array.from({ length: 11 }, (_, i) => CounterData.entry(group.id, i + 1));
      return `<details><summary>${group.title}｜${group.use}</summary><p class="counter-use">${group.use}；疑問詞：${group.question}（${items[10].kana}）</p>
        <ol class="counter-list">${items.map((item) => `<li><button type="button" class="cell" data-speak="${item.kana}" aria-label="播放 ${item.ja}，${item.kana}"><b lang="ja">${item.ja}</b><span class="kana" lang="ja">${item.kana}</span><span class="romaji">${item.romaji}</span><span class="zh">${item.zh}</span></button></li>`).join("")}</ol></details>`;
    }).join("");
  }
  function setMode(mode) {
    Speech.cancel();
    document.querySelectorAll("[data-mode]").forEach((button) => button.setAttribute("aria-pressed", button.dataset.mode === mode));
    for (const name of ["free", "quiz", "listen"]) $("#panel-" + name).hidden = name !== mode;
    if (mode === "quiz") newQuiz();
    if (mode === "listen" && !listen) newListen(false);
  }
  function init() {
    options();
    buildReference();
    LearnUI.initDisplay("counter");
    LearnUI.bindPlayButtons();
    LearnUI.initDiagnostics();
    stats = LearnUI.createStats("counter");
    $("#sel-counter").addEventListener("change", showFree);
    $("#sel-number").addEventListener("change", showFree);
    $("#btn-random").addEventListener("click", () => {
      const item = CounterData.random();
      $("#sel-counter").value = item.id;
      $("#sel-number").value = item.number;
      showFree();
    });
    $("#quiz-reveal").addEventListener("click", revealQuiz);
    $("#quiz-right").addEventListener("click", () => judgeQuiz(true));
    $("#quiz-wrong").addEventListener("click", () => judgeQuiz(false));
    $("#quiz-next").addEventListener("click", newQuiz);
    $("#l-play").addEventListener("click", () => LearnUI.say(listen.kana, false));
    $("#l-slow").addEventListener("click", () => LearnUI.say(listen.kana, true));
    $("#l-form").addEventListener("submit", submitListen);
    $("#l-reveal").addEventListener("click", () => finishListen(`答案：${listen.ja}（${listen.kana}）。`));
    $("#l-next").addEventListener("click", () => newListen(true));
    document.querySelectorAll("[data-mode]").forEach((button) => button.addEventListener("click", () => setMode(button.dataset.mode)));
    showFree();
    setMode("free");
  }
  document.addEventListener("DOMContentLoaded", init);
})();
