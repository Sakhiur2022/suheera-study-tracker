"use strict";
/*
 * Full markdown for whole book chapters: headings, tables, nested lists, quotes,
 * figures (![caption](fig:name)), $math$ and **bold**. Pure function, no DOM access.
 * Study.mdBook.render(text, { figUrl }) -> { html, toc }
 * Study.mdBook.inline(text)              -> html for one short string (cards, bullets)
 */
(function (Study) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // --- LaTeX-lite: just the handful of commands the book uses --------------
  const SYM = { rightarrow: "→", times: "×", mu: "μ", AA: "Å", beta: "β", alpha: "α", equiv: "≡", "%": "%", ",": "\u2009", " ": " ", "-": "-" };
  function math(src, display) {
    if (Study.tex) return Study.tex.render(src, display); // physics pages load KaTeX (assets/vendor/katex)
    let s = src;
    for (let i = 0; i < 3; i++) s = s.replace(/\\text\{([^{}]*)\}/g, "$1");
    s = s.replace(/\\xrightarrow\{([^{}]*)\}/g, "→\u2060<sup>$1</sup>");
    s = s.replace(/\\([a-zA-Z]+|[%, \-])/g, (m, k) => (k in SYM ? SYM[k] : m));
    s = esc(s);
    s = s.replace(/_\{([^{}]*)\}|_([A-Za-z0-9])/g, (m, a, b) => `<sub>${a || b}</sub>`);
    s = s.replace(/\^\{([^{}]*)\}|\^([A-Za-z0-9+\-])/g, (m, a, b) => `<sup>${a || b}</sup>`);
    return s.replace(/[{}]/g, "");
  }

  function inline(text) {
    const keep = [];
    let s = String(text).replace(/\$([^$\n]+)\$/g, (m, x) => { keep.push(`<span class="math">${math(x)}</span>`); return `\u0000${keep.length - 1}\u0000`; });
    s = esc(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, "$1<em>$2</em>");
    return s.replace(/\u0000(\d+)\u0000/g, (m, i) => keep[+i]);
  }

  function render(text, opts) {
    const figUrl = (opts && opts.figUrl) || ((n) => n);
    let lines = String(text).split("\n");
    if (Study.tex) lines = lines.map((l) => (/^\s+\$\$/.test(l) ? l.trim() : l)); // physics: display math nested in lists
    const out = [], toc = [];
    let i = 0, hid = 0;

    const isTable = (l) => /^\s*\|/.test(l);
    const isFig = (l) => /^!\[[^\]]*\]\(fig:[^)]+\)\s*$/.test(l);
    const isList = (l) => /^\s*([*\-]|\d+\.)\s+/.test(l);
    const isBlock = (l) => /^(#{1,6}\s|---+\s*$|>|\$\$)/.test(l) || isTable(l) || isFig(l) || isList(l);

    function cells(row) { return row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()); }

    function table() {
      const head = cells(lines[i]); i += 2; // skip alignment row
      const rows = [];
      while (i < lines.length && isTable(lines[i])) rows.push(cells(lines[i++]));
      const label = (n) => esc((head[n] || "").replace(/[$*\\]/g, ""));
      return `<div class="tbl-wrap"><table class="bk-table"><thead><tr>${head.map((h) => `<th>${inline(h)}</th>`).join("")}</tr></thead><tbody>` +
        rows.map((r) => `<tr>${r.map((c, n) => `<td data-label="${label(n)}">${inline(c)}</td>`).join("")}</tr>`).join("") + "</tbody></table></div>";
    }

    function list() {
      // nested via indentation; one <ul>/<ol> per level
      const stack = []; let html = "";
      const close = (to) => { while (stack.length > to) { const t = stack.pop(); html += `</li></${t.tag}>`; } };
      while (i < lines.length && isList(lines[i])) {
        const m = lines[i].match(/^(\s*)([*\-]|\d+\.)\s+(.*)$/);
        const indent = Math.floor(m[1].length / 2), tag = /\d/.test(m[2]) ? "ol" : "ul";
        const depth = Math.min(indent, stack.length);
        if (depth < stack.length) { close(depth + 1); html += "</li><li>"; }
        else if (stack.length && depth === stack.length) { stack.push({ tag }); html += `<${tag}><li>`; }
        else if (stack.length) { html += "</li><li>"; }
        else { stack.push({ tag }); html += `<${tag}><li>`; }
        html += inline(m[3]); i++;
      }
      close(0);
      return `<div class="bk-list">${html}</div>`;
    }

    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) { i++; continue; }
      let m;
      if ((m = l.match(/^(#{1,6})\s+(.*)$/))) {
        const lv = m[1].length, id = "h-" + hid++;
        toc.push({ id, level: lv, text: m[2].replace(/[*`]/g, "") });
        out.push(`<h${lv} id="${id}" class="bk-h">${inline(m[2])}</h${lv}>`); i++;
      } else if (/^---+\s*$/.test(l)) { out.push("<hr>"); i++; }
      else if (isFig(l)) {
        const figs = [];
        while (i < lines.length && (isFig(lines[i]) || !lines[i].trim())) {
          const f = lines[i].match(/^!\[([^\]]*)\]\(fig:([^)]+)\)/);
          if (f) figs.push(`<figure class="bk-fig"><img src="${figUrl(f[2])}" alt="${esc(f[1])}" loading="lazy" data-zoom><figcaption>${esc(f[1])}</figcaption></figure>`);
          i++;
        }
        out.push(`<div class="bk-figs n${Math.min(figs.length, 4)}">${figs.join("")}</div>`);
      } else if (isTable(l) && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] || "")) out.push(table());
      else if (/^\$\$/.test(l)) {
        let body = l.replace(/^\$\$/, "");
        if (!/\$\$\s*$/.test(body)) { i++; while (i < lines.length && !/\$\$/.test(lines[i])) body += " " + lines[i++]; body += " " + (lines[i] || ""); }
        out.push(`<div class="bk-math">${math(body.replace(/\$\$\s*$/, ""), true)}</div>`); i++;
      } else if (/^>/.test(l)) {
        const q = [];
        while (i < lines.length && /^>/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
        out.push(`<blockquote class="bk-note">${q.map(inline).join("<br>")}</blockquote>`);
      } else if (isList(l)) out.push(list());
      else {
        const p = [];
        while (i < lines.length && lines[i].trim() && !isBlock(lines[i])) p.push(lines[i++]);
        if (!p.length) { p.push(lines[i++]); }
        out.push(`<p>${p.map(inline).join("<br>")}</p>`);
      }
    }
    return { html: out.join("\n"), toc };
  }

  Study.mdBook = { render, inline };
})((window.Study = window.Study || {}));
