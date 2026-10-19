/**
 * 搜索框：多引擎切换、网址直达与键盘唤起。
 */

import { getEngines, getSettings, patchSettings, subscribe } from "../store.js";
import { isUrlLike, normalizeUrl } from "../utils/format.js";
import { buildSearchUrl, resolveEngine } from "../utils/search.js";

export function initSearch() {
  const form = document.querySelector("[data-search]");
  const input = document.querySelector("[data-search-input]");
  const engineButton = document.querySelector("[data-engine-button]");
  const engineMark = document.querySelector("[data-engine-mark]");
  const menu = document.querySelector("[data-engine-menu]");
  const engineWrapper = engineButton?.closest(".c-search__engine");

  if (!form || !input || !engineButton || !engineMark || !menu || !engineWrapper) {
    return;
  }

  let engines = getEngines();
  let engine = resolveEngine(getSettings().engine) ?? engines[0];
  let menuOpen = false;
  let options = [];

  const renderEngineState = () => {
    if (!engine) {
      return;
    }
    engineMark.textContent = engine.mark;
    input.placeholder = `在${engine.name}中搜索，或输入网址`;
    engineButton.setAttribute("aria-label", `切换搜索引擎，当前为${engine.name}`);
    options.forEach((option) => {
      option.setAttribute("aria-checked", String(option.dataset.engine === engine.id));
    });
  };

  const closeMenu = ({ restoreFocus = false } = {}) => {
    if (!menuOpen) {
      return;
    }
    menuOpen = false;
    menu.classList.remove("is-open");
    engineButton.setAttribute("aria-expanded", "false");
    if (restoreFocus) {
      engineButton.focus();
    }
  };

  const setEngine = (id) => {
    const next = engines.find((item) => item.id === id);
    if (!next || next.id === engine.id) {
      return;
    }
    engine = next;
    renderEngineState();
    patchSettings({ engine: engine.id });
  };

  const renderOptions = () => {
    closeMenu();
    menu.replaceChildren();
    options = engines.map((item) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "c-menu__item";
      option.setAttribute("role", "menuitemradio");
      option.dataset.engine = item.id;

      const mark = document.createElement("span");
      mark.className = "c-menu__mark";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = item.mark;

      const name = document.createElement("span");
      name.className = "c-menu__name";
      name.textContent = item.name;

      const check = document.createElement("span");
      check.className = "c-menu__check";
      check.setAttribute("aria-hidden", "true");

      option.append(mark, name, check);
      option.addEventListener("click", () => {
        setEngine(item.id);
        closeMenu({ restoreFocus: true });
      });
      menu.append(option);
      return option;
    });

    if (!engines.some((item) => item.id === engine?.id)) {
      engine = resolveEngine(getSettings().engine) ?? engines[0];
    }
    renderEngineState();
  };

  const openMenu = () => {
    if (menuOpen) {
      return;
    }
    menuOpen = true;
    menu.classList.add("is-open");
    engineButton.setAttribute("aria-expanded", "true");
    const checked = options.find((option) => option.dataset.engine === engine.id) ?? options[0];
    window.requestAnimationFrame(() => {
      if (menuOpen) {
        checked?.focus();
      }
    });
  };

  engineButton.addEventListener("click", () => {
    if (menuOpen) {
      closeMenu();
      return;
    }
    openMenu();
  });

  menu.addEventListener("keydown", (event) => {
    const index = options.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      options[(index + 1 + options.length) % options.length]?.focus();
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      options[(index - 1 + options.length) % options.length]?.focus();
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      options[event.key === "Home" ? 0 : options.length - 1]?.focus();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu({ restoreFocus: true });
      return;
    }
    if (event.key === "Tab") {
      closeMenu();
    }
  });

  document.addEventListener("click", (event) => {
    if (!menuOpen || !(event.target instanceof Node)) {
      return;
    }
    if (!engineWrapper.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuOpen) {
      event.preventDefault();
      closeMenu({ restoreFocus: true });
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) {
      input.focus();
      return;
    }

    if (isUrlLike(query)) {
      const target = normalizeUrl(query);
      if (target) {
        window.location.assign(target);
        return;
      }
    }

    const target = buildSearchUrl(engine, query);
    if (target) {
      window.location.assign(target);
    }
  });

  input.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }
    if (menuOpen) {
      closeMenu({ restoreFocus: true });
      return;
    }
    if (input.value) {
      input.value = "";
      return;
    }
    input.blur();
  });

  const focusSearch = () => {
    closeMenu();
    input.focus();
    input.select();
  };

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented) {
      return;
    }
    if (document.querySelector("dialog[open]")) {
      return;
    }

    const target = event.target;
    const isEditable =
      target instanceof HTMLElement &&
      (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

    if (event.key === "/" && !isEditable && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      focusSearch();
      return;
    }

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      focusSearch();
    }
  });

  subscribe("engines", () => {
    engines = getEngines();
    renderOptions();
  });

  subscribe("settings", () => {
    const next = engines.find((item) => item.id === getSettings().engine);
    if (next && next.id !== engine.id) {
      engine = next;
      renderEngineState();
    }
  });

  renderOptions();
}
