/**
 * 时钟、日期、农历与问候语。
 */

import { getSettings, subscribe } from "../store.js";
import {
  getDateLabel,
  getGreeting,
  getLunarLabel,
  getWeekday,
  pad2,
} from "../utils/format.js";

export function initClock() {
  const clock = document.querySelector("[data-clock]");
  const time = document.querySelector("[data-clock-time]");
  const seconds = document.querySelector("[data-clock-seconds]");
  const label = document.querySelector("[data-clock-label]");
  const greeting = document.querySelector("[data-greeting]");
  const date = document.querySelector("[data-date]");
  const weekday = document.querySelector("[data-weekday]");
  const lunarWrap = document.querySelector("[data-lunar-wrap]");
  const lunar = document.querySelector("[data-lunar]");

  if (!clock || !time || !seconds || !label || !greeting || !date || !weekday) {
    return;
  }

  let lastDateKey = "";
  let lastMinuteKey = "";
  let lastShowLunar = null;

  const renderDate = (now) => {
    const settings = getSettings();
    const lunarText = getLunarLabel(now);

    date.textContent = getDateLabel(now);
    weekday.textContent = getWeekday(now);

    if (lunarWrap && lunar) {
      const showLunar = settings.showLunar && Boolean(lunarText);
      lunarWrap.hidden = !showLunar;
      lunar.textContent = showLunar ? lunarText : "";
    }
  };

  const tick = () => {
    const now = new Date();
    const settings = getSettings();
    const hour = now.getHours();
    const minute = now.getMinutes();
    const name = settings.name.trim();

    time.textContent = `${pad2(hour)}:${pad2(minute)}`;
    seconds.textContent = pad2(now.getSeconds());
    clock.dateTime = now.toISOString();
    greeting.textContent = name ? `${getGreeting(hour)}，${name}` : getGreeting(hour);

    const minuteKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${hour}-${minute}`;
    if (minuteKey !== lastMinuteKey) {
      lastMinuteKey = minuteKey;
      label.textContent = `现在是 ${hour} 点 ${minute} 分`;
    }

    const dateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    if (dateKey !== lastDateKey || settings.showLunar !== lastShowLunar) {
      lastDateKey = dateKey;
      lastShowLunar = settings.showLunar;
      renderDate(now);
    }
  };

  tick();
  window.setInterval(tick, 1000);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      tick();
    }
  });

  subscribe("settings", tick);
}
