import "../../styles/custom-select.css";

// Custom dropdown for every <select>. The native select stays in the DOM as the
// source of truth for forms and validation; the visible control is custom.
let uid = 0;
let openState = null;

const esc = (value = "") => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
}[char]));

const optionsOf = (select) => Array.from(select.options).map((option, index) => ({
  index,
  value: option.value,
  label: (option.textContent || "").trim(),
  disabled: option.disabled,
}));

function syncTrigger(select, trigger) {
  const selected = select.options[select.selectedIndex];
  const label = selected ? (selected.textContent || "").trim() : "";
  const valueEl = trigger.querySelector(".cselect-value");
  const isEmpty = !selected || selected.value === "";
  if (valueEl && valueEl.textContent !== label) valueEl.textContent = label || "Pilih";
  trigger.classList.toggle("is-placeholder", isEmpty);
  if (trigger.disabled !== select.disabled) trigger.disabled = select.disabled;
  trigger.classList.toggle("is-disabled", select.disabled);
}

function enhanceSelect(select) {
  if (select.dataset.cselect || select.classList.contains("cselect-native")) return;
  if (!select.parentNode) return;
  select.dataset.cselect = "1";
  const id = `cselect-${++uid}`;

  const wrapper = document.createElement("div");
  wrapper.className = "cselect";
  select.parentNode.insertBefore(wrapper, select);
  wrapper.appendChild(select);

  select.classList.add("cselect-native");
  select.setAttribute("tabindex", "-1");

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "cselect-trigger";
  trigger.id = `${id}-trigger`;
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  trigger.innerHTML = `<span class="cselect-value"></span><i class="fa-solid fa-chevron-down cselect-caret" aria-hidden="true"></i>`;
  wrapper.insertBefore(trigger, select);

  syncTrigger(select, trigger);

  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (select.disabled) return;
    if (openState?.select === select) closeMenu();
    else openMenu(wrapper, select, trigger);
  });

  trigger.addEventListener("keydown", (event) => {
    const isOpen = openState?.select === select;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) openMenu(wrapper, select, trigger);
      else moveActive(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!isOpen) openMenu(wrapper, select, trigger);
      else commitActive();
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      closeMenu();
    } else if (event.key === "Home" && isOpen) {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End" && isOpen) {
      event.preventDefault();
      setActive((openState.filtered.length || 1) - 1);
    }
  });

  select.addEventListener("change", () => syncTrigger(select, trigger));
  select.addEventListener("click", (event) => event.preventDefault());
  select.addEventListener("focus", () => {
    if (!select.disabled && openState?.select !== select) openMenu(wrapper, select, trigger);
  });
  select.addEventListener("invalid", () => trigger.classList.add("is-invalid"));
  trigger.addEventListener("click", () => trigger.classList.remove("is-invalid"));
}

function allSelects() {
  return Array.from(document.querySelectorAll("select:not([data-cselect])"));
}

function enhanceAll() {
  allSelects().forEach(enhanceSelect);
  document.querySelectorAll("select[data-cselect]").forEach((select) => {
    const trigger = select.closest(".cselect")?.querySelector(".cselect-trigger");
    if (trigger) syncTrigger(select, trigger);
  });
}

function closeMenu() {
  if (!openState) return;
  const { menu, trigger } = openState;
  menu.remove();
  trigger.setAttribute("aria-expanded", "false");
  openState = null;
}

function positionMenu(menu, trigger) {
  const rect = trigger.getBoundingClientRect();
  const width = Math.max(rect.width, 170);
  menu.style.width = `${width}px`;
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
  menu.style.left = `${left}px`;
  const menuHeight = menu.offsetHeight;
  const spaceBelow = window.innerHeight - rect.bottom - 8;
  const spaceAbove = rect.top - 8;
  if (spaceBelow < Math.min(menuHeight, 230) && spaceAbove > spaceBelow) {
    menu.style.top = `${Math.max(8, rect.top - menuHeight - 4)}px`;
  } else {
    menu.style.top = `${rect.bottom + 4}px`;
  }
}

