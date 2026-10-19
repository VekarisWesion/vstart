/**
 * 站点默认数据。所有用户可改的内容都从这里取初值。
 */

export const STORAGE_KEYS = Object.freeze({
  settings: "settings",
  shortcuts: "shortcuts",
  note: "note",
  quote: "quote",
  engines: "engines",
});

export const QUOTE_API_URL = "https://v1.jinrishici.com/all.json";

export const ENGINES = Object.freeze([
  Object.freeze({
    id: "bing",
    name: "必应",
    mark: "B",
    urlTemplate: "https://www.bing.com/search?q={query}",
  }),
  Object.freeze({
    id: "google",
    name: "Google",
    mark: "G",
    urlTemplate: "https://www.google.com/search?q={query}",
  }),
  Object.freeze({
    id: "baidu",
    name: "百度",
    mark: "百",
    urlTemplate: "https://www.baidu.com/s?wd={query}",
  }),
  Object.freeze({
    id: "duckduckgo",
    name: "DuckDuckGo",
    mark: "D",
    urlTemplate: "https://duckduckgo.com/?q={query}",
  }),
]);

export const SCENES = Object.freeze([
  Object.freeze({ id: "auto", name: "跟随时刻" }),
  Object.freeze({ id: "dawn", name: "晨雾" }),
  Object.freeze({ id: "day", name: "晴昼" }),
  Object.freeze({ id: "dusk", name: "暮色" }),
  Object.freeze({ id: "night", name: "夜航" }),
  Object.freeze({ id: "custom", name: "自定义图片" }),
]);

export const THEME_COLORS = Object.freeze({
  dawn: "#f4ede7",
  day: "#eff5f4",
  dusk: "#f6ece4",
  night: "#171b24",
  custom: "#141821",
});

export const DEFAULT_SETTINGS = Object.freeze({
  name: "",
  engine: "bing",
  scene: "auto",
  customImage: "",
  showLunar: true,
  showQuote: true,
});

/**
 * 新的默认状态不包含任何捷径，只保留面板里的「添加」按钮。
 */
export const DEFAULT_SHORTCUTS = Object.freeze([]);

/**
 * 旧版本曾内置这些捷径；首次升级时清空，避免旧数据继续出现。
 */
export const LEGACY_DEFAULT_SHORTCUT_IDS = Object.freeze([
  "github",
  "bilibili",
  "zhihu",
  "weibo",
  "douban",
  "sspai",
  "juejin",
  "mail",
]);
