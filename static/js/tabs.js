// Parents & teachers page: tab bar (Practice · Print · Tips · Request). Without JS every section shows in order.
// Deep links: #practice, #print, #tips, #ask (old #feedback and #panel links still land on the right tab), #custom opens "Build your own".
(function () {
  "use strict";
  const list = document.querySelector(".ptabs[role=tablist]");
  if (!list) return;
  const tabs = [...list.querySelectorAll("[role=tab]")];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
  const names = tabs.map((t) => t.dataset.tab);
  const ALIAS = { feedback: "ask", fbTitle: "ask", fbForm: "ask", panel: "practice", custom: "practice", pCustom: "practice" };
  const promo = document.getElementById("fbPromo");
  let current = null;

  function show(name, opts = {}) {
    const i = names.indexOf(name);
    if (i < 0) return;
    current = name;
    tabs.forEach((t, j) => { t.setAttribute("aria-selected", String(j === i)); t.tabIndex = j === i ? 0 : -1; });
    panels.forEach((p, j) => { p.hidden = j !== i; });
    if (promo) promo.hidden = name === "ask";
    if (opts.focus) tabs[i].focus();
    if (opts.hash) { try { history.replaceState(null, "", "#" + name); } catch (e) { /* file:// etc. */ } }
    // keep the tab bar in view when switching from far down a long section
    const top = list.getBoundingClientRect().top;
    if (opts.scroll !== false && top < 0) list.scrollIntoView({ block: "start" });
  }
  function fromHash() {
    const h = decodeURIComponent((location.hash || "").slice(1));
    if (!h) return false;
    let name = names.includes(h) ? h : ALIAS[h];
    if (!name) { // an anchor inside a section
      const el = document.getElementById(h), p = el && el.closest("[role=tabpanel]");
      name = p ? p.id : null;
    }
    if (!name) return false;
    show(name, { scroll: false });
    if (h === "custom" || h === "pCustom") { const d = document.getElementById("pCustom"); if (d) { d.open = true; d.scrollIntoView({ block: "start" }); } }
    else if (!names.includes(h)) { const el = document.getElementById(h); if (el) el.scrollIntoView({ block: "start" }); }
    return true;
  }

  list.addEventListener("click", (e) => { const t = e.target.closest("[role=tab]"); if (t) show(t.dataset.tab, { hash: true }); });
  list.addEventListener("keydown", (e) => {
    const i = names.indexOf(current);
    let j = null;
    if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = tabs.length - 1;
    if (j === null) return;
    e.preventDefault();
    show(names[j], { focus: true, hash: true });
  });
  const promoBtn = document.getElementById("fbPromoBtn");
  if (promoBtn) promoBtn.addEventListener("click", (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    show("ask", { hash: true, scroll: false });
    const form = document.getElementById("fbForm");
    const target = form && form.hidden ? document.getElementById("fbThanks") : document.getElementById("fbMsg");
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (target) target.focus({ preventScroll: true });
    // show the start of the request panel, below the sticky tab bar
    const panel = document.getElementById("ask");
    const y = window.scrollY + panel.getBoundingClientRect().top - list.getBoundingClientRect().height - 12;
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? "auto" : "smooth" });
  });
  // in-page links to a section (e.g. "Ask us" from a tip) switch tabs instead of jumping to a hidden section
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || list.contains(a)) return;
    const h = a.getAttribute("href").slice(1);
    if (names.includes(h) || ALIAS[h]) { e.preventDefault(); location.hash = h; }
  });
  window.addEventListener("hashchange", fromHash);

  list.hidden = false;
  document.documentElement.classList.add("has-tabs");
  if (!fromHash()) show(names[0], { scroll: false });
  window.OMM = window.OMM || {};
  window.OMM.Tabs = { show: (n) => show(n, { hash: true }), current: () => current };
})();
