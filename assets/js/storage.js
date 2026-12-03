// 本機儲存服務：localStorage 封裝，所有鍵值加上前綴，各模組用自己的 key（例如 "time:stats"）
const AppStorage = (() => {
  const PREFIX = "jp-learning:";
  return {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; }
      catch { return false; } // 隱私模式或容量已滿
    },
    remove(key) {
      try { localStorage.removeItem(PREFIX + key); } catch { /* 忽略 */ }
    },
  };
})();
