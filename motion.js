/*! Adapted from ggame docs/js/transition.js and ripple.js.
 * Shape coefficients from @alerix/m3-loading-indicator 1.0.5, Apache-2.0.
 * See loading-Apache-2.0.txt. */
const shapes = [
  [10, .909, .11, .006], [9, .977, .043, -.004], [5, .973, .067, .008],
  [2, .915, .088, -.014], [8, .919, .075, .005], [4, .923, .142, -.016],
  [2, .855, .128, .014]
];

function polygon([n, a, b, c]) {
  return Array.from({ length: 120 }, (_, i) => {
    const t = i * Math.PI / 60;
    const r = 40 * (a + b * Math.cos(n*t) + c * Math.cos(2*n*t));
    return (50 + r * Math.cos(t)).toFixed(1) + "% " + (50 + r * Math.sin(t)).toFixed(1) + "%";
  }).join(",");
}

const installed = new WeakMap();
export function installMotion(root) {
  if (installed.has(root)) return installed.get(root);
  const doc = root.ownerDocument;
  if (!doc.querySelector("style[data-lia-morph]")) {
    const style = doc.createElement("style");
    style.dataset.liaMorph = "";
    style.textContent = "@keyframes lia-morph{" + [...shapes, shapes[0]].map((shape, i) =>
      (100 * i / shapes.length).toFixed(3) + "%{clip-path:polygon(" + polygon(shape) + ")}"
    ).join("") + "}";
    doc.head.append(style);
  }

  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true };
  const win = doc.defaultView;
  const reduce = win.matchMedia("(prefers-reduced-motion: reduce)");
  // Align opt-in loaders even when inserted at different times, including after a page swap.
  root.addEventListener("animationstart", event => {
    if (!["lia-turn", "lia-wave"].includes(event.animationName)) return;
    const el = event.target;
    if (!el.matches("[data-sync]") || el.closest(".lia-design") !== root) return;
    for (const animation of el.getAnimations({ subtree: true })) {
      if (["lia-turn", "lia-kick", "lia-tint", "lia-morph", "lia-wave"].includes(animation.animationName)) {
        animation.startTime = 0;
      }
    }
  }, options);
  const fading = new Set();
  let press;
  let held;

  function control(target) {
    const host = target.closest("a[href],button,.lia-post");
    if (host?.closest(".lia-design") !== root) return;
    if (host.matches(".lia-post, .lia-post h3 a")) return host.closest(".lia-post");
    if (host.matches(".lia-directory li a")) return host;
    if (!host?.matches(".lia-btn,.lia-icon-btn,.lia-group > button,.lia-chip,.lia-row,.lia-card,.lia-tag-chip,.lia-assist-chip,.lia-social__link,.lia-path__link,.lia-top,.lia-header__button,.lia-search__button,.lia-finder :is(.i,.e,.random,.chips button)") ||
        host.matches(":disabled,[aria-disabled=true]")) return;
    return host;
  }

  function show(p) {
    const { host, point } = p;
    host.removeAttribute("data-lia-pending");
    if (control(host) !== host || !host.isConnected) return;
    host.setAttribute("data-lia-pressed", "");
    p.start = performance.now();
    if (reduce.matches || root.hasAttribute("data-reduce-motion")) return;

    const rect = host.getBoundingClientRect();
    const x = point ? point.x - rect.left : rect.width / 2;
    const y = point ? point.y - rect.top : rect.height / 2;
    const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
    const layer = doc.createElement("span");
    layer.className = "lia-ripple";
    layer.setAttribute("aria-hidden", "true");
    layer.style.setProperty("--lia-x", x + "px");
    layer.style.setProperty("--lia-y", y + "px");
    layer.style.setProperty("--lia-diameter", 2.7 * radius + "px");
    host.append(layer);
    p.layer = layer;
  }

  function reset() {
    if (!held) return;
    clearTimeout(held.timer);
    held.host.removeAttribute("data-lia-pressed");
    held = undefined;
  }

  function finish(cancel = false) {
    const p = press;
    if (!p) return;
    press = undefined;
    clearTimeout(p.timer);
    p.host.removeAttribute("data-lia-pending");
    // A short tap ends before the scroll detection window closes.
    if (!cancel && p.start == null) show(p);
    if (p.start == null) return;
    const elapsed = performance.now() - p.start;
    held = p;
    if (cancel || elapsed >= 120) reset();
    else p.timer = setTimeout(reset, 120 - elapsed);

    const layer = p.layer;
    if (!layer) return;
    if (cancel || !layer.isConnected) return layer.remove();
    fading.add(layer);
    const fade = layer.animate({ opacity: [1, 0] }, {
      delay: Math.max(0, 200 - elapsed), duration: 300, fill: "forwards"
    });
    const remove = () => { fading.delete(layer); layer.remove(); };
    fade.finished.then(remove, remove);
  }

  function cancelAll() {
    finish(true);
    reset();
    for (const layer of fading) layer.remove();
    fading.clear();
  }

  function begin(p, delay = false) {
    finish(true);
    reset();
    press = p;
    if (delay) {
      p.host.setAttribute("data-lia-pending", "");
      p.timer = setTimeout(() => show(p), 120);
    } else show(p);
  }

  root.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    const host = control(event.target);
    if (!host) return;
    begin({ host, id: event.pointerId, point: { x: event.clientX, y: event.clientY } },
      event.pointerType === "touch");
  }, options);
  for (const type of ["pointerup", "pointercancel"]) {
    doc.addEventListener(type, event => {
      if (press?.id === event.pointerId) finish(type === "pointercancel");
    }, { ...options, capture: true });
  }
  root.addEventListener("keydown", event => {
    if (event.repeat || event.isComposing || event.defaultPrevented) return;
    const host = control(event.target);
    if (!host || (event.key !== "Enter" && !(event.key === " " && host.matches("button")))) return;
    begin({ host, key: event.key });
  }, options);
  doc.addEventListener("keyup", event => {
    if (press?.key === event.key) finish();
  }, { ...options, capture: true });
  root.addEventListener("focusout", event => {
    if (press?.key && press.host.contains(event.target)) finish(true);
  }, options);
  root.addEventListener("dragstart", cancelAll, options);
  win.addEventListener("blur", cancelAll, options);
  win.addEventListener("pagehide", cancelAll, options);
  const dispose = () => {
    cancelAll();
    controller.abort();
    installed.delete(root);
  };
  installed.set(root, dispose);
  return dispose;
}

