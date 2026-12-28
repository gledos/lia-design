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
  const reduce = doc.defaultView.matchMedia("(prefers-reduced-motion: reduce)");
  let press;
  function release(event) {
    if (!press || (event?.pointerId != null && event.pointerId !== press.id)) return;
    const { timer, show, layer } = press;
    press = null;
    clearTimeout(timer);
    if (!layer.isConnected && event?.type === "pointerup") show();
    if (!layer.isConnected) return;
    const elapsed = performance.now() - Number(layer.dataset.start);
    if (layer.hasAttribute("data-pressed")) {
      const reset = () => layer.removeAttribute("data-pressed");
      if (elapsed >= 100 || event?.type !== "pointerup") reset();
      else setTimeout(reset, 100 - elapsed);
    }
    const delay = Math.max(0, 225 - elapsed);
    const fade = layer.animate({ opacity: [1, 0] }, { delay, duration: 375, fill: "forwards" });
    fade.finished.then(() => layer.remove(), () => layer.remove());
  }
  root.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary || reduce.matches || root.hasAttribute("data-reduce-motion")) return;
    const host = event.target.closest(".lia-btn,.lia-icon-btn,.lia-group > button,.lia-chip,a.lia-row,.lia-card");
    if (!host || host.closest(".lia-design") !== root || host.matches(":disabled,[aria-disabled=true]")) return;
    release();
    const layer = doc.createElement("span");
    layer.className = "lia-ripple";
    layer.setAttribute("aria-hidden", "true");
    function show() {
      const rect = host.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
      layer.style.setProperty("--lia-x", x + "px");
      layer.style.setProperty("--lia-y", y + "px");
      layer.style.setProperty("--lia-diameter", 2.7 * radius + "px");
      if (host.matches(".lia-card")) layer.setAttribute("data-pressed", "");
      layer.dataset.start = String(performance.now());
      host.append(layer);
    }
    press = { id: event.pointerId, layer, show };
    if (event.pointerType === "touch") press.timer = setTimeout(show, 150);
    else show();
  }, options);
  for (const type of ["pointerup", "pointercancel", "dragstart"]) doc.addEventListener(type, release, options);
  doc.defaultView.addEventListener("blur", release, options);
  const dispose = () => {
    clearTimeout(press?.timer);
    root.querySelectorAll(".lia-ripple").forEach(layer => layer.remove());
    controller.abort();
    installed.delete(root);
  };
  installed.set(root, dispose);
  return dispose;
}
