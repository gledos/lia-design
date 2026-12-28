// 保留主题的回顶按钮和显隐逻辑，只接管点击后的滚动。
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  let frame = 0;
  const duration = 320;
  function cancel() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function toTop() {
    cancel();
    const from = window.scrollY;
    const instant = reduce.matches || root.matches("[data-gg-reduce], [data-reduce-motion]");
    if (instant || from <= 1) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    // 用浏览器的缓动曲线计算每帧进度，长条目也在同样的时间内停稳。
    const curve = new Animation(new KeyframeEffect(null, [], {
      duration, easing: "cubic-bezier(.2, 0, 0, 1)", fill: "both",
    }));
    const start = performance.now();
    function step(now) {
      curve.currentTime = Math.max(0, now - start);
      const progress = curve.effect.getComputedTiming().progress;
      window.scrollTo({ top: from * (1 - progress), behavior: "instant" });
      frame = progress < 1 ? requestAnimationFrame(step) : 0;
    }
    frame = requestAnimationFrame(step);
  }

  document.addEventListener("click", e => {
    const button = e.target.closest?.(".md-top, .lia-design .lia-top");
    if (!button) return;
    if (button.matches(".lia-top")) document.querySelector("main[tabindex]")?.focus({ preventScroll: true });
    e.preventDefault();
    e.stopPropagation();
    toTop();
  }, true);
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown", "pagehide", "popstate"]) {
    window.addEventListener(type, cancel, { passive: true, capture: true });
  }
  window.document$?.subscribe(cancel);
  document.addEventListener("astro:before-swap", cancel);
})();
