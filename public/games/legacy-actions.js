/**
 * Maps data-click / data-input / data-change attributes on the legacy
 * static HTML toys to existing global functions, so those pages do not
 * need HTML event-handler attributes (blocked by CSP script-src-attr).
 *
 *   data-click="fnName"              click calls fnName.apply(element, args)
 *   data-click="fnA,fnB"             calls each in order
 *   data-args='["fire"]'             JSON arguments shared by each call
 *   data-args='["__this__", "root"]'  "__this__" is the element
 */
(function bindLegacyActions() {
  function argsFor(el) {
    const raw = el.getAttribute("data-args");
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  function resolve(args, el) {
    return args.map((value) => (value === "__this__" ? el : value));
  }

  function invoke(el, attr) {
    const names = (el.getAttribute(attr) || "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (!names.length) return;
    const args = resolve(argsFor(el), el);
    for (const name of names) {
      const fn = window[name];
      if (typeof fn === "function") fn.apply(el, args);
    }
  }

  document.addEventListener("click", (event) => {
    const el = event.target.closest("[data-click]");
    if (!el) return;
    invoke(el, "data-click");
  });
  document.addEventListener("input", (event) => {
    const el = event.target.closest("[data-input]");
    if (!el) return;
    invoke(el, "data-input");
  });
  document.addEventListener("change", (event) => {
    const el = event.target.closest("[data-change]");
    if (!el) return;
    invoke(el, "data-change");
  });
})();
