"use strict";
/* প্রক্ষেপণ ল্যাব — ১ম অংশ: পদার্থবিদ্যার হিসাব (phys) ও ক্যানভাসে আঁকা (Stage)। DOM-এর বাকি অংশ lab.js-এ। */
(function (S) {
  const D2R = Math.PI / 180;
  const bd = (s) => String(s).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
  const f2 = (n, d = 2) => { const r = +Number(n).toFixed(d); return Object.is(r, -0) ? "0" : String(r); };

  /* p = { v0 (m/s), th (ডিগ্রি), h0 (m), g (m/s²) } */
  function phys(p) {
    const th = p.th * D2R, vx = p.v0 * Math.cos(th), vy = p.v0 * Math.sin(th), g = p.g, h0 = p.h0 || 0;
    const T = Math.max((vy + Math.sqrt(vy * vy + 2 * g * h0)) / g, 0.01);
    const tm = Math.max(vy, 0) / g, H = h0 + (vy > 0 ? (vy * vy) / (2 * g) : 0);
    return { vx, vy, g, h0, T, tm, H, R: vx * T,
      at(t) { t = Math.min(Math.max(t, 0), T); const vyt = vy - g * t; return { t, x: vx * t, y: Math.max(0, h0 + vy * t - 0.5 * g * t * t), vx, vy: vyt, sp: Math.hypot(vx, vyt) }; } };
  }

  const COL = { sky: "#2f9bff", rose: "#ff5d7d", violet: "#7b61f2", sun: "#ffb21f", leaf: "#12b886" };
  const niceStep = (s) => [1, 2, 5, 10, 20, 50, 100, 200, 500].find((n) => n * s >= 46) || 1000;

  class Stage {
    constructor(host, o) {
      host.innerHTML = '<div class="stage"><canvas></canvas></div>';
      this.host = host; this.cv = host.querySelector("canvas"); this.cx = this.cv.getContext("2d");
      this.o = Object.assign({ vec: 0, comp: 0, strobe: 0, ghost: 0, drop: 0, apex: 1, trail: 1 }, o);
      this.p = { v0: 40, th: 45, h0: 0, g: 9.8 }; this.t = 0; this.playing = false; this.speed = 1;
      this.target = null; this.marks = []; this.xq = 0; this.onEnd = null; this.onTick = null; this.last = 0;
      new ResizeObserver(() => this.fit()).observe(host);
      const loop = (ts) => { this.step(ts); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
      this.fit();
    }
    get total() { const a = phys(this.p).T; return this.o.ghost ? Math.max(a, phys({ ...this.p, th: 90 - this.p.th }).T) : a; }
    set(p) { Object.assign(this.p, p); this.t = Math.min(this.t, this.total); this.draw(); }
    seek(t) { this.t = Math.min(Math.max(t, 0), this.total); this.draw(); this.onTick && this.onTick(this.t); }
    play() { if (this.t >= this.total - 1e-6) this.t = 0; this.playing = true; this.last = 0; }
    pause() { this.playing = false; }
    reset() { this.playing = false; this.t = 0; this.draw(); this.onTick && this.onTick(0); }
    step(ts) {
      if (!this.playing) return; if (!this.last) this.last = ts;
      const dt = Math.min((ts - this.last) / 1000, 0.05) * this.speed; this.last = ts; this.t += dt;
      if (this.t >= this.total) { this.t = this.total; this.playing = false; this.draw(); this.onTick && this.onTick(this.t); this.onEnd && this.onEnd(); return; }
      this.draw(); this.onTick && this.onTick(this.t);
    }
    fit() {
      const w = this.host.getBoundingClientRect().width; if (w < 50) return;
      const dpr = window.devicePixelRatio || 1; this.W = w; this.H = Math.max(250, Math.min(460, w * 0.56));
      this.cv.width = w * dpr; this.cv.height = this.H * dpr; this.cv.style.height = this.H + "px"; this.cx.setTransform(dpr, 0, 0, dpr, 0, 0); this.draw();
    }
    view() {
      const a = phys(this.p), all = [a]; if (this.o.ghost) all.push(phys({ ...this.p, th: 90 - this.p.th }));
      const tg = this.target;
      const X = Math.max(...all.map((e) => e.R), tg ? tg.x + 6 : 0, this.xq ? this.xq * 1.05 : 0, 15) * 1.1;
      const Y = Math.max(...all.map((e) => e.H), tg ? tg.y + 5 : 0, 6) * 1.25;
      const pl = 46, pb = 30, pt = 14, pr = 16;
      this.s = Math.min((this.W - pl - pr) / X, (this.H - pb - pt) / Y); this.ox = pl; this.oy = this.H - pb;
    }
    px(x) { return this.ox + x * this.s; } py(y) { return this.oy - y * this.s; }
    arrow(x0, y0, x1, y1, col, w = 2.5) {
      const c = this.cx, a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0); if (L < 3) return;
      c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - 9 * Math.cos(a - 0.4), y1 - 9 * Math.sin(a - 0.4)); c.lineTo(x1 - 9 * Math.cos(a + 0.4), y1 - 9 * Math.sin(a + 0.4)); c.closePath(); c.fill();
    }
    path(ph, upto, col, dash, w = 3) {
      const c = this.cx, n = 90, tEnd = Math.min(upto, ph.T); c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath();
      for (let i = 0; i <= n; i++) { const q = ph.at((tEnd * i) / n); i ? c.lineTo(this.px(q.x), this.py(q.y)) : c.moveTo(this.px(q.x), this.py(q.y)); }
      c.stroke(); c.setLineDash([]);
    }
    ball(q, col, r = 9) {
      const c = this.cx, x = this.px(q.x), y = this.py(q.y), gr = c.createRadialGradient(x - r / 3, y - r / 3, 1, x, y, r);
      gr.addColorStop(0, "#fff"); gr.addColorStop(0.35, col); gr.addColorStop(1, col); c.fillStyle = gr; c.strokeStyle = "#172046"; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
    }
    draw() {
      if (!this.W) return; this.view();
      const c = this.cx, p = this.p, A = phys(p), t = this.t, q = A.at(t), ink = (getComputedStyle(document.body).getPropertyValue("--ink") || "#172046").trim();
      c.clearRect(0, 0, this.W, this.H);
      c.fillStyle = "#35c46f"; c.fillRect(0, this.oy, this.W, this.H - this.oy); // মাটি
      // গ্রিড ও অক্ষ
      const st = niceStep(this.s); c.font = "600 11px 'Hind Siliguri',sans-serif"; c.fillStyle = ink; c.globalAlpha = 0.7; c.strokeStyle = ink; c.lineWidth = 0.6;
      for (let x = 0; x * this.s < this.W - this.ox; x += st) { c.beginPath(); c.setLineDash([2, 5]); c.moveTo(this.px(x), this.py(0)); c.lineTo(this.px(x), 6); c.stroke(); c.textAlign = "center"; c.fillText(bd(x), this.px(x), this.oy + 16); }
      for (let y = st; this.py(y) > 8; y += st) { c.beginPath(); c.moveTo(this.ox, this.py(y)); c.lineTo(this.W - 8, this.py(y)); c.stroke(); c.textAlign = "right"; c.fillText(bd(y), this.ox - 6, this.py(y) + 4); }
      c.setLineDash([]); c.globalAlpha = 1;
      c.fillStyle = ink; c.fillRect(0, this.oy, this.W, 2.5);
      if (A.h0 > 0) { c.fillStyle = "#c7a46a"; c.fillRect(this.px(-1.2), this.py(A.h0), this.px(0) - this.px(-1.2) + 2, this.oy - this.py(A.h0)); c.strokeStyle = ink; c.lineWidth = 2; c.strokeRect(this.px(-1.2), this.py(A.h0), this.px(0) - this.px(-1.2) + 2, this.oy - this.py(A.h0)); }
      // পুরোনো চেষ্টা
      this.marks.forEach((m) => this.path(phys(m), 99, "rgba(123,97,242,.35)", [4, 5], 2));
      // লক্ষ্য
      if (this.target) { const tg = this.target, X = this.px(tg.x), Y = this.py(tg.y);
        [["#fff", 2.5], [COL.rose, 1.8], ["#fff", 1.1], [COL.rose, 0.45]].forEach(([col, k]) => { c.fillStyle = col; c.strokeStyle = ink; c.lineWidth = 1.5; c.beginPath(); c.arc(X, Y, k * this.s, 0, 7); c.fill(); c.stroke(); });
        if (tg.y > 0) { c.fillStyle = "#c7a46a"; c.fillRect(X - 3, Y + 2.5 * this.s, 6, this.oy - Y - 2.5 * this.s); } }
      // ছায়া কোণ
      const B = this.o.ghost ? phys({ ...p, th: 90 - p.th }) : null;
      if (B) { this.path(B, B.T, COL.sun, [7, 6], 2.5); this.ball(B.at(t), COL.sun, 8); }
      // পুরো পথ (হালকা) + চলতি পথ
      if (this.o.preview !== 0) this.path(A, A.T, "rgba(47,155,255,.35)", [3, 6], 2); this.path(A, t, COL.sky, [], 3.5);
      // স্ট্রোবোস্কোপ
      if (this.o.strobe) { const dt = Math.max(0.1, +(A.T / 14).toFixed(2)); for (let k = dt; k <= t + 1e-9 && k <= A.T; k += dt) { const w = A.at(k);
        c.strokeStyle = "rgba(255,93,125,.45)"; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(this.px(w.x), this.py(w.y)); c.lineTo(this.px(w.x), this.oy); c.stroke(); c.setLineDash([]);
        c.fillStyle = COL.rose; c.beginPath(); c.arc(this.px(w.x), this.py(w.y), 4, 0, 7); c.fill(); } }
      // সর্বোচ্চ বিন্দু ও পাল্লা
      if (this.o.apex && A.vy > 0) { const m = A.at(A.tm); c.fillStyle = COL.sun; c.strokeStyle = ink; c.lineWidth = 1.5; c.beginPath(); c.arc(this.px(m.x), this.py(m.y), 5.5, 0, 7); c.fill(); c.stroke();
        c.fillStyle = ink; c.font = "700 12px 'Hind Siliguri',sans-serif"; c.textAlign = "center"; c.fillText("H = " + bd(f2(A.H, 1)) + " m", this.px(m.x), this.py(m.y) - 12); }
      if (this.o.apex) { c.fillStyle = ink; c.font = "700 12px 'Hind Siliguri',sans-serif"; c.textAlign = "center"; c.fillText("R = " + bd(f2(A.R, 1)) + " m", Math.min(this.px(A.R), this.W - 40), this.oy - 8); }
      if (this.xq) { c.strokeStyle = COL.violet; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(this.px(this.xq), this.oy); c.lineTo(this.px(this.xq), 8); c.stroke(); c.setLineDash([]);
        const w = A.at(this.xq / A.vx); if (this.xq / A.vx <= A.T) { c.fillStyle = COL.violet; c.beginPath(); c.arc(this.px(w.x), this.py(w.y), 6, 0, 7); c.fill(); } }
      // মুক্ত পতন (অনুভূমিক প্রাসের তুলনা)
      if (this.o.drop && A.h0 > 0) { const fy = Math.max(0, A.h0 - 0.5 * A.g * Math.min(t, A.T) ** 2), fx = -0.9;
        c.strokeStyle = "rgba(18,184,134,.7)"; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(this.px(fx), this.py(fy)); c.lineTo(this.px(q.x), this.py(q.y)); c.stroke(); c.setLineDash([]);
        this.ball({ x: fx, y: fy }, COL.leaf, 8); }
      // কামান
      const ang = p.th * D2R; c.save(); c.translate(this.px(0), this.py(A.h0)); c.rotate(-ang); c.fillStyle = "#44506f"; c.strokeStyle = ink; c.lineWidth = 2; c.fillRect(-4, -6, 32, 12); c.strokeRect(-4, -6, 32, 12); c.restore();
      c.fillStyle = "#44506f"; c.beginPath(); c.arc(this.px(0), this.py(A.h0), 9, 0, 7); c.fill(); c.stroke();
      // ভেক্টর
      const bx = this.px(q.x), by = this.py(q.y), k = this.s * 0.28;
      if (this.o.comp) { this.arrow(bx, by, bx + q.vx * k, by, COL.sky); this.arrow(bx, by, bx, by - q.vy * k, COL.rose); }
      if (this.o.vec) this.arrow(bx, by, bx + q.vx * k, by - q.vy * k, COL.violet, 3);
      this.ball(q, COL.rose);
    }
  }

  /* ছোট লেখচিত্র: kind = "x" | "y" | "vy" — সময়ের সাপেক্ষে */
  function drawGraph(cv, p, t, kind) {
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = 150; if (W < 50) return; cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + "px";
    const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const A = phys(p), ink = (getComputedStyle(document.body).getPropertyValue("--ink") || "#172046").trim();
    const f = (tt) => { const q = A.at(tt); return kind === "x" ? q.x : kind === "y" ? q.y : q.vy; };
    const vals = Array.from({ length: 61 }, (_, i) => f((A.T * i) / 60)), lo = Math.min(0, ...vals), hi = Math.max(0.1, ...vals);
    const X = (tt) => 34 + (tt / A.T) * (W - 46), Y = (v) => H - 20 - ((v - lo) / (hi - lo)) * (H - 36);
    c.strokeStyle = ink; c.globalAlpha = 0.5; c.lineWidth = 1; c.beginPath(); c.moveTo(34, 6); c.lineTo(34, H - 20); c.lineTo(W - 8, Y(0)); c.stroke(); c.globalAlpha = 1;
    c.fillStyle = ink; c.font = "600 11px 'Hind Siliguri',sans-serif"; c.textAlign = "right"; c.fillText(bd(f2(hi, 0)), 30, 14); c.fillText(bd(f2(lo, 0)), 30, H - 22); c.textAlign = "center"; c.fillText("t (s) → " + bd(f2(A.T, 1)), W - 44, H - 5);
    c.strokeStyle = kind === "vy" ? COL.rose : kind === "y" ? COL.sky : COL.leaf; c.lineWidth = 3; c.beginPath(); vals.forEach((v, i) => { const x = X((A.T * i) / 60); i ? c.lineTo(x, Y(v)) : c.moveTo(x, Y(v)); }); c.stroke();
    c.fillStyle = COL.sun; c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.arc(X(Math.min(t, A.T)), Y(f(Math.min(t, A.T))), 6, 0, 7); c.fill(); c.stroke();
  }

  /* ছোট UI সহায়ক (নতুন ল্যাবগুলো ব্যবহার করে) */
  const md = () => S.mdBook, $ = (id) => document.getElementById(id);
  const MB = (s) => String(s).split("<br>").map((q) => md().inline(q.split(/(\$[^$\n]+\$)/).map((x, i) => (i % 2 ? x : bd(x))).join(""))).join("<br>");
  const ui = { $, MB, val: (id) => +$(id).value,
    slider: (id, label, min, max, step, v, unit) => `<label class="sl"><span>${MB(label)} <b id="${id}-v">${bd(v)}</b> ${unit}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`,
    tog: (id, label, on) => `<label class="tg"><input type="checkbox" id="${id}"${on ? " checked" : ""}> ${MB(label)}</label>`,
    bind(ids, fn) { ids.forEach((id) => $(id).addEventListener("input", () => { const o = $(id + "-v"); if (o) o.textContent = bd($(id).value); fn(); })); },
    num: (e) => parseFloat(String(e).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(",", ".")),
    /* HiDPI ক্যানভাস: [ctx, W, H] */
    cv(c, H) { const d = window.devicePixelRatio || 1, W = c.clientWidth; if (W < 50) return null; c.width = W * d; c.height = H * d; c.style.height = H + "px"; const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); return [x, W, H]; },
    arrow(x, x0, y0, x1, y1, col, w = 3) { const a = Math.atan2(y1 - y0, x1 - x0); if (Math.hypot(x1 - x0, y1 - y0) < 4) return; x.strokeStyle = x.fillStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); x.beginPath(); x.moveTo(x1, y1); x.lineTo(x1 - 10 * Math.cos(a - 0.4), y1 - 10 * Math.sin(a - 0.4)); x.lineTo(x1 - 10 * Math.cos(a + 0.4), y1 - 10 * Math.sin(a + 0.4)); x.closePath(); x.fill(); },
    ink: () => (getComputedStyle(document.body).getPropertyValue("--ink") || "#172046").trim() };

  /* সব ল্যাবের অনুশীলন: items = [{q, ans, u, h:[হিন্ট], s:[ধাপ]}]; অগ্রগতি key-তে সংরক্ষিত */
  ui.practice = function (root, items, key) {
    const save = S.storage.readJSON(key, {}), { MB } = ui;
    const upd = () => { const n = Object.values(save).filter(Boolean).length; $(key + "-c").textContent = `${bd(n)} / ${bd(items.length)} ঠিক`; $(key + "-b").style.width = (100 * n) / items.length + "%"; };
    root.innerHTML = `<div class="progress c-rose"><strong id="${key}-c"></strong><div class="bar"><i id="${key}-b"></i></div></div><div class="stack">${items.map((p, i) => `<section class="sec c-${["sky", "rose", "sun", "violet", "leaf"][i % 5]} prob${save[i] ? " done" : ""}" data-i="${i}"><h2 class="sec-title"><span class="num">${bd(i + 1)}</span> সমস্যা</h2><p>${MB(p.q)}</p>
      <div class="row"><input class="ans" type="text" inputmode="decimal" placeholder="উত্তর" aria-label="উত্তর"> <b>${p.u}</b><button class="chip c-leaf on" data-a="chk">✅ যাচাই</button><button class="chip c-sun" data-a="hint">💡 হিন্ট</button><button class="chip c-sky" data-a="sol">📖 সমাধান</button></div><div class="fb" aria-live="polite"></div></section>`).join("")}</div>`;
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (!b) return; const sec = b.closest(".prob"), i = +sec.dataset.i, p = items[i], fb = sec.querySelector(".fb");
      if (b.dataset.a === "chk") { const v = ui.num(sec.querySelector(".ans").value);
        if (isNaN(v)) fb.textContent = "একটা সংখ্যা লেখো।"; else if (Math.abs(v - p.ans) <= Math.max(0.02 * Math.abs(p.ans), 0.05)) { save[i] = true; S.storage.writeJSON(key, save); sec.classList.add("done"); fb.textContent = `🎉 ঠিক! উত্তর ≈ ${bd(f2(p.ans))} ${p.u}`; upd(); } else fb.textContent = `🤔 মেলেনি${v > p.ans ? " — একটু বেশি" : " — একটু কম"}। হিন্ট নেবে?`; }
      if (b.dataset.a === "hint") { const k = Math.min(+sec.dataset.k || 0, p.h.length - 1); sec.dataset.k = k + 1; fb.innerHTML = "💡 " + MB(p.h[k]); }
      if (b.dataset.a === "sol") fb.innerHTML = `<div class="steps">${p.s.map((l) => `<p>${MB(l)}</p>`).join("")}<p><b>উত্তর: ${bd(f2(p.ans))} ${p.u}</b></p></div>`; });
    upd();
  };

  /* ট্যাব-ব্যবস্থা: TABS = [[key, emoji, নাম, রং]], BUILD = {key: (section) => api}; #hash দিয়ে চলে */
  ui.tabs = function (app, TABS, BUILD) {
    const made = {};
    app.insertAdjacentHTML("beforebegin", `<nav class="labtabs" id="labtabs" aria-label="ল্যাবের অংশ">${TABS.map(([k, e, t, c]) => `<button class="chip c-${c}" data-t="${k}">${e} ${t}</button>`).join("")}</nav>`);
    app.innerHTML = TABS.map(([k]) => `<section id="tab-${k}" hidden></section>`).join("");
    const go = (k) => { if (!BUILD[k]) k = TABS[0][0]; if (!made[k]) made[k] = BUILD[k]($("tab-" + k)) || {};
      TABS.forEach(([t]) => { $("tab-" + t).hidden = t !== k; }); document.querySelectorAll("#labtabs .chip").forEach((b) => b.classList.toggle("on", b.dataset.t === k));
      TABS.forEach(([t]) => made[t] && made[t].pause && t !== k && made[t].pause()); history.replaceState(null, "", "#" + k); scrollTo({ top: 0 }); };
    $("labtabs").onclick = (e) => { const t = e.target.dataset.t; if (t) go(t); };
    addEventListener("hashchange", () => go(location.hash.slice(1)));
    go(location.hash.slice(1));
    return go;
  };
  S.phyLab = { phys, Stage, drawGraph, bd, f2, D2R, COL, ui };
})((window.Study = window.Study || {}));
