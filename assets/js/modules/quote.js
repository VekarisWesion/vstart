/**
 * 每日金句：优先使用今日诗词接口的实时随机句，按本地日期缓存；
 * 接口不可用或尚未返回时使用从同一接口抓取的离线兜底快照。
 * 点击卡片用默认引擎搜索句子本身。
 */

import { QUOTE_API_URL } from "../data/defaults.js";
import { FALLBACK_QUOTES } from "../data/quote-fallback.js";
import {
  getDailyQuote,
  getSettings,
  saveDailyQuote,
  subscribe,
} from "../store.js";
import { getDateKey } from "../utils/format.js";
import { buildSearchUrl, resolveEngine } from "../utils/search.js";

const getFallbackQuote = (dateKey) => {
  if (!FALLBACK_QUOTES.length) {
    return null;
  }
  const now = new Date();
  const dayIndex = Math.floor(
    (now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000,
  );
  const index =
    ((dayIndex % FALLBACK_QUOTES.length) + FALLBACK_QUOTES.length) %
    FALLBACK_QUOTES.length;
  const item = FALLBACK_QUOTES[index];
  return {
    date: dateKey,
    content: item.content,
    origin: item.origin,
    author: item.author,
  };
};

export function initQuote() {
  const card = document.querySelector("[data-quote-card]");
  const text = document.querySelector("[data-quote-text]");
  const source = document.querySelector("[data-quote-source]");
  if (!card || !text || !source) {
    return;
  }

  let current = null;
  let loadedDate = "";
  let lastAttempt = "";
  let fetching = false;

  const syncVisibility = () => {
    card.hidden = !getSettings().showQuote || !current;
  };

  const render = (quote) => {
    current = quote;
    loadedDate = quote.date;
    const origin = quote.origin.replace(/^《/, "").replace(/》$/, "");
    text.textContent = quote.content;
    source.textContent = quote.author ? `《${origin}》 · ${quote.author}` : `《${origin}》`;

    card.classList.remove("is-visible");
    syncVisibility();
    if (!card.hidden) {
      window.requestAnimationFrame(() => card.classList.add("is-visible"));
    }
  };

  const fetchQuote = async () => {
    if (fetching) {
      return;
    }
    fetching = true;
    lastAttempt = getDateKey();

    try {
      const response = await fetch(QUOTE_API_URL, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      const quote = {
        date: getDateKey(),
        content: String(data.content ?? "").trim(),
        origin: String(data.origin ?? "").trim(),
        author: String(data.author ?? "").trim(),
      };
      if (!quote.content || !quote.origin) {
        throw new Error("接口返回的数据不完整");
      }
      const saved = saveDailyQuote(quote);
      if (!saved) {
        throw new Error("金句数据未通过校验");
      }
      render(saved);
    } catch (error) {
      console.warn("[quote] 今日金句获取失败，保留离线快照：", error);
    } finally {
      fetching = false;
    }
  };

  const ensureQuote = () => {
    const today = getDateKey();
    if (today === loadedDate) {
      return;
    }

    const cached = getDailyQuote();
    if (cached && cached.date === today) {
      render(cached);
      return;
    }

    const fallback = getFallbackQuote(today);
    if (fallback) {
      render(fallback);
    }
    if (lastAttempt === today) {
      return;
    }
    fetchQuote();
  };

  card.addEventListener("click", () => {
    if (!current) {
      return;
    }
    const engine = resolveEngine(getSettings().engine);
    const url = buildSearchUrl(engine, current.content);
    if (url) {
      window.location.assign(url);
    }
  });

  subscribe("settings", syncVisibility);
  window.setInterval(ensureQuote, 60_000);
  ensureQuote();
}
