// Shared by the kids' page and the parents & teachers page: small DOM helpers and printable worksheets
// (worksheets first, then their answer keys). Nothing here talks to the network.
(function () {
  "use strict";
  window.OMM = window.OMM || {};
  const P = window.OMM.Problems;

  function el(tag, attrs = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else n.setAttribute(k, v);
    }
    for (const k of kids) n.append(k);
    return n;
  }
  // "1/2 + 3/4 = 5/4" -> text with stacked fractions (top number over bottom number)
  // "94 2/3" (a whole number right before a fraction) is a mixed number: kept together, no gap
  function mathNodes(str) {
    const out = [], toks = String(str).split(" ");
    const fracEl = (m) => el("span", { class: "frac", role: "img", "aria-label": `${m[1]} over ${m[2]}` }, el("span", { class: "fn", text: m[1] }), el("span", { class: "fd", text: m[2] }));
    for (let i = 0; i < toks.length; i++) {
      const tok = toks[i];
      if (i) out.push(document.createTextNode(" "));
      const m = /^(\d+)\/(\d+)$/.exec(tok), nx = /^(\d+)\/(\d+)$/.exec(toks[i + 1] || "");
      if (m) out.push(fracEl(m));
      else if (/^\d+$/.test(tok) && nx) { out.push(el("span", { class: "mixed", "aria-label": `${tok} and ${nx[1]} over ${nx[2]}` }, el("span", { class: "mw", text: tok }), fracEl(nx))); i++; }
      else out.push(document.createTextNode(tok));
    }
    return out;
  }

  const withNumbers = (numbers) => (numbers === "frac" ? " with fractions" : numbers === "dec" ? " with decimals" : "");
  const labelFor = (op, numbers) => `${P.OPS[op].name}${withNumbers(numbers)}`;

  // sheets: array of problem arrays. Prints every worksheet, then every answer key.
  function build(sheets, title) {
    const sheet = document.getElementById("sheet"); sheet.replaceChildren();
    const many = sheets.length > 1;
    const page = (problems, n, withAnswers) => {
      const heading = many ? `${title} (sheet ${n + 1} of ${sheets.length})` : title;
      const pg = el("div", { class: "page" });
      pg.append(el("div", { class: "sheet-head" },
        el("h1", { text: heading }),
        el("p", { text: withAnswers ? "Answer key" : "Name ____________________   Date __________   Correct ____ / " + problems.length }),
        ...(problems.some((p) => p.kind === "frac") && !withAnswers ? [el("p", { class: "sheet-note", text: problems.some((p) => p.mixed) ? "Write each answer in simplest form, like 3 1/2 (not 7/2)." : "Write each answer in simplest form." })] : [])));
      const grid = el("ol", { class: "sheet-grid" + (problems.some((p) => p.kind === "frac") ? " fracs" : "") });
      problems.forEach((p) => grid.append(el("li", {}, el("span", {}, ...mathNodes(`${p.text} =`), " "), el("span", { class: "blank" }, ...(withAnswers ? mathNodes(String(p.answer)) : [])))));
      pg.append(grid, el("p", { class: "sheet-foot", text: "oneminmath.com · try it in one minute" }));
      return pg;
    };
    sheets.forEach((pr, i) => sheet.append(page(pr, i, false)));
    sheets.forEach((pr, i) => sheet.append(page(pr, i, true)));
  }

  // s: { mode, level, numbers, table, fact, range, sheets (1-10), per (problems per sheet) }
  function describe(s) {
    if (s.fact) return `${s.mode === "add" ? `${s.fact} + ?` : `? − ${s.fact}`} facts`;
    if (s.range) return `numbers ${s.range[0]} to ${s.range[1]}`;
    return `Level ${s.level}${s.table ? ` (${s.table}s)` : ""}: ${P.levelText(s.mode, s.level, s.numbers)}`;
  }
  function make(s) {
    const n = Math.max(1, Math.min(10, +s.sheets || 1));
    const per = s.numbers === "frac" ? Math.min(+s.per || 40, 40) : (+s.per || 60); // stacked fractions need more room
    const lists = [];
    for (let i = 0; i < n; i++) {
      const src = P.createSource({ mode: s.mode, level: s.level, numbers: s.numbers, table: s.table || null, fact: s.fact || null, range: s.range || null });
      const list = [];
      for (let k = 0; k < per; k++) list.push(src.next());
      lists.push(list);
    }
    build(lists, `${labelFor(s.mode, s.numbers)}, ${describe(s)}`);
    return lists;
  }
  function print(s) { make(s); window.print(); }

  window.OMM.Sheet = { el, mathNodes, build, make, print, labelFor, describe };
})();