function openMenu(wrapper, select, trigger) {
  closeMenu();
  if (select.disabled) return;
  const options = optionsOf(select);
  if (!options.length) return;

  const menu = document.createElement("div");
  menu.className = "cselect-menu";
  menu.setAttribute("role", "listbox");
  menu.id = `${trigger.id}-menu`;
  trigger.setAttribute("aria-controls", menu.id);

  const needsSearch = options.length > 6;
  if (needsSearch) {
    const searchWrap = document.createElement("div");
    searchWrap.className = "cselect-search";
    searchWrap.innerHTML = `<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input type="text" placeholder="Cari..." autocomplete="off" aria-label="Cari pilihan" />`;
    menu.appendChild(searchWrap);
  }
  const list = document.createElement("div");
  list.className = "cselect-options";
  list.setAttribute("role", "presentation");
  menu.appendChild(list);

  // Dialogs live in the top layer, so the menu must be mounted inside the open
  // dialog to stay visible above the backdrop.
  const host = trigger.closest("dialog[open]") || document.body;
  host.appendChild(menu);

  openState = {
    wrapper, select, trigger, menu, list, options,
    filtered: options,
    activeIndex: -1,
    searchInput: menu.querySelector(".cselect-search input"),
  };
  trigger.setAttribute("aria-expanded", "true");

  const selectedIndex = options.findIndex((option) => option.index === select.selectedIndex);
  renderOptions(selectedIndex >= 0 ? selectedIndex : firstEnabledIndex(options));
  positionMenu(menu, trigger);

  const { searchInput } = openState;
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      const query = searchInput.value.trim().toLowerCase();
      openState.filtered = openState.options.filter((option) => option.label.toLowerCase().includes(query));
      renderOptions(firstEnabledIndex(openState.filtered));
      positionMenu(menu, trigger);
    });
    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") { event.preventDefault(); moveActive(1); }
      else if (event.key === "ArrowUp") { event.preventDefault(); moveActive(-1); }
      else if (event.key === "Enter") { event.preventDefault(); commitActive(); }
      else if (event.key === "Escape") { event.preventDefault(); closeMenu(); trigger.focus(); }
      else if (event.key === "Tab") { closeMenu(); }
    });
    searchInput.focus();
  }
}

function firstEnabledIndex(options) {
  const index = options.findIndex((option) => !option.disabled);
  return index >= 0 ? index : 0;
}

function renderOptions(activeIndex = 0) {
  if (!openState) return;
  const { list, filtered, select } = openState;
  const selectedValue = select.selectedIndex;
  if (!filtered.length) {
    list.innerHTML = `<p class="cselect-empty">Tidak ditemukan.</p>`;
    openState.activeIndex = -1;
    return;
  }
  openState.activeIndex = Math.max(0, Math.min(activeIndex, filtered.length - 1));
  list.innerHTML = filtered.map((option, i) => {
    const isSelected = option.index === selectedValue;
    return `<button type="button" class="cselect-option${isSelected ? " is-selected" : ""}${i === openState.activeIndex ? " is-active" : ""}" role="option" aria-selected="${isSelected}" data-i="${i}" ${option.disabled ? "disabled" : ""}>
      <span>${esc(option.label || "-")}</span><i class="fa-solid fa-check" aria-hidden="true"></i>
    </button>`;
  }).join("");
  list.querySelectorAll(".cselect-option").forEach((button) => {
    button.addEventListener("mouseenter", () => setActive(Number(button.dataset.i)));
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      setActive(Number(button.dataset.i));
      commitActive();
    });
  });
}

function setActive(index) {
  if (!openState || !openState.filtered.length) return;
  const total = openState.filtered.length;
  let next = Math.max(0, Math.min(index, total - 1));
  let guard = 0;
  while (openState.filtered[next]?.disabled && guard < total) {
    next = (next + 1) % total;
    guard += 1;
  }
  openState.activeIndex = next;
  openState.list.querySelectorAll(".cselect-option").forEach((button, i) => {
    button.classList.toggle("is-active", i === next);
    if (i === next) button.scrollIntoView({ block: "nearest" });
  });
}

function moveActive(step) {
  if (!openState) return;
  const total = openState.filtered.length;
  if (!total) return;
  setActive((openState.activeIndex + step + total) % total);
}

function commitActive() {
  if (!openState) return;
  const option = openState.filtered[openState.activeIndex];
  if (!option || option.disabled) return;
  const { select, trigger } = openState;
  if (select.selectedIndex !== option.index) {
    select.selectedIndex = option.index;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  trigger.classList.remove("is-invalid");
  syncTrigger(select, trigger);
  closeMenu();
  trigger.focus();
}

document.addEventListener("pointerdown", (event) => {
  if (!openState) return;
  if (event.target.closest(".cselect-menu") || event.target.closest(".cselect-trigger")) return;
  closeMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && openState) closeMenu();
});

window.addEventListener("resize", closeMenu);
window.addEventListener("scroll", (event) => {
  if (!openState) return;
  if (openState.menu.contains(event.target)) return;
  closeMenu();
}, true);

document.addEventListener("reset", () => {
  setTimeout(() => {
    document.querySelectorAll("select[data-cselect]").forEach((select) => {
      const trigger = select.closest(".cselect")?.querySelector(".cselect-trigger");
      if (trigger) syncTrigger(select, trigger);
    });
  }, 0);
}, true);

function init() {
  enhanceAll();
  const observer = new MutationObserver(() => enhanceAll());
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["disabled"],
  });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
