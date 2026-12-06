"use strict";
/* LaTeX-lite -> HTML for physics/maths text: \frac \sqrt \vec \hat \bar \text \left\right \tag, ^ _ (with stacking), Greek & symbols.
 * Study.tex.render(src) -> html. Loaded only by pages that need it; markdown-full.js uses it when present. */
(function (S) {
  const SYM = { Delta: "Δ", theta: "θ", omega: "ω", alpha: "α", varphi: "φ", pi: "π", mu: "μ", beta: "β", AA: "Å", infty: "∞", sum: "∑", int: "∫", circ: "°", cdot: "·",
    Rightarrow: "⟹", times: "×", pm: "±", propto: "∝", to: "→", rightarrow: "→", implies: "⟹", therefore: "∴", equiv: "≡", quad: "\u2003", ",": "\u2009", ";": "\u2002", " ": " ", "%": "%" };
  const OPS = new Set(["=", "+", "−", "×", "±", "∝", "⟹", "→", "≡", "<", ">"]);
  const FN = new Set(["sin", "cos", "tan", "ln", "lim", "max", "min", "log"]);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const op = (c) => `<span class="op">${esc(c)}</span>`;

  function render(src) {
    let i = 0;
    const raw = () => { let d = 0, s = ""; i++; while (i < src.length) { const c = src[i++]; if (c === "{") d++; else if (c === "}") { if (!d) break; d--; } s += c; } return s; };
    const group = () => { i++; const h = seq(); i++; return h; };
    const name = () => { const m = /^[a-zA-Z]+/.exec(src.slice(i)); if (m) { i += m[0].length; return m[0]; } return src[i++] || ""; };
    function arg() { while (src[i] === " ") i++; if (src[i] === "{") return group(); return atom(); }
    function seq() { let o = ""; while (i < src.length && src[i] !== "}") o += atom(); return o; }
    function script(first) { // ^ and _ , stacked when both follow each other
      let sup = "", sub = ""; const take = (c) => { i++; const a = arg(); if (c === "^") sup = a; else sub = a; };
      take(first); const n = src[i]; if ((n === "^" || n === "_") && n !== first) take(n);
      if (sup && sub) return `<span class="ss"><sup>${sup}</sup><sub>${sub}</sub></span>`;
      return sup ? `<sup>${sup}</sup>` : `<sub>${sub}</sub>`;
    }
    function atom() {
      const c = src[i];
      if (c === "{") return group();
      if (c === "^" || c === "_") return script(c);
      if (c === " ") { i++; return ""; }
      if (c !== "\\") { i++; if (/[a-zA-Z]/.test(c)) return `<i>${c}</i>`; const ch = c === "-" ? "−" : c; return OPS.has(ch) ? op(ch) : esc(ch); }
      i++; const n = name();
      switch (n) {
        case "frac": { const a = arg(), b = arg(); return `<span class="fr"><span class="nu">${a}</span><span class="de">${b}</span></span>`; }
        case "sqrt": return `<span class="sq">√<span class="rad">${arg()}</span></span>`;
        case "vec": return `<span class="ac" data-a="→">${arg()}</span>`;
        case "hat": return `<span class="ac" data-a="^">${arg()}</span>`;
        case "bar": return `<span class="ac bar">${arg()}</span>`;
        case "text": return esc(raw());
        case "tag": return `<span class="eqno">(${esc(raw())})</span>`;
        case "left": case "right": { const d = src[i++]; return d === "." ? "" : esc(d === "\\" ? name() : d); }
        default:
          if (FN.has(n)) return `<span class="fn">${n}</span>`;
          if (n in SYM) { const s = SYM[n]; return OPS.has(s) ? op(s) : esc(s); }
          return esc("\\" + n);
      }
    }
    let out = ""; while (i < src.length) { if (src[i] === "}") { i++; continue; } out += atom(); }
    return out;
  }
  S.tex = { render };
})((window.Study = window.Study || {}));