const loading = new WeakMap();

/** Each operation owns its timers. Finishing an old request cannot dismiss its successor. */
export function beginLoading(indicator, { region, signal, delay = 180, expandAfter = 800 } = {}) {
  if (signal?.aborted) return { finish() {}, dismiss() {} };
  loading.get(indicator)?.finish();
  const operation = { finish, dismiss };
  loading.set(indicator, operation);
  region?.setAttribute("aria-busy", "true");
  indicator.hidden = true;
  indicator.removeAttribute("data-expanded");
  let reveal, expand;
  const show = () => { indicator.hidden = false; };
  const grow = () => indicator.setAttribute("data-expanded", "");
  if (delay > 0) reveal = setTimeout(show, delay);
  else show();
  if (expandAfter > 0) expand = setTimeout(grow, Math.max(delay, expandAfter));
  else grow();

  function dismiss() {
    if (loading.get(indicator) !== operation) return;
    clearTimeout(reveal);
    clearTimeout(expand);
    indicator.hidden = true;
    indicator.removeAttribute("data-expanded");
  }
  function finish() {
    if (loading.get(indicator) !== operation) return;
    dismiss();
    region?.removeAttribute("aria-busy");
    signal?.removeEventListener("abort", finish);
    loading.delete(indicator);
  }
  signal?.addEventListener("abort", finish, { once: true });
  return operation;
}
