// Parents & teachers page: quick starts, "Build your own" round, share a link, or print worksheets.
// Everything stays in this browser. The only thing stored is the last choices made here (localStorage "omm.panel").
// "Start a round" and "Copy link" use the same link format the kids' page reads (see applyPreset in app.js).
(function () {
  "use strict";
  const root = document.getElementById("panel");
  if (!root) return;
  const P = window.OMM.Problems, S = window.OMM.Sheet;
  const $ = (id) => document.getElementById(id);
  const KEY = "omm.panel";
  const DEF = { mode: "add", level: 1, numbers: "whole", focus: "level", table: 7, fact: 7, lo: 10, hi: 99, clock: "timed", len: 60, count: 20, scope: "here", sheets: 1, per: 60 };
  const QUICK = {
    "add1": { mode: "add", level: 1 }, "sub1": { mode: "subtract", level: 1 },
    "mul2": { mode: "multiply", level: 2 }, "mul3": { mode: "multiply", level: 3 },
    "seven": { mode: "multiply", level: 3, focus: "table", table: 7 }, "div2": { mode: "divide", level: 2 },
    "fracAdd": { mode: "add", level: 2, numbers: "frac" }, "decAdd": { mode: "add", level: 1, numbers: "dec" },
    "plus7": { mode: "add", level: 1, focus: "fact", fact: 7 }
  };
  const quickState = (k) => Object.assign({}, st, { focus: "level", numbers: "whole", clock: "timed", len: 60 }, QUICK[k]);
  const inSet = (v, arr, d) => (arr.includes(v) ? v : d);
  const int = (v, lo, hi, d) => { v = Math.round(+v); return Number.isFinite(v) && v >= lo && v <= hi ? v : d; };

  function clean(o) {
    const s = Object.assign({}, DEF, o);
    s.mode = inSet(s.mode, ["add", "subtract", "multiply", "divide", "smarty"], DEF.mode);
    s.level = inSet(+s.level, [1, 2, 3], 1);
    s.numbers = inSet(s.numbers, ["whole", "frac", "dec"], "whole");
    s.clock = inSet(s.clock, ["timed", "practice", "missed"], "timed");
    s.len = inSet(+s.len, [30, 60, 120, 300], 60);
    s.count = inSet(+s.count, [10, 20, 30, 50], 20);
    s.scope = inSet(s.scope, ["here", "all"], "here");
    s.sheets = int(s.sheets, 1, 10, 1);
    s.per = inSet(+s.per, [20, 40, 60], 60);
    s.table = int(s.table, 2, 12, 7); s.fact = int(s.fact, 1, 12, 7);
    s.lo = String(s.lo); s.hi = String(s.hi);
    return s;
  }
  let st;
  try { st = clean(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { st = clean({}); }

  const wholeNum = (s) => s.numbers === "whole";
  const tableOk = (s) => wholeNum(s) && (s.mode === "multiply" || s.mode === "divide");
  const addSub = (s) => wholeNum(s) && (s.mode === "add" || s.mode === "subtract");
  function effFocus(s) { // the focus that actually applies for this operation
    if (s.focus === "table" && tableOk(s)) return "table";
    if (s.focus === "fact" && addSub(s)) return "fact";
    if (s.focus === "range" && addSub(s)) return "range";
    return "level";
  }
  const rangeVals = (s) => {
    const ok = /^\d{1,3}$/.test(s.lo.trim()) && /^\d{1,3}$/.test(s.hi.trim());
    const lo = +s.lo, hi = +s.hi;
    return ok && lo < hi ? [lo, hi] : null;
  };
  const valid = (s) => effFocus(s) !== "range" || s.clock === "missed" || !!rangeVals(s);
  const lenText = (n) => (n < 60 ? `${n} seconds` : n === 60 ? "1 minute" : `${n / 60} minutes`);

  // the link the kids' page understands; only non-default settings are included
  function query(s) {
    const q = new URLSearchParams();
    q.set("op", s.mode === "smarty" ? "mixed" : s.mode);
    q.set("level", String(s.level));
    if (s.numbers !== "whole") q.set("numbers", s.numbers);
    if (s.clock !== "timed") q.set("clock", s.clock);
    if (s.clock === "missed") { if (s.scope === "all") q.set("scope", "all"); return q; }
    if (s.clock === "timed" && s.len !== 60) q.set("len", String(s.len));
    if (s.clock === "practice" && s.count !== 20) q.set("count", String(s.count));
    const f = effFocus(s);
    if (f === "table") q.set("table", String(s.table));
    else if (f === "fact") q.set("fact", String(s.fact));
    else if (f === "range") { const r = rangeVals(s); if (r) q.set("range", `${r[0]}-${r[1]}`); }
    return q;
  }
  const linkFor = (s) => { const u = new URL("../", window.location.href); u.search = query(s).toString(); return u.toString(); };

  function summary(s) {
    const parts = [`${S.labelFor(s.mode, s.numbers)}, level ${s.level}`];
    if (s.clock === "missed") { parts.push(s.scope === "all" ? "all misses, no clock" : "misses for this setup, no clock"); return parts.join(" · "); }
    const f = effFocus(s);
    if (f === "table") parts.push(`${s.table}s table`);
    else if (f === "fact") parts.push(s.mode === "add" ? `${s.fact} + ? facts` : `? − ${s.fact} facts`);
    else if (f === "range") { const r = rangeVals(s); parts.push(r ? `numbers ${r[0]} to ${r[1]}` : "numbers: enter a range"); }
    parts.push(s.clock === "practice" ? `${s.count} problems, no clock` : lenText(s.len));
    return parts.join(" · ");
  }
  // what a worksheet prints: the facts only (no timer)
  function sheetText(s) {
    const parts = [`${S.labelFor(s.mode, s.numbers)}, level ${s.level}`], f = effFocus(s);
    if (f === "table") parts.push(`${s.table}s table`);
    else if (f === "fact") parts.push(s.mode === "add" ? `${s.fact} + ?` : `? − ${s.fact}`);
    else if (f === "range") { const r = rangeVals(s); parts.push(r ? `${r[0]} to ${r[1]}` : "enter a range"); }
    return parts.join(" · ");
  }
  const standard = (s) => s.clock === "timed" && s.len === 60 && effFocus(s) === "level";

  const press = (sel, test) => root.querySelectorAll(sel).forEach((b) => b.setAttribute("aria-pressed", String(test(b))));
  function render() {
    press("#pOp button", (b) => b.dataset.mode === st.mode);
    press("#pNum button", (b) => b.dataset.numbers === st.numbers);
    press("#pLvl button", (b) => +b.dataset.level === st.level);
    $("pLvlHint").textContent = P.levelText(st.mode, st.level, st.numbers);
    const missed = st.clock === "missed", f = effFocus(st);
    // focus choices that fit this operation
    $("pFocusField").hidden = missed || !(tableOk(st) || addSub(st));
    root.querySelectorAll("#pFocus button").forEach((b) => {
      const k = b.dataset.focus;
      b.hidden = k !== "level" && !((k === "table" && tableOk(st)) || ((k === "fact" || k === "range") && addSub(st)));
      b.setAttribute("aria-pressed", String(k === f));
    });
    $("pTableRow").hidden = f !== "table"; $("pFactRow").hidden = f !== "fact"; $("pRangeRow").hidden = f !== "range";
    $("pTable").value = String(st.table); $("pFact").value = String(st.fact);
    $("pFactLabel").textContent = st.mode === "add" ? "Add (n + ?)" : "Take away (? − n)";
    if (document.activeElement !== $("pLo")) $("pLo").value = st.lo;
    if (document.activeElement !== $("pHi")) $("pHi").value = st.hi;
    const rangeBad = f === "range" && !missed && !rangeVals(st);
    $("pRangeErr").hidden = !rangeBad;
    press("#pClock button", (b) => b.dataset.clock === st.clock);
    $("pLenRow").hidden = st.clock !== "timed"; $("pCountRow").hidden = st.clock !== "practice"; $("pScopeRow").hidden = !missed;
    press("#pLen button", (b) => +b.dataset.len === st.len);
    press("#pCount button", (b) => +b.dataset.count === st.count);
    press("#pScope button", (b) => b.dataset.scope === st.scope);
    $("pSheets").value = String(st.sheets); $("pPer").value = String(Math.min(st.per, st.numbers === "frac" ? 40 : 60));
    $("pSummary").textContent = summary(st);
    $("pNote").textContent = missed
      ? "Uses the misses saved on the kid’s own device."
      : standard(st) ? "★ Counts for best scores and the Hall of Fame."
        : "Practice only: not added to best scores or the Hall of Fame.";
    $("prSummary").textContent = sheetText(st);
    const ok = valid(st), link = linkFor(st);
    $("pLink").value = link;
    const go = $("pStart");
    go.href = link; go.setAttribute("aria-disabled", String(!ok)); go.classList.toggle("disabled", !ok);
    $("pCopy").disabled = !ok; $("pPrint").disabled = f === "range" && !rangeVals(st);
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage blocked: fine */ }
  }
  const set = (patch) => { Object.assign(st, patch); render(); $("pCopied").textContent = ""; };
  const on = (id, fn) => $(id).addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.disabled) fn(b); });

  on("pOp", (b) => set({ mode: b.dataset.mode }));
  on("pNum", (b) => set({ numbers: b.dataset.numbers }));
  on("pLvl", (b) => set({ level: +b.dataset.level }));
  on("pFocus", (b) => set({ focus: b.dataset.focus }));
  on("pClock", (b) => set({ clock: b.dataset.clock }));
  on("pLen", (b) => set({ len: +b.dataset.len }));
  on("pCount", (b) => set({ count: +b.dataset.count }));
  on("pScope", (b) => set({ scope: b.dataset.scope }));
  // quick starts: the row is a plain link to the kids' page (works without JS); tapping it also remembers the choice here,
  // so Print uses it next time. The small button copies that row's link.
  $("pQuick").addEventListener("click", async (e) => {
    const go = e.target.closest("a.qs-go"), cp = e.target.closest("button.qs-copy");
    if (go && QUICK[go.dataset.quick]) { Object.assign(st, quickState(go.dataset.quick)); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (x) { /* fine */ } return; }
    if (!cp || !QUICK[cp.dataset.quick]) return;
    const link = linkFor(quickState(cp.dataset.quick));
    const ok = await copyText(link);
    cp.textContent = ok ? "Copied" : "Copy failed";
    $("qsCopied").textContent = ok ? "Link copied: " + link : "Could not copy. Open the round and copy its address.";
    setTimeout(() => { cp.textContent = "Copy link"; }, 1600);
  });
  $("pTable").addEventListener("change", () => set({ table: +$("pTable").value }));
  $("pFact").addEventListener("change", () => set({ fact: +$("pFact").value }));
  for (const id of ["pLo", "pHi"]) $(id).addEventListener("input", () => set({ lo: $("pLo").value, hi: $("pHi").value }));
  $("pSheets").addEventListener("change", () => set({ sheets: +$("pSheets").value }));
  $("pPer").addEventListener("change", () => set({ per: +$("pPer").value }));
  $("pStart").addEventListener("click", (e) => { if (!valid(st)) e.preventDefault(); });
  $("pLink").addEventListener("focus", () => $("pLink").select());
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* fall back below */ }
    try {
      const ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.append(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  $("pCopy").addEventListener("click", async () => {
    const link = $("pLink").value;
    $("pLinkRow").hidden = false;
    const done = await copyText(link);
    if (!done) { $("pLink").focus(); $("pLink").select(); }
    $("pCopied").textContent = done ? "Link copied. Paste it in a message, class page or QR code." : "Select the link above and copy it.";
  });
  $("prChange").addEventListener("click", () => {
    $("pCustom").open = true;
    if (window.OMM.Tabs) window.OMM.Tabs.show("practice");
    $("pCustom").scrollIntoView({ block: "start" });
    const b = root.querySelector('#pOp [aria-pressed="true"]'); if (b) b.focus({ preventScroll: true });
  });
  $("pPrint").addEventListener("click", () => {
    const f = effFocus(st), r = rangeVals(st);
    if (f === "range" && !r) return;
    S.print({ mode: st.mode, level: st.level, numbers: st.numbers, table: f === "table" ? st.table : null, fact: f === "fact" ? st.fact : null, range: f === "range" ? r : null, sheets: st.sheets, per: st.per });
  });
  render();
  window.OMM.Panel = { state: st, set, query: () => query(st).toString(), quickLink: (k) => linkFor(quickState(k)) }; // for tests
})();
