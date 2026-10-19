/**
 * 关闭对话框时先播放退场动画，再真正调用 close()。
 */

const timers = new WeakMap();

export function openDialogAnimated(dialog) {
  if (!dialog) {
    return;
  }
  const timer = timers.get(dialog);
  if (timer) {
    window.clearTimeout(timer);
    timers.delete(dialog);
  }
  dialog.classList.remove("is-closing");
  if (!dialog.open) {
    dialog.showModal();
  }
}

export function closeDialogAnimated(dialog, duration = 200) {
  if (!dialog || !dialog.open || dialog.classList.contains("is-closing")) {
    return;
  }
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = reducedMotion ? 0 : duration;
  dialog.classList.add("is-closing");
  const timer = window.setTimeout(() => {
    timers.delete(dialog);
    dialog.close();
    dialog.classList.remove("is-closing");
  }, wait);
  timers.set(dialog, timer);
}
