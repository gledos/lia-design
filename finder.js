// Query grammar from ggame docs/js/search.js (CC0).
function parse(query, { pages }) {
  const known = new Map(Object.values(pages).flatMap(([, , tags = []]) => tags).map(tag => [tag.toLowerCase(), tag]));
  const parsed = { words: [], phrases: [], tags: [], without: [], withoutTags: [] };
  const text = [];
  const normal = query.replace(/[“”„‟＂]/g, '"').replace(/＃/g, "#").replace(/(^|\s)[－−]/g, "$1-");
  for (const [token, sign, quoted] of normal.matchAll(/(-?)"([^"]+)"|[^\s"]+/g)) {
    const phrase = quoted?.trim();
    if (quoted !== undefined) {
      if (!phrase) continue;
      if (sign) parsed.without.push(phrase);
      else { parsed.phrases.push(phrase); text.push(phrase); }
      continue;
    }
    if (/^[-#]+$/.test(token)) continue;      // 刚打了符号，词还没打
    const minus = /^-[^-]/.test(token), word = minus ? token.slice(1) : token;
    const tag = word.startsWith("#") && known.get(word.slice(1).toLowerCase());
    if (tag) (minus ? parsed.withoutTags : parsed.tags).push(tag);
    else if (minus) parsed.without.push(word);
    else { parsed.words.push(word); text.push(word); }
  }
  return { ...parsed, text: text.join(" "), empty: !Object.values(parsed).some(list => list.length) };
}

/** The host supplies published metadata, never HTML or a remote search service. */
export function createFinderIndex(items) {
  const pages = items.map(item => [item.title, [], item.tags]);
  const entries = items.map(item => ({
    item, title: item.title.toLowerCase(),
    text: [item.title, item.category, item.summary, ...item.tags].join("\n").toLowerCase()
  }));
  return query => {
    const q = parse(query, { pages });
    const terms = [...q.words, ...q.phrases].map(s => s.toLowerCase());
    const matches = entries.filter(({ item, text }) =>
      terms.every(t => text.includes(t)) && !q.without.some(t => text.includes(t.toLowerCase())) &&
      q.tags.every(tag => item.tags.includes(tag)) && !q.withoutTags.some(tag => item.tags.includes(tag)));
    const score = ({ title }) => terms.filter(t => title.includes(t)).length;
    matches.sort((a, b) => score(b) - score(a));
    return { terms, empty: q.empty, items: matches.map(entry => entry.item) };
  };
}

function highlight(element, text, terms) {
  let rest = text;
  while (rest) {
    const lower = rest.toLowerCase();
    let start = rest.length, count = 0;
    for (const term of terms) {
      const pos = lower.indexOf(term);
      if (pos < 0 || pos > start || !term) continue;
      if (pos < start || term.length > count) { start = pos; count = term.length; }
    }
    element.append(rest.slice(0, start));
    if (!count) break;
    const mark = document.createElement("mark");
    mark.textContent = rest.slice(start, start + count);
    element.append(mark);
    rest = rest.slice(start + count);
  }
}

export function installFinder(dialog, items, examples = []) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const search = createFinderIndex(items);
  const id = dialog.id + "-hits";
  dialog.innerHTML = '<div class="n"><div class="w">' +
    '<div class="k"><button class="e" type="button" aria-label="关闭搜索">←</button>' +
    '<div class="c"><input type="text" role="combobox" aria-label="搜索" aria-autocomplete="list" autocomplete="off" placeholder="搜索" enterkeyhint="search" spellcheck="false"></div>' +
    '<button class="e" type="button" aria-label="清空搜索" hidden>✕</button></div>' +
    '<div class="a"><a class="random">随便看一篇 ↗</a><div class="u" role="status"></div>' +
    '<div class="examples"><h3>试试搜索</h3><div class="chips"></div></div>' +
    '<div class="f" role="listbox" aria-label="搜索结果"></div></div>' +
    '<div class="keys"><span><kbd>↑</kbd><kbd>↓</kbd>选择</span><span><kbd>Enter</kbd>打开</span><span><kbd>Esc</kbd>关闭</span></div></div></div>';
  const get = selector => dialog.querySelector(selector);
  const input = get("input"), results = get(".f"), random = get(".random"), clear = get(".k > :last-child");
  results.id = id;
  input.setAttribute("aria-controls", id);
  let active = -1, composing = false;
  function select(index) {
    const rows = results.children;
    active = Math.max(-1, Math.min(index, rows.length - 1));
    for (let i = 0; i < rows.length; i++) {
      rows[i].classList.toggle("B", active === i);
      rows[i].setAttribute("aria-selected", String(i === active));
    }
    if (active < 0) input.removeAttribute("aria-activedescendant");
    else {
      input.setAttribute("aria-activedescendant", rows[active].id);
      rows[active].scrollIntoView({ block: "nearest" });
    }
  }
  function update() {
    const found = search(input.value);
    const list = found.empty ? [] : found.items;
    clear.hidden = !input.value;
    random.hidden = !found.empty || !items.length;
    get(".examples").hidden = !found.empty || !examples.length;
    get(".u").textContent = found.empty ? "" : list.length ? "找到 " + list.length + " 篇文章" : "没有找到匹配的文章";
    input.setAttribute("aria-expanded", String(!!list.length));
    results.replaceChildren(...list.map((item, i) => {
      const link = document.createElement("a");
      link.className = "i";
      link.id = id + "-" + i;
      link.href = item.href;
      link.setAttribute("role", "option");
      link.tabIndex = -1;
      for (const [cls, text] of [["v", item.title], ["l", [item.category, ...item.tags.map(t => "#" + t)].join(" / ")], ["p", item.summary]]) {
        if (!text) continue;
        const span = document.createElement("span");
        span.className = cls;
        highlight(span, text, found.terms);
        link.append(span);
      }
      return link;
    }));
    get(".a").scrollTop = 0;
    select(-1);
  }
  function open() {
    if (dialog.open || document.querySelector("dialog[open]")) return;
    if (items.length) random.href = items[Math.floor(Math.random() * items.length)].href;
    composing = false;
    input.value = "";
    update();
    dialog.showModal();
    input.focus();
  }
  for (const term of examples) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = term;
    button.addEventListener("click", () => { input.value = term; update(); input.focus(); }, options);
    get(".chips").append(button);
  }
  get(".k button").addEventListener("click", () => dialog.close(), options);
  clear.addEventListener("click", () => { input.value = ""; update(); input.focus(); }, options);
  dialog.addEventListener("click", e => {
    if (e.target === dialog || e.target.closest("a[href]")) dialog.close();
  }, options);
  input.addEventListener("compositionstart", () => { composing = true; }, options);
  input.addEventListener("compositionend", () => { composing = false; update(); }, options);
  input.addEventListener("input", e => { if (!composing && !e.isComposing) update(); }, options);
  input.addEventListener("keydown", e => {
    if (e.isComposing || composing || e.keyCode === 229) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      select(Math.max(0, active + (e.key === "ArrowDown" ? 1 : -1)));
    } else if (e.key === "Enter") {
      e.preventDefault();
      results.children[Math.max(0, active)]?.click();
    }
  }, options);
  document.addEventListener("click", e => {
    const opener = e.target.closest?.("[data-finder-open]");
    if (!opener || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open();
  }, { ...options, capture: true });
  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || e.repeat || e.isComposing || composing || e.keyCode === 229) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (dialog.open) dialog.close(); else open();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !["/", "s", "f"].includes(e.key) ||
        document.querySelector("dialog[open]") || e.composedPath().some(node => node instanceof Element &&
          (node.isContentEditable || node.matches('input,textarea,select,[role="textbox"],[role="searchbox"],[role="combobox"]')))) return;
    e.preventDefault();
    open();
  }, options);
  return () => {
    controller.abort();
    if (dialog.open) dialog.close();
    dialog.replaceChildren();
  };
}
