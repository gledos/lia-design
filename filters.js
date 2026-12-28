/** Enhance native filter buttons and one optional search field. The host owns results. */
export function installFilters(root, onChange) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const field = root.querySelector(".lia-search");
  const input = field?.querySelector("input[type=search]");
  const clear = field?.querySelector("[data-search-clear]");
  const opener = root.querySelector("[data-search-open]");
  const view = root.querySelector("dialog.lia-search-view");
  const home = field?.parentElement;
  let composing = false;
  let query = input?.value ?? "";

  function sync() {
    if (clear) clear.hidden = !query;
    const label = opener?.querySelector("[data-search-label]");
    if (label) label.textContent = query || input.placeholder;
    for (const group of root.querySelectorAll(".lia-chips")) {
      const all = group.querySelector("[data-all]");
      all?.setAttribute("aria-pressed", String(!group.querySelector(":is(.lia-chip,.lia-filter-chip):not([data-all])[aria-pressed=true]")));
    }
  }

  function update(value = query) {
    query = value;
    sync();
    onChange(query);
  }

  root.addEventListener("click", event => {
    const chip = event.target.closest("button:is(.lia-chip,.lia-filter-chip)");
    const group = chip?.closest(".lia-chips");
    if (!group || chip.matches(":disabled,[aria-disabled=true]")) return;
    if (chip.hasAttribute("data-all") || group.hasAttribute("data-single")) {
      for (const item of group.querySelectorAll(":is(.lia-chip,.lia-filter-chip)")) item.setAttribute("aria-pressed", String(item === chip));
    } else {
      chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
    }
    update();
  }, options);

  function clearQuery() {
    input.value = "";
    input.focus();
    update("");
  }
  clear?.addEventListener("click", clearQuery, options);
  input?.addEventListener("compositionstart", () => { composing = true; }, options);
  input?.addEventListener("compositionend", () => {
    composing = false;
    if (query !== input.value) update(input.value);
  }, options);
  input?.addEventListener("input", event => {
    if (!composing && !event.isComposing && query !== input.value) update(input.value);
  }, options);
  input?.addEventListener("keydown", event => {
    if (composing || event.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape" && query) {
      event.preventDefault();
      clearQuery();
    } else if (event.key === "Enter" && view?.open) {
      event.preventDefault();
      view.close();
    }
  }, options);

  function restore() {
    if (!view?.contains(field)) return;
    home.append(field);
    if (opener.getClientRects().length) opener.focus({ preventScroll: true });
    else input.focus({ preventScroll: true });
  }
  if (view && opener && input) {
    opener.addEventListener("click", () => {
      view.querySelector("[data-search-slot]").append(field);
      view.showModal();
      input.focus();
      update();
    }, options);
    view.querySelector("[data-search-back]")?.addEventListener("click", () => view.close(), options);
    view.addEventListener("close", restore, options);
  }
  sync();
  return {
    reset() {
      if (input) input.value = "";
      for (const chip of root.querySelectorAll(".lia-chips :is(.lia-chip,.lia-filter-chip)")) chip.setAttribute("aria-pressed", "false");
      update("");
    },
    dispose() {
      controller.abort();
      if (view?.open) view.close();
      restore();
    }
  };
}
