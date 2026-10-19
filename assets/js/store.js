/**
 * 应用状态：设置、捷径、便笺、搜索引擎与每日金句。
 * 界面模块只通过这里读写数据。
 */

import {
  DEFAULT_SETTINGS,
  DEFAULT_SHORTCUTS,
  ENGINES,
  LEGACY_DEFAULT_SHORTCUT_IDS,
  SCENES,
  STORAGE_KEYS,
} from "./data/defaults.js";
import {
  hueFromString,
  normalizeEngineTemplate,
  normalizeUrl,
  shortcutLetter,
} from "./utils/format.js";
import { readJSON, writeJSON } from "./utils/storage.js";

const listeners = new Map();

const customEngines = sanitizeEngines(readJSON(STORAGE_KEYS.engines, []));
const settings = sanitizeSettings(readJSON(STORAGE_KEYS.settings, {}));
const storedShortcuts = readJSON(STORAGE_KEYS.shortcuts, DEFAULT_SHORTCUTS);
const migratedShortcuts = migrateLegacyShortcuts(storedShortcuts);
if (Array.isArray(storedShortcuts) && migratedShortcuts.length !== storedShortcuts.length) {
  writeJSON(STORAGE_KEYS.shortcuts, migratedShortcuts);
}
let shortcuts = sanitizeShortcuts(migratedShortcuts);
let note = sanitizeNote(readJSON(STORAGE_KEYS.note, ""));
let quote = sanitizeQuote(readJSON(STORAGE_KEYS.quote, null));

export function getSettings() {
  return settings;
}

export function getShortcuts() {
  return shortcuts;
}

export function getNote() {
  return note;
}

export function getEngines() {
  return [...ENGINES, ...customEngines];
}

export function getDailyQuote() {
  return quote;
}

export function patchSettings(patch) {
  const next = sanitizeSettings({ ...settings, ...patch });
  Object.assign(settings, next);
  writeJSON(STORAGE_KEYS.settings, settings);
  emit("settings");
  return settings;
}

export function resetSettings() {
  return patchSettings({ ...DEFAULT_SETTINGS });
}

export function setShortcuts(next) {
  shortcuts = sanitizeShortcuts(next);
  writeJSON(STORAGE_KEYS.shortcuts, shortcuts);
  emit("shortcuts");
  return shortcuts;
}

export function setNote(value) {
  note = sanitizeNote(value);
  return writeJSON(STORAGE_KEYS.note, note);
}

export function saveDailyQuote(value) {
  const next = sanitizeQuote(value);
  if (!next) {
    return null;
  }
  quote = next;
  writeJSON(STORAGE_KEYS.quote, quote);
  return quote;
}

/**
 * 添加自定义搜索引擎。地址需要保留 {query} 占位符。
 */
export function addEngine({ name, urlTemplate }) {
  const cleanName = String(name ?? "").trim().slice(0, 20);
  const template = normalizeEngineTemplate(urlTemplate);
  if (!cleanName || !template || customEngines.length >= 12) {
    return null;
  }

  const engine = {
    id: `custom-${createId()}`,
    name: cleanName,
    mark: shortcutLetter(cleanName),
    urlTemplate: template,
  };
  customEngines.push(engine);
  writeJSON(STORAGE_KEYS.engines, customEngines);
  emit("engines");
  return engine;
}

/**
 * 订阅某一类状态变化，返回取消订阅的函数。
 */
export function subscribe(event, handler) {
  if (!listeners.has(event)) {
    listeners.set(event, new Set());
  }
  listeners.get(event).add(handler);
  return () => listeners.get(event)?.delete(handler);
}

function emit(event) {
  listeners.get(event)?.forEach((handler) => {
    try {
      handler();
    } catch (error) {
      console.error("[store] 订阅回调出错：", event, error);
    }
  });
}

function sanitizeSettings(raw) {
  const next = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== "object") {
    return next;
  }

  if (typeof raw.name === "string") {
    next.name = raw.name.slice(0, 20);
  }
  if (getEngines().some((engine) => engine.id === raw.engine)) {
    next.engine = raw.engine;
  }
  if (SCENES.some((scene) => scene.id === raw.scene)) {
    next.scene = raw.scene;
  }
  if (typeof raw.customImage === "string") {
    next.customImage = normalizeUrl(raw.customImage);
  }
  next.showLunar = raw.showLunar !== false;
  next.showQuote = raw.showQuote !== false;

  if (next.scene === "custom" && !next.customImage) {
    next.scene = "auto";
  }
  return next;
}

function migrateLegacyShortcuts(raw) {
  if (!Array.isArray(raw)) {
    return DEFAULT_SHORTCUTS;
  }
  const legacyIds = new Set(LEGACY_DEFAULT_SHORTCUT_IDS);
  return raw.filter((item) => !legacyIds.has(item?.id));
}

function sanitizeShortcuts(raw) {
  const source = Array.isArray(raw) ? raw.slice(0, 24) : [];
  const seen = new Set();
  const next = [];

  source.forEach((item, index) => {
    if (!item || typeof item !== "object") {
      return;
    }
    const title = String(item.title ?? "").trim().slice(0, 16);
    const url = normalizeUrl(item.url);
    if (!title || !url) {
      return;
    }
    let id = typeof item.id === "string" && item.id ? item.id : `shortcut-${index}`;
    while (seen.has(id)) {
      id = `${id}-${index}`;
    }
    seen.add(id);
    const hue = Number.isFinite(item.hue) ? ((item.hue % 360) + 360) % 360 : hueFromString(title);
    const icon = typeof item.icon === "string" ? normalizeUrl(item.icon) : "";
    next.push({ id, title, url, hue, icon });
  });

  return next;
}

function sanitizeEngines(raw) {
  const source = Array.isArray(raw) ? raw.slice(0, 12) : [];
  const seen = new Set(ENGINES.map((engine) => engine.id));
  const next = [];

  source.forEach((item, index) => {
    if (!item || typeof item !== "object") {
      return;
    }
    const name = String(item.name ?? "").trim().slice(0, 20);
    const urlTemplate = normalizeEngineTemplate(item.urlTemplate ?? item.searchUrl ?? "");
    if (!name || !urlTemplate) {
      return;
    }

    let id = typeof item.id === "string" && item.id ? item.id : `custom-${index}`;
    if (!id.startsWith("custom-")) {
      id = `custom-${id}`;
    }
    while (seen.has(id)) {
      id = `${id}-${index}`;
    }
    seen.add(id);
    next.push({ id, name, mark: shortcutLetter(name), urlTemplate });
  });

  return next;
}

function sanitizeQuote(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const date = String(raw.date ?? "");
  const content = String(raw.content ?? "").trim();
  const origin = String(raw.origin ?? "").trim();
  const author = String(raw.author ?? "").trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !content || !origin) {
    return null;
  }
  return {
    date,
    content: content.slice(0, 300),
    origin: origin.slice(0, 120),
    author: author.slice(0, 60),
  };
}

function sanitizeNote(value) {
  return String(value ?? "").slice(0, 5000);
}

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
