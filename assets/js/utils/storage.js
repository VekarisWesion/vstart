/**
 * localStorage 读写封装。所有键统一加前缀，读取失败时回退到默认值。
 */

const STORAGE_PREFIX = "feiye:v1:";

export function readJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw);
  } catch (error) {
    console.error("[storage] 读取失败：", key, error);
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error("[storage] 写入失败：", key, error);
    return false;
  }
}
