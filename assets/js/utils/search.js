/**
 * 搜索引擎解析与搜索地址生成。
 */

import { getEngines } from "../store.js";

export function resolveEngine(engineId) {
  const engines = getEngines();
  return engines.find((engine) => engine.id === engineId) ?? engines[0] ?? null;
}

/**
 * 把查询词填入引擎地址模板。
 */
export function buildSearchUrl(engine, query) {
  if (!engine || !engine.urlTemplate) {
    return "";
  }
  const encoded = encodeURIComponent(String(query ?? ""));
  return engine.urlTemplate.includes("{query}")
    ? engine.urlTemplate.replaceAll("{query}", encoded)
    : engine.urlTemplate + encoded;
}
