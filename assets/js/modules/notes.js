/**
 * 便笺：使用原生 Popover 获得点击外部关闭与 Esc 关闭，输入自动保存。
 */

import { getNote, setNote } from "../store.js";
import { toast } from "./toast.js";

const SAVE_DELAY = 400;
const STATUS_RESET_DELAY = 1800;
const CLEAR_CONFIRM_MS = 4000;

export function initNotes() {
  const panel = document.querySelector("#notes-panel");
  const input = document.querySelector("#note-input");
  const status = document.querySelector("#note-status");
  const clearButton = document.querySelector("#clear-note");
  const trigger = document.querySelector('[popovertarget="notes-panel"]');

  if (!panel || !input || !status || !clearButton) {
    return;
  }

  input.value = getNote();

  let saveTimer = 0;
  let statusTimer = 0;
  let clearTimer = 0;

  const setStatus = (message) => {
    status.textContent = message;
  };

  const save = () => {
    window.clearTimeout(saveTimer);
    saveTimer = 0;
    const saved = setNote(input.value);
    setStatus(saved ? "已保存" : "保存失败：存储空间不可用");
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => setStatus("仅保存在本机"), STATUS_RESET_DELAY);
  };

  const scheduleSave = () => {
    setStatus("正在保存……");
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(save, SAVE_DELAY);
  };

  const disarmClear = () => {
    window.clearTimeout(clearTimer);
    clearTimer = 0;
    clearButton.textContent = "清空";
    clearButton.classList.remove("is-armed");
  };

  input.addEventListener("input", scheduleSave);

  panel.addEventListener("toggle", (event) => {
    const open = event.newState === "open";
    trigger?.setAttribute("aria-expanded", String(open));

    if (open) {
      disarmClear();
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        window.setTimeout(() => input.focus(), 60);
      }
      return;
    }

    disarmClear();
    if (saveTimer) {
      save();
    }
  });

  clearButton.addEventListener("click", () => {
    if (clearButton.textContent !== "确认清空") {
      clearButton.textContent = "确认清空";
      clearButton.classList.add("is-armed");
      clearTimer = window.setTimeout(disarmClear, CLEAR_CONFIRM_MS);
      return;
    }

    window.clearTimeout(saveTimer);
    saveTimer = 0;
    input.value = "";
    setNote("");
    disarmClear();
    setStatus("已清空");
    input.focus();
    toast("便笺已清空");
  });

  window.addEventListener("pagehide", () => {
    if (saveTimer) {
      save();
    }
  });
}
