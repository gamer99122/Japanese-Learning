// 全站共用：深色／淺色模式、首頁模組卡片
// 新增學習模組時，只需在 MODULES 加一筆（path 相對於首頁 index.html）
// 每次發佈新內容時手動更新這個日期（YYYY-MM-DD）
const SITE_UPDATED = "2026-12-05";

const MODULES = [
  { icon: "🕐", name: "時間學習", desc: "互動時鐘、整點與分鐘讀音、隨機測驗與聽力練習。", path: "modules/time/index.html" },
  { icon: "📅", name: "日期學習", desc: "年、月、日、星期與年號的讀法，含月曆、隨機測驗與聽力練習。", path: "modules/date/index.html" },
  { icon: "🔢", name: "數量詞學習", desc: "八種常見量詞的 1～10、疑問詞、音變與聽力練習。", path: "modules/counter/index.html" },
  { icon: "📝", name: "禮貌體文法筆記", desc: "ます型、な形容詞、い形容詞的規則與可展開的回想例句。", path: "modules/grammar/index.html" },
];

(() => {
  const root = document.documentElement;
  const saved = AppStorage.get("site", {}).theme;
  root.dataset.theme = saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("theme-toggle");
    const sync = () => { btn.textContent = root.dataset.theme === "dark" ? "☀️ 淺色" : "🌙 深色"; };
    btn.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      AppStorage.set("site", { ...AppStorage.get("site", {}), theme: root.dataset.theme });
      sync();
    });
    sync();

    const updated = document.getElementById("updated");
    if (updated) { updated.textContent = SITE_UPDATED; updated.dateTime = SITE_UPDATED; }

    const list = document.getElementById("module-list");
    if (list) {
      list.innerHTML = MODULES.map((m) => `
        <article class="card module-card">
          <div class="icon" aria-hidden="true">${m.icon}</div>
          <h2>${m.name}</h2>
          <p>${m.desc}</p>
          <a class="btn btn-primary" href="${m.path}">開始學習</a>
        </article>`).join("");
    }
  });
})();
