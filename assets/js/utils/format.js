/**
 * 与界面无关的格式化与校验工具。
 */

const WEEKDAYS = Object.freeze([
  "星期日",
  "星期一",
  "星期二",
  "星期三",
  "星期四",
  "星期五",
  "星期六",
]);

const LUNAR_DAYS = Object.freeze([
  "初一",
  "初二",
  "初三",
  "初四",
  "初五",
  "初六",
  "初七",
  "初八",
  "初九",
  "初十",
  "十一",
  "十二",
  "十三",
  "十四",
  "十五",
  "十六",
  "十七",
  "十八",
  "十九",
  "二十",
  "廿一",
  "廿二",
  "廿三",
  "廿四",
  "廿五",
  "廿六",
  "廿七",
  "廿八",
  "廿九",
  "三十",
]);

let lunarFormatter = null;

export function pad2(value) {
  return String(value).padStart(2, "0");
}

export function getGreeting(hour) {
  if (hour < 5) {
    return "夜深了";
  }
  if (hour < 8) {
    return "早上好";
  }
  if (hour < 11) {
    return "上午好";
  }
  if (hour < 13) {
    return "中午好";
  }
  if (hour < 17) {
    return "下午好";
  }
  if (hour < 19) {
    return "傍晚好";
  }
  return "晚上好";
}

export function getDateLabel(date) {
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function getWeekday(date) {
  return WEEKDAYS[date.getDay()];
}

/**
 * 本地日期键，用于每日金句的缓存与跨天判断。
 */
export function getDateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * 借助 Intl 的中国农历历法取得月份，再把数字日期转成汉字。
 * 浏览器不支持时返回空字符串，界面会自动隐藏农历。
 */
export function getLunarLabel(date) {
  try {
    lunarFormatter ??= new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
      month: "long",
      day: "numeric",
    });
    const parts = lunarFormatter.formatToParts(date);
    const month = parts.find((part) => part.type === "month")?.value ?? "";
    const dayValue = parts.find((part) => part.type === "day")?.value ?? "";
    const day = Number.parseInt(dayValue, 10);
    if (!month || !Number.isInteger(day) || day < 1 || day > 30) {
      return "";
    }
    return `${month}${LUNAR_DAYS[day - 1]}`;
  } catch (error) {
    console.error("[format] 农历格式化失败：", error);
    return "";
  }
}

export function shortcutLetter(title) {
  const first = Array.from(String(title).trim())[0] ?? "?";
  return first.toUpperCase();
}

export function hueFromString(value) {
  let hash = 0;
  for (const char of String(value)) {
    hash = (hash * 31 + char.codePointAt(0)) % 360;
  }
  return hash;
}

/**
 * 补全并校验 http(s) 网址；非法输入返回空字符串。
 */
export function normalizeUrl(value) {
  const raw = String(value ?? "").trim();
  if (!raw) {
    return "";
  }
  let candidate = raw;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    if (raw.includes("@")) {
      return "";
    }
    const isLocal = /^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?([/?#].*)?$/i.test(raw);
    const looksLikeDomain = /\.[\p{L}][\p{L}\p{N}-]*/u.test(raw);
    if (!isLocal && !looksLikeDomain) {
      return "";
    }
    candidate = `${isLocal ? "http" : "https"}://${raw}`;
  }
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "";
    }
    return url.href;
  } catch (error) {
    return "";
  }
}

/**
 * 判断输入是否更像网址而不是搜索词。
 */
export function isUrlLike(value) {
  const raw = String(value ?? "").trim();
  if (!raw || /\s/.test(raw)) {
    return false;
  }
  if (/^https?:\/\//i.test(raw)) {
    return true;
  }
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?([/?#].*)?$/i.test(raw)) {
    return true;
  }
  if (/^[^@\s]+@[^@\s]+$/.test(raw)) {
    return false;
  }
  return /^[^\s/?#]+\.[^\s/?#]{2,}([/?#].*)?$/i.test(raw);
}

/**
 * 从网站根目录取 favicon.ico。
 */
export function getFaviconUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    return `${parsed.origin}/favicon.ico`;
  } catch (error) {
    return "";
  }
}

/**
 * 校验并整理自定义搜索引擎地址，保留 {query} 占位符。
 */
export function normalizeEngineTemplate(value) {
  const raw = String(value ?? "").trim();
  if (!raw || !raw.includes("{query}")) {
    return "";
  }

  const marker = "VSTARTQUERYPLACEHOLDER";
  const candidate = raw.replaceAll("{query}", marker);
  const isLocal = /^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?([/?#].*)?$/i.test(raw);
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)
    ? candidate
    : `${isLocal ? "http" : "https"}://${candidate}`;

  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "";
    }
    if (!url.href.includes(marker)) {
      return "";
    }
    return url.href.replaceAll(marker, "{query}");
  } catch (error) {
    return "";
  }
}

