/**
 * 页面入口：按顺序初始化各模块，再触发入场动画。
 */

import { initClock } from "./modules/clock.js";
import { initNotes } from "./modules/notes.js";
import { initQuote } from "./modules/quote.js";
import { initScene } from "./modules/scene.js";
import { initSearch } from "./modules/search.js";
import { initSettings } from "./modules/settings.js";
import { initShortcuts } from "./modules/shortcuts.js";

function boot() {
  const initializers = [
    initScene,
    initClock,
    initQuote,
    initSearch,
    initShortcuts,
    initSettings,
    initNotes,
  ];

  initializers.forEach((initialize) => {
    try {
      initialize();
    } catch (error) {
      console.error(`[main] ${initialize.name} 初始化失败：`, error);
    }
  });

  document.documentElement.classList.add("is-ready");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
