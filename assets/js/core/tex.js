"use strict";
/* KaTeX অ্যাডাপ্টার (assets/vendor/katex)। Study.tex.render(src, display) → HTML। \tag শুধু display-তে চলে; ইনলাইনে (X) সাধারণ লেখা হয়ে যায়। */
(function (S) {
  function render(src, display) {
    let s = String(src);
    if (!display) s = s.replace(/\\tag\{([^}]*)\}/g, "\\quad\\text{($1)}").replace(/\\frac(?![a-zA-Z])/g, "\\dfrac"); // ইনলাইনেও বড়ো ভগ্নাংশ — পড়তে সুবিধা
    try { return window.katex.renderToString(s, { displayMode: !!display, throwOnError: true, strict: "ignore", trust: false, output: "html" }); }
    catch (e) { console.warn("KaTeX:", e.message, s); return `<span class="tex-err" title="${String(e.message).replace(/"/g, "&quot;")}">${s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]))}</span>`; }
  }
  S.tex = { render };
})((window.Study = window.Study || {}));
