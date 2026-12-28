const installedControls = new WeakMap();
const notifications = new WeakMap();

export function showSnackbar(status, text, duration = 3500) {
  clearTimeout(notifications.get(status));
  status.textContent = text;
  notifications.set(status, setTimeout(() => {
    status.textContent = "";
    notifications.delete(status);
  }, duration));
}

function positionPanel(anchor, panel) {
  const rect = anchor.getBoundingClientRect();
  const win = anchor.ownerDocument.defaultView;
  const below = rect.bottom + 6;
  const top = below + panel.offsetHeight <= win.innerHeight - 8 ? below : rect.top - panel.offsetHeight - 6;
  panel.style.top = Math.max(8, top) + "px";
  panel.style.left = Math.max(8, Math.min(rect.left, win.innerWidth - panel.offsetWidth - 8)) + "px";
}

export function syncSlider(input) {
  const slider = input.closest(".lia-slider");
  if (!slider) return;
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const ratio = max > min ? (input.valueAsNumber - min) / (max - min) : 0;
  slider.style.setProperty("--lia-progress", 100 * ratio + "%");
  slider.setAttribute("data-ready", "");
}

export function installControls(root) {
  if (installedControls.has(root)) return installedControls.get(root);
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  const byId = id => doc.getElementById(id);
  const listen = (el, type, fn) => el.addEventListener(type, fn, options);
  const closePanels = [];
  root.querySelectorAll(".lia-slider input[type=range]").forEach(syncSlider);
  listen(root, "input", e => {
    if (e.target.matches(".lia-slider input[type=range]")) syncSlider(e.target);
  });
  listen(root, "click", e => {
    const opener = e.target.closest("[data-dialog]");
    if (opener) byId(opener.dataset.dialog)?.showModal();
    const dialog = e.target;
    if (dialog.matches("dialog.lia-dialog")) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    }
    const sort = e.target.closest("button.lia-sort");
    if (sort && !sort.matches(":disabled,[aria-disabled=true]")) {
      sort.value = sort.value === "asc" ? "desc" : "asc";
      sort.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });

  for (const trigger of root.querySelectorAll("[data-menu]")) {
    const menu = byId(trigger.dataset.menu);
    if (!menu) continue;
    const items = () => [...menu.querySelectorAll('[role="menuitem"]:not(:disabled,[hidden],[aria-disabled=true])')];
    trigger.setAttribute("popovertarget", menu.id);
    let last = false;
    const focusItem = () => {
      positionPanel(trigger, menu);
      trigger.setAttribute("aria-expanded", "true");
      items().at(last ? -1 : 0)?.focus();
      last = false;
    };
    const close = () => {
      if (menu.matches(":popover-open")) menu.hidePopover();
    };
    closePanels.push(close);
    listen(menu, "beforetoggle", e => {
      if (e.newState === "closed") trigger.setAttribute("aria-expanded", "false");
    });
    listen(menu, "toggle", () => {
      if (menu.matches(":popover-open")) focusItem();
    });
    listen(trigger, "keydown", e => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      last = e.key === "ArrowUp";
      if (menu.matches(":popover-open")) focusItem();
      else menu.showPopover();
    });
    listen(menu, "click", e => {
      if (!e.target.closest('[role="menuitem"]')) return;
      close();
      if (!doc.querySelector("dialog:modal")) trigger.focus();
    });
    listen(menu, "keydown", e => {
      if (e.key === "Escape" || e.key === "Tab") {
        if (e.key === "Escape") e.preventDefault();
        close();
        trigger.focus();
        return;
      }
      const choices = items();
      const index = choices.indexOf(doc.activeElement);
      const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: -1 }[e.key];
      if (next == null || !choices.length) return;
      e.preventDefault();
      choices.at(next % choices.length)?.focus();
    });
    listen(win, "resize", close);
  }

  for (const trigger of root.querySelectorAll("[data-tooltip]")) {
    const tip = byId(trigger.dataset.tooltip);
    if (!tip) continue;
    let timer;
    const hide = () => {
      clearTimeout(timer);
      if (tip.matches(":popover-open")) tip.hidePopover();
    };
    const show = () => {
      hide();
      timer = setTimeout(() => {
        if (!trigger.isConnected) return;
        tip.showPopover();
        positionPanel(trigger, tip);
      }, 450);
    };
    closePanels.push(hide);
    listen(trigger, "pointerenter", e => { if (e.pointerType !== "touch") show(); });
    listen(trigger, "pointerleave", hide);
    listen(trigger, "focus", () => { if (trigger.matches(":focus-visible")) show(); });
    listen(trigger, "blur", hide);
    listen(trigger, "click", hide);
    listen(doc, "keydown", e => { if (e.key === "Escape") hide(); });
    listen(win, "resize", hide);
  }
  const dispose = () => {
    for (const close of closePanels) close();
    controller.abort();
    installedControls.delete(root);
  };
  installedControls.set(root, dispose);
  return dispose;
}
