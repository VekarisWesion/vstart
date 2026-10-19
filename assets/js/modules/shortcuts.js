/**
 * 网站捷径：渲染、增删改、删除撤销、favicon 与右键菜单位置。
 */

import { getShortcuts, setShortcuts, subscribe } from "../store.js";
import { closeDialogAnimated, openDialogAnimated } from "../utils/dialog.js";
import {
  getFaviconUrl,
  hueFromString,
  normalizeUrl,
  shortcutLetter,
} from "../utils/format.js";
import { toast } from "./toast.js";

const MORE_ICON =
  '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>';
const PLUS_ICON =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>';

export function initShortcuts() {
  const list = document.querySelector("[data-shortcut-list]");
  const dock = document.querySelector("[data-dock]");
  const panel = document.querySelector("[data-dock-panel]");
  const toggle = document.querySelector("[data-dock-toggle]");
  const dialog = document.querySelector("#shortcut-dialog");
  const form = document.querySelector("#shortcut-form");

  if (!list || !dock || !panel || !toggle || !dialog || !form) {
    return;
  }

  const titleInput = dialog.querySelector("#shortcut-title");
  const urlInput = dialog.querySelector("#shortcut-url");
  const iconInput = dialog.querySelector("#shortcut-icon");
  const autoIconButton = dialog.querySelector("[data-use-favicon]");
  const errorBox = dialog.querySelector("#shortcut-error");
  const heading = dialog.querySelector("#shortcut-dialog-title");

  let activeMenu = null;
  let activeTrigger = null;
  let editingId = null;
  let pinned = false;
  let hovering = false;

  const footer = document.querySelector(".c-footer");

  const updateFooterOverlap = () => {
    if (!footer) {
      return;
    }
    const expanded = pinned || hovering;
    if (!expanded) {
      document.body.classList.remove("is-dock-overlap");
      return;
    }
    const panelRect = panel.getBoundingClientRect();
    const footerRect = footer.getBoundingClientRect();
    document.body.classList.toggle(
      "is-dock-overlap",
      panelRect.bottom + 6 > footerRect.top,
    );
  };

  const syncDockExpanded = () => {
    const expanded = pinned || hovering;
    toggle.setAttribute("aria-expanded", String(expanded));
    updateFooterOverlap();
  };

  const updatePanelLimit = () => {
    const firstItem = list.querySelector(".c-shortcut");
    if (!firstItem || !firstItem.getClientRects().length) {
      return;
    }
    const itemHeight = firstItem.getBoundingClientRect().height;
    const rowGap = Number.parseFloat(getComputedStyle(list).rowGap) || 0;
    const paddingTop = Number.parseFloat(getComputedStyle(panel).paddingBlockStart) || 0;
    const twoRows = paddingTop + itemHeight * 2 + rowGap + 2;
    const toggleRect = toggle.getBoundingClientRect();
    const available = window.innerHeight - toggleRect.bottom - 10;
    if (available <= 0) {
      return;
    }
    panel.style.maxBlockSize = `${Math.min(twoRows, available)}px`;
    updateFooterOverlap();
  };

  const attachIcon = (iconElement, item) => {
    const candidates = [];
    if (item.icon) {
      candidates.push(item.icon);
    }
    const favicon = getFaviconUrl(item.url);
    if (favicon && !candidates.includes(favicon)) {
      candidates.push(favicon);
    }
    if (!candidates.length) {
      return;
    }

    const image = document.createElement("img");
    image.className = "c-shortcut__favicon";
    image.alt = "";
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";

    let index = 0;
    const loadNext = () => {
      if (index >= candidates.length) {
        image.remove();
        return;
      }
      image.src = candidates[index];
      index += 1;
    };

    image.addEventListener("load", () => iconElement.classList.add("has-favicon"));
    image.addEventListener("error", loadNext);
    iconElement.append(image);
    loadNext();
  };

  const buildShortcut = (item) => {
    const wrapper = document.createElement("li");
    wrapper.className = "c-shortcut";
    wrapper.dataset.id = item.id;

    const link = document.createElement("a");
    link.className = "c-shortcut__link";
    link.href = item.url;
    link.title = item.title;
    link.style.setProperty("--link-tint", `oklch(68% 0.13 ${item.hue})`);

    const icon = document.createElement("span");
    icon.className = "c-shortcut__icon";
    icon.setAttribute("aria-hidden", "true");

    const letter = document.createElement("span");
    letter.className = "c-shortcut__letter";
    letter.textContent = shortcutLetter(item.title);
    icon.append(letter);
    attachIcon(icon, item);

    const label = document.createElement("span");
    label.className = "c-shortcut__label";
    label.textContent = item.title;

    const more = document.createElement("button");
    more.type = "button";
    more.className = "c-shortcut__more";
    more.dataset.action = "menu";
    more.dataset.id = item.id;
    more.setAttribute("aria-label", `管理 ${item.title}`);
    more.setAttribute("aria-haspopup", "menu");
    more.setAttribute("aria-expanded", "false");
    more.innerHTML = MORE_ICON;

    const menu = document.createElement("div");
    menu.className = "c-menu";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", `${item.title} 操作`);
    menu.setAttribute("popover", "manual");
    menu.append(
      buildMenuItem("编辑", "edit", item.id),
      buildMenuItem("删除", "delete", item.id, true),
    );

    link.append(icon, label);
    wrapper.append(link, more, menu);
    return wrapper;
  };

  const buildMenuItem = (text, action, id, danger = false) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `c-menu__item${danger ? " c-menu__item--danger" : ""}`;
    button.setAttribute("role", "menuitem");
    button.dataset.action = action;
    button.dataset.id = id;
    button.textContent = text;
    return button;
  };

  const buildAddTile = () => {
    const wrapper = document.createElement("li");
    wrapper.className = "c-shortcut";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "c-shortcut__add";
    button.dataset.action = "add";
    button.setAttribute("aria-label", "添加快捷方式");

    const icon = document.createElement("span");
    icon.className = "c-shortcut__add-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = PLUS_ICON;

    const label = document.createElement("span");
    label.className = "c-shortcut__add-label";
    label.textContent = "添加";

    button.append(icon, label);
    wrapper.append(button);
    return wrapper;
  };

  const closeMenu = () => {
    if (!activeMenu) {
      return;
    }
    const menuToHide = activeMenu;
    activeMenu.classList.remove("is-open");
    activeTrigger?.setAttribute("aria-expanded", "false");
    activeMenu = null;
    activeTrigger = null;
    window.setTimeout(() => {
      if (!menuToHide.classList.contains("is-open") && menuToHide.matches(":popover-open")) {
        menuToHide.hidePopover();
      }
    }, 180);
  };

  const render = () => {
    closeMenu();
    const items = getShortcuts();
    const fragment = document.createDocumentFragment();
    items.forEach((item) => fragment.append(buildShortcut(item)));
    fragment.append(buildAddTile());
    list.replaceChildren(fragment);
    window.requestAnimationFrame(updatePanelLimit);
  };

  const toggleMenu = (menuTrigger) => {
    const wrapper = menuTrigger.closest(".c-shortcut");
    const menu = wrapper?.querySelector(".c-menu");
    if (!wrapper || !menu) {
      return;
    }

    const wasOpen = menu.classList.contains("is-open");
    closeMenu();
    if (wasOpen) {
      return;
    }

    if (!menu.matches(":popover-open")) {
      menu.showPopover();
    }
    menu.classList.add("is-open");
    menuTrigger.setAttribute("aria-expanded", "true");
    activeMenu = menu;
    activeTrigger = menuTrigger;

    const triggerRect = menuTrigger.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const margin = 12;
    const viewportWidth = document.documentElement.clientWidth;
    const desiredLeft = triggerRect.left + triggerRect.width / 2 - menuRect.width / 2;
    const left = Math.min(
      Math.max(desiredLeft, margin),
      Math.max(margin, viewportWidth - margin - menuRect.width),
    );

    const viewportHeight = document.documentElement.clientHeight;
    const openBelow = triggerRect.bottom + menuRect.height + margin <= viewportHeight;
    const top = openBelow
      ? triggerRect.bottom + 6
      : Math.max(margin, triggerRect.top - menuRect.height - 6);
    menu.classList.toggle("is-above", !openBelow);

    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;

    window.requestAnimationFrame(() => {
      if (activeMenu === menu) {
        menu.querySelector('[role="menuitem"]')?.focus();
      }
    });
  };

  const removeShortcut = (id) => {
    const items = getShortcuts();
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) {
      return;
    }

    const removed = items[index];
    setShortcuts(items.filter((item) => item.id !== id));

    toast(`已删除「${removed.title}」`, {
      actionLabel: "撤销",
      duration: 5000,
      onAction: () => {
        const next = getShortcuts().slice();
        next.splice(Math.min(index, next.length), 0, removed);
        setShortcuts(next);
      },
    });
  };

  const clearError = () => {
    errorBox.hidden = true;
    errorBox.textContent = "";
    [titleInput, urlInput, iconInput].forEach((input) => {
      input.removeAttribute("aria-invalid");
    });
  };

  const showError = (message, field) => {
    errorBox.textContent = message;
    errorBox.hidden = false;
    field.setAttribute("aria-invalid", "true");
    field.focus();
  };

  const openDialog = (id = null) => {
    const item = id ? getShortcuts().find((entry) => entry.id === id) : null;
    editingId = item?.id ?? null;
    heading.textContent = item ? "编辑快捷方式" : "添加快捷方式";
    titleInput.value = item?.title ?? "";
    urlInput.value = item?.url ?? "";
    iconInput.value = item?.icon ?? "";
    clearError();

    openDialogAnimated(dialog);
    titleInput.focus();
    titleInput.select();
  };

  const createId = () => {
    if (typeof window.crypto?.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `shortcut-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  };

  const setHovering = (value) => {
    hovering = value;
    dock.classList.toggle("is-hovering", hovering);
    syncDockExpanded();
  };

  toggle.addEventListener("click", () => {
    pinned = !pinned;
    dock.classList.toggle("is-open", pinned);
    syncDockExpanded();
    if (!pinned) {
      closeMenu();
      return;
    }
    updatePanelLimit();
    panel.scrollTop = 0;
  });

  toggle.addEventListener("pointerenter", () => {
    setHovering(true);
    updatePanelLimit();
    panel.scrollTop = 0;
  });

  toggle.addEventListener("pointerleave", (event) => {
    if (event.relatedTarget instanceof Node && panel.contains(event.relatedTarget)) {
      return;
    }
    if (window.matchMedia("(hover: hover)").matches) {
      pinned = false;
      dock.classList.remove("is-open");
    }
    setHovering(false);
    if (!pinned) {
      closeMenu();
    }
  });

  panel.addEventListener("pointerenter", () => {
    setHovering(true);
  });

  panel.addEventListener("pointerleave", (event) => {
    if (event.relatedTarget instanceof Node && toggle.contains(event.relatedTarget)) {
      return;
    }
    if (window.matchMedia("(hover: hover)").matches) {
      pinned = false;
      dock.classList.remove("is-open");
    }
    setHovering(false);
    if (!pinned) {
      closeMenu();
    }
  });

  document.addEventListener("click", (event) => {
    if (!pinned || !(event.target instanceof Node)) {
      return;
    }
    if (!toggle.contains(event.target) && !panel.contains(event.target)) {
      pinned = false;
      dock.classList.remove("is-open");
      setHovering(false);
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || activeMenu || !pinned) {
      return;
    }
    event.preventDefault();
    pinned = false;
    dock.classList.remove("is-open");
    setHovering(false);
    toggle.focus();
  });

  list.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    const actionElement = target.closest("[data-action]");
    if (!actionElement || !list.contains(actionElement)) {
      return;
    }

    const action = actionElement.dataset.action;
    if (action === "add") {
      closeMenu();
      openDialog();
      return;
    }
    if (action === "menu") {
      event.preventDefault();
      toggleMenu(actionElement);
      return;
    }
    if (action === "edit" || action === "delete") {
      const id = actionElement.dataset.id;
      closeMenu();
      if (action === "edit") {
        openDialog(id);
      } else if (id) {
        removeShortcut(id);
      }
    }
  });

  document.addEventListener("click", (event) => {
    if (!activeMenu || !(event.target instanceof Node)) {
      return;
    }
    if (!activeMenu.contains(event.target) && !activeTrigger?.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener("focusin", (event) => {
    if (!activeMenu || !(event.target instanceof Node)) {
      return;
    }
    if (!activeMenu.contains(event.target) && !activeTrigger?.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!activeMenu) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      const menuTrigger = activeTrigger;
      closeMenu();
      menuTrigger?.focus();
      return;
    }

    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      return;
    }

    const menuItems = Array.from(activeMenu.querySelectorAll('[role="menuitem"]'));
    if (!menuItems.length) {
      return;
    }

    event.preventDefault();
    const index = menuItems.indexOf(document.activeElement);

    if (event.key === "Home") {
      menuItems[0].focus();
      return;
    }
    if (event.key === "End") {
      menuItems[menuItems.length - 1].focus();
      return;
    }
    if (index === -1) {
      menuItems[event.key === "ArrowUp" ? menuItems.length - 1 : 0].focus();
      return;
    }
    const step = event.key === "ArrowDown" ? 1 : -1;
    menuItems[(index + step + menuItems.length) % menuItems.length].focus();
  });

  document.addEventListener("scroll", closeMenu, { capture: true, passive: true });
  window.addEventListener("scroll", updatePanelLimit, { passive: true });
  window.addEventListener("resize", () => {
    updatePanelLimit();
    closeMenu();
  });

  dialog.querySelectorAll("[data-close-shortcut]").forEach((button) => {
    button.addEventListener("click", () => closeDialogAnimated(dialog, 200));
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      closeDialogAnimated(dialog, 200);
    }
  });

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDialogAnimated(dialog, 200);
  });

  dialog.addEventListener("close", () => {
    editingId = null;
  });

  titleInput.addEventListener("input", clearError);
  urlInput.addEventListener("input", clearError);
  iconInput.addEventListener("input", clearError);

  autoIconButton.addEventListener("click", () => {
    iconInput.value = "";
    clearError();
    iconInput.focus();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (dialog.classList.contains("is-closing")) {
      return;
    }

    const title = titleInput.value.trim();
    const url = normalizeUrl(urlInput.value);
    const iconRaw = iconInput.value.trim();
    const icon = iconRaw ? normalizeUrl(iconRaw) : "";

    if (!title) {
      showError("请填写名称。", titleInput);
      return;
    }
    if (!url) {
      showError("网址格式不正确，请输入 example.com 或完整链接。", urlInput);
      return;
    }
    if (iconRaw && !icon) {
      showError("图标地址格式不正确，留空则自动获取网站 favicon。", iconInput);
      return;
    }

    const wasEditing = Boolean(editingId);
    const items = getShortcuts().slice();

    if (editingId) {
      const index = items.findIndex((item) => item.id === editingId);
      if (index >= 0) {
        items[index] = { ...items[index], title: title.slice(0, 16), url, icon };
      }
    } else {
      items.push({
        id: createId(),
        title: title.slice(0, 16),
        url,
        icon,
        hue: hueFromString(title),
      });
    }

    setShortcuts(items);
    closeDialogAnimated(dialog, 200);
    toast(wasEditing ? "已更新快捷方式" : "已添加快捷方式");
  });

  render();
  subscribe("shortcuts", render);
}
