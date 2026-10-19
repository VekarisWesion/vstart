/**
 * 背景场景：跟随时刻自动切换，或固定某个场景与自定义图片。
 */

import { THEME_COLORS } from "../data/defaults.js";
import { getSettings, subscribe } from "../store.js";

const meta = document.querySelector('meta[name="theme-color"]');

export function initScene() {
  applyScene();
  subscribe("settings", applyScene);

  window.setInterval(() => {
    if (getSettings().scene === "auto") {
      applyScene();
    }
  }, 60_000);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && getSettings().scene === "auto") {
      applyScene();
    }
  });
}

function applyScene() {
  const settings = getSettings();
  const scene = resolveScene(settings);
  document.documentElement.dataset.scene = scene;
  applyPhoto(settings.customImage, scene);

  if (meta) {
    meta.setAttribute("content", THEME_COLORS[scene] ?? THEME_COLORS.day);
  }
}

function resolveScene(settings) {
  if (settings.scene === "auto") {
    return getAutoScene(new Date());
  }
  if (settings.scene === "custom" && !settings.customImage) {
    return getAutoScene(new Date());
  }
  return settings.scene;
}

function getAutoScene(date) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 8) {
    return "dawn";
  }
  if (hour >= 8 && hour < 16) {
    return "day";
  }
  if (hour >= 16 && hour < 19) {
    return "dusk";
  }
  return "night";
}

function applyPhoto(url, scene) {
  const root = document.documentElement;
  if (scene === "custom" && url) {
    const safeUrl = url.replace(/["\\\n\r]/g, "");
    root.style.setProperty("--scene-photo", `url("${safeUrl}")`);
    return;
  }
  root.style.removeProperty("--scene-photo");
}
