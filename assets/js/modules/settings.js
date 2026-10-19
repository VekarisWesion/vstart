/**
 * 设置面板：偏好即时保存、搜索引擎下拉与自定义图片。
 */

import {
  addEngine,
  getEngines,
  getSettings,
  patchSettings,
  resetSettings,
} from "../store.js";
import { closeDialogAnimated, openDialogAnimated } from "../utils/dialog.js";
import { normalizeEngineTemplate, normalizeUrl } from "../utils/format.js";
import { toast } from "./toast.js";

const RESET_CONFIRM_MS = 4000;

export function initSettings() {
  const dialog = document.querySelector("#settings-dialog");
  const openButton = document.querySelector("[data-open-settings]");
  const closeButton = document.querySelector("[data-close-settings]");
  const nameInput = document.querySelector("#settings-name");
  const engineDropdown = document.querySelector("[data-engine-dropdown]");
  const engineTrigger = document.querySelector("[data-engine-trigger]");
  const engineValue = document.querySelector("[data-engine-value]");
  const engineMenu = document.querySelector("[data-settings-engine-menu]");
  const engineForm = document.querySelector("[data-engine-form]");
  const engineNameInput = document.querySelector("#engine-name");
  const engineUrlInput = document.querySelector("#engine-url");
  const engineError = document.querySelector("#engine-error");
  const saveEngineButton = document.querySelector("[data-save-engine]");
  const cancelEngineButton = document.querySelector("[data-cancel-engine]");
  const sceneRadios = Array.from(document.querySelectorAll('input[name="scene"]'));
  const lunarToggle = document.querySelector("#toggle-lunar");
  const quoteToggle = document.querySelector("#toggle-quote");
  const imageInput = document.querySelector("#custom-image");
  const applyImageButton = document.querySelector("#apply-image");
  const clearImageButton = document.querySelector("#clear-image");
  const imageHint = document.querySelector("#image-hint");
  const resetButton = document.querySelector("#reset-settings");

  if (
    !dialog ||
    !openButton ||
    !closeButton ||
    !nameInput ||
    !engineDropdown ||
    !engineTrigger ||
    !engineValue ||
    !engineMenu ||
    !engineForm ||
    !engineNameInput ||
    !engineUrlInput ||
    !engineError ||
    !saveEngineButton ||
    !cancelEngineButton ||
    !sceneRadios.length ||
    !lunarToggle ||
    !quoteToggle ||
    !imageInput ||
    !applyImageButton ||
    !clearImageButton ||
    !imageHint ||
    !resetButton
  ) {
    return;
  }

  const customRadio = sceneRadios.find((radio) => radio.value === "custom");
  const drawerBody = dialog.querySelector(".c-drawer__body");
  let resetTimer = 0;
  let engineMenuOpen = false;
  let engineOptions = [];
  let suppressCancel = false;
  let suppressCancelTimer = 0;

  const suppressDrawerCancel = () => {
    suppressCancel = true;
    window.clearTimeout(suppressCancelTimer);
    suppressCancelTimer = window.setTimeout(() => {
      suppressCancel = false;
    }, 200);
  };

  const currentEngine = () => {
    const engines = getEngines();
    return engines.find((engine) => engine.id === getSettings().engine) ?? engines[0];
  };

  const syncEngineTrigger = () => {
    engineValue.textContent = currentEngine()?.name ?? "";
  };

  const clearEngineError = () => {
    engineError.hidden = true;
    engineError.textContent = "";
    [engineNameInput, engineUrlInput].forEach((input) => {
      input.removeAttribute("aria-invalid");
    });
  };

  const showEngineError = (message, field) => {
    engineError.textContent = message;
    engineError.hidden = false;
    field.setAttribute("aria-invalid", "true");
    field.focus();
  };

  const openEngineForm = () => {
    engineNameInput.value = "";
    engineUrlInput.value = "";
    clearEngineError();
    engineForm.inert = false;
    engineForm.classList.add("is-open");
    engineNameInput.focus();
  };

  const closeEngineForm = ({ restoreFocus = true } = {}) => {
    engineForm.classList.remove("is-open");
    engineForm.inert = true;
    clearEngineError();
    if (restoreFocus) {
      engineTrigger.focus();
    }
  };

  const buildEngineMenu = () => {
    const engines = getEngines();
    const currentId = getSettings().engine;
    const fragment = document.createDocumentFragment();

    engines.forEach((engine) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "c-menu__item";
      option.setAttribute("role", "menuitemradio");
      option.dataset.engine = engine.id;
      option.setAttribute("aria-checked", String(engine.id === currentId));

      const mark = document.createElement("span");
      mark.className = "c-menu__mark";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = engine.mark;

      const name = document.createElement("span");
      name.className = "c-menu__name";
      name.textContent = engine.name;

      const check = document.createElement("span");
      check.className = "c-menu__check";
      check.setAttribute("aria-hidden", "true");

      option.append(mark, name, check);
      option.addEventListener("click", () => selectEngine(engine.id));
      fragment.append(option);
    });

    const addOption = document.createElement("button");
    addOption.type = "button";
    addOption.className = "c-menu__item c-dropdown__add";
    addOption.setAttribute("role", "menuitem");
    addOption.dataset.action = "add-engine";

    const addMark = document.createElement("span");
    addMark.className = "c-menu__mark";
    addMark.setAttribute("aria-hidden", "true");
    addMark.textContent = "+";

    const addName = document.createElement("span");
    addName.className = "c-menu__name";
    addName.textContent = "新增搜索引擎";

    addOption.append(addMark, addName);
    addOption.addEventListener("click", () => {
      closeEngineMenu();
      openEngineForm();
    });

    fragment.append(addOption);
    engineMenu.replaceChildren(fragment);
    engineOptions = Array.from(
      engineMenu.querySelectorAll('[role="menuitemradio"], [role="menuitem"]'),
    );
    syncEngineTrigger();
  };

  const closeEngineMenu = ({ restoreFocus = false } = {}) => {
    if (!engineMenuOpen) {
      return;
    }
    engineMenuOpen = false;
    engineMenu.classList.remove("is-open");
    engineTrigger.setAttribute("aria-expanded", "false");
    window.setTimeout(() => {
      if (!engineMenuOpen && engineMenu.matches(":popover-open")) {
        engineMenu.hidePopover();
      }
    }, 180);
    if (restoreFocus) {
      engineTrigger.focus();
    }
  };

  const openEngineMenu = () => {
    if (engineMenuOpen) {
      return;
    }
    engineMenuOpen = true;

    const triggerRect = engineTrigger.getBoundingClientRect();
    engineMenu.style.inlineSize = `${triggerRect.width}px`;
    if (!engineMenu.matches(":popover-open")) {
      engineMenu.showPopover();
    }
    engineMenu.classList.add("is-open");
    engineTrigger.setAttribute("aria-expanded", "true");

    const menuRect = engineMenu.getBoundingClientRect();
    const margin = 8;
    const spaceBelow = window.innerHeight - triggerRect.bottom - margin;
    const above = menuRect.height > spaceBelow && triggerRect.top > spaceBelow;
    const top = above
      ? triggerRect.top - menuRect.height - 6
      : triggerRect.bottom + 6;
    const left = Math.min(
      Math.max(margin, triggerRect.left),
      window.innerWidth - triggerRect.width - margin,
    );

    engineMenu.style.left = `${Math.max(margin, left)}px`;
    engineMenu.style.top = `${Math.max(margin, top)}px`;

    const selected =
      engineOptions.find((option) => option.getAttribute("aria-checked") === "true") ??
      engineOptions[0];
    window.requestAnimationFrame(() => {
      if (engineMenuOpen) {
        selected?.focus();
      }
    });
  };

  const selectEngine = (id) => {
    patchSettings({ engine: id });
    syncEngineTrigger();
    closeEngineForm({ restoreFocus: false });
    closeEngineMenu({ restoreFocus: true });
  };

  const syncImageState = (settings) => {
    imageInput.value = settings.customImage;
    clearImageButton.hidden = !settings.customImage;
    if (customRadio) {
      customRadio.disabled = !settings.customImage;
    }
    imageHint.textContent = settings.customImage
      ? "已应用自定义图片，可替换地址后再次应用。"
      : "粘贴 JPG、PNG、WebP 等图片直链，点击应用即可使用。";
  };

  const syncControls = () => {
    closeEngineMenu();
    const settings = getSettings();
    buildEngineMenu();
    nameInput.value = settings.name;
    sceneRadios.forEach((radio) => {
      radio.checked = radio.value === settings.scene;
    });
    lunarToggle.checked = settings.showLunar;
    quoteToggle.checked = settings.showQuote;
    syncImageState(settings);
  };

  const clearImageError = () => {
    imageInput.removeAttribute("aria-invalid");
  };

  const showImageError = () => {
    imageInput.setAttribute("aria-invalid", "true");
    toast("图片地址无效，请填写 http 或 https 链接。", { tone: "error" });
    imageInput.focus();
  };

  const applyImage = () => {
    const raw = imageInput.value.trim();
    if (!raw) {
      showImageError();
      return;
    }
    const url = normalizeUrl(raw);
    if (!url) {
      showImageError();
      return;
    }
    if (window.location.protocol === "https:" && url.startsWith("http:")) {
      imageInput.setAttribute("aria-invalid", "true");
      toast("当前页面使用 HTTPS，请改用 HTTPS 图片链接。", { tone: "error" });
      imageInput.focus();
      return;
    }
    clearImageError();
    imageInput.value = url;
    patchSettings({ customImage: url, scene: "custom" });
    syncControls();
    toast("背景图片已应用");
  };

  const saveEngine = () => {
    const name = engineNameInput.value.trim();
    const rawTemplate = engineUrlInput.value.trim();
    const template = normalizeEngineTemplate(rawTemplate);

    if (!name) {
      showEngineError("请填写搜索引擎名称。", engineNameInput);
      return;
    }
    if (!rawTemplate || !template) {
      showEngineError("搜索地址需要包含 {query}，并使用 http 或 https 链接。", engineUrlInput);
      return;
    }

    const engine = addEngine({ name, urlTemplate: rawTemplate });
    if (!engine) {
      showEngineError("添加失败，请检查名称和地址，或确认未超过 12 个自定义引擎。", engineUrlInput);
      return;
    }

    patchSettings({ engine: engine.id });
    closeEngineForm({ restoreFocus: false });
    buildEngineMenu();
    engineTrigger.focus();
    toast("已添加搜索引擎");
  };

  const disarmReset = () => {
    window.clearTimeout(resetTimer);
    resetTimer = 0;
    resetButton.dataset.confirm = "false";
    resetButton.textContent = "恢复默认设置";
  };

  engineForm.inert = true;
  syncControls();

  openButton.addEventListener("click", () => {
    syncControls();
    closeEngineForm({ restoreFocus: false });
    disarmReset();
    if (drawerBody) {
      drawerBody.scrollTop = 0;
    }
    openDialogAnimated(dialog);
    openButton.setAttribute("aria-expanded", "true");
  });

  closeButton.addEventListener("click", () => {
    closeEngineMenu();
    closeDialogAnimated(dialog, 300);
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      closeEngineMenu();
      closeDialogAnimated(dialog, 300);
    }
  });

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    if (suppressCancel) {
      suppressCancel = false;
      return;
    }
    if (engineMenuOpen) {
      closeEngineMenu({ restoreFocus: true });
      return;
    }
    if (engineForm.classList.contains("is-open")) {
      closeEngineForm();
      return;
    }
    closeDialogAnimated(dialog, 300);
  });

  dialog.addEventListener("close", () => {
    openButton.setAttribute("aria-expanded", "false");
    closeEngineMenu();
    closeEngineForm({ restoreFocus: false });
    disarmReset();
  });

  engineTrigger.addEventListener("click", () => {
    if (engineMenuOpen) {
      closeEngineMenu();
      return;
    }
    openEngineMenu();
  });

  engineMenu.addEventListener("keydown", (event) => {
    const index = engineOptions.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      engineOptions[(index + 1 + engineOptions.length) % engineOptions.length]?.focus();
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      engineOptions[(index - 1 + engineOptions.length) % engineOptions.length]?.focus();
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      engineOptions[event.key === "Home" ? 0 : engineOptions.length - 1]?.focus();
      return;
    }
    if (event.key === "Tab") {
      closeEngineMenu();
    }
  });

  document.addEventListener("click", (event) => {
    if (!engineMenuOpen || !(event.target instanceof Node)) {
      return;
    }
    if (!engineDropdown.contains(event.target)) {
      closeEngineMenu();
    }
  });

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") {
        return;
      }
      if (engineMenuOpen) {
        event.preventDefault();
        event.stopPropagation();
        suppressDrawerCancel();
        closeEngineMenu({ restoreFocus: true });
        return;
      }
      if (engineForm.classList.contains("is-open")) {
        event.preventDefault();
        event.stopPropagation();
        suppressDrawerCancel();
        closeEngineForm();
      }
    },
    true,
  );

  window.addEventListener("resize", () => closeEngineMenu());

  document.addEventListener(
    "scroll",
    (event) => {
      if (!engineMenuOpen || !(event.target instanceof Node)) {
        return;
      }
      if (!engineMenu.contains(event.target)) {
        closeEngineMenu();
      }
    },
    { capture: true, passive: true },
  );

  nameInput.addEventListener("input", () => {
    patchSettings({ name: nameInput.value.slice(0, 20) });
  });

  sceneRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (!radio.checked) {
        return;
      }
      patchSettings({ scene: radio.value });
    });
  });

  lunarToggle.addEventListener("change", () => {
    patchSettings({ showLunar: lunarToggle.checked });
  });

  quoteToggle.addEventListener("change", () => {
    patchSettings({ showQuote: quoteToggle.checked });
  });

  applyImageButton.addEventListener("click", applyImage);

  imageInput.addEventListener("input", clearImageError);
  imageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      applyImage();
    }
  });

  clearImageButton.addEventListener("click", () => {
    patchSettings({ customImage: "", scene: "auto" });
    clearImageError();
    syncControls();
    toast("已恢复时刻背景");
  });

  saveEngineButton.addEventListener("click", saveEngine);
  cancelEngineButton.addEventListener("click", () => closeEngineForm());

  [engineNameInput, engineUrlInput].forEach((input) => {
    input.addEventListener("input", clearEngineError);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        saveEngine();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeEngineForm();
      }
    });
  });

  resetButton.addEventListener("click", () => {
    if (resetButton.dataset.confirm !== "true") {
      resetButton.dataset.confirm = "true";
      resetButton.textContent = "再次点击确认";
      resetTimer = window.setTimeout(disarmReset, RESET_CONFIRM_MS);
      return;
    }

    disarmReset();
    resetSettings();
    closeEngineForm({ restoreFocus: false });
    syncControls();
    toast("已恢复默认设置");
  });
}
