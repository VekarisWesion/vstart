/**
 * 轻量提示条。支持一个可选操作，例如删除后的「撤销」。
 */

const TOAST_DURATION = 3200;
const EXIT_DURATION = 320;

let stack = null;

export function toast(message, options = {}) {
  const {
    tone = "default",
    actionLabel = "",
    onAction = null,
    duration = TOAST_DURATION,
  } = options;

  if (!stack) {
    stack = document.createElement("div");
    stack.className = "c-toast-stack";
    stack.setAttribute("popover", "manual");
    document.body.append(stack);
  }

  if (!stack.matches(":popover-open")) {
    stack.showPopover();
  }

  const element = document.createElement("div");
  element.className = `c-toast${tone === "error" ? " c-toast--error" : ""}`;
  element.setAttribute("role", tone === "error" ? "alert" : "status");

  const text = document.createElement("span");
  text.className = "c-toast__text";
  text.textContent = message;
  element.append(text);

  let timer = 0;

  const dismiss = () => {
    window.clearTimeout(timer);
    element.classList.remove("is-visible");
    window.setTimeout(() => {
      element.remove();
      if (stack && !stack.children.length && stack.matches(":popover-open")) {
        stack.hidePopover();
      }
    }, EXIT_DURATION);
  };

  if (actionLabel && typeof onAction === "function") {
    const action = document.createElement("button");
    action.type = "button";
    action.className = "c-toast__action";
    action.textContent = actionLabel;
    action.addEventListener(
      "click",
      () => {
        onAction();
        dismiss();
      },
      { once: true },
    );
    element.append(action);
  }

  stack.append(element);
  window.requestAnimationFrame(() => element.classList.add("is-visible"));
  timer = window.setTimeout(dismiss, duration);
}
