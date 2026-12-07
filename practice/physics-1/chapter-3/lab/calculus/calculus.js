"use strict";
/* অন্তরীকরণ ল্যাব — গাড়ি আর লেখচিত্র। ট্যাব: পাঠ (৬ ধাপ) · গ্রাফ-জুটি গেম · অনুশীলন
 * ফাংশন = বহুপদী, সহগ [c0, c1, c2, c3]; s → v → a ঢালের মাধ্যমে */
(function (S) {
  const { ui, bd, f2, COL } = S.phyLab, { $, MB, val, slider, bind, cv, arrow, ink } = ui;
  const ev = (c, t) => c.reduce((s, k, i) => s + k * t ** i, 0), der = (c) => c.slice(1).map((k, i) => k * (i + 1)), integ = (c) => [0, ...c.map((k, i) => k / (i + 1))];
  const PRE = [["$s = t^2$ (স্টার্ট থেকে বাড়ছে)", [0, 0, 1, 0], 10], ["$s = 24t - 4t^2$ (থেমে উল্টো দিকে)", [0, 24, -4, 0], 6], ["$s = 3t - 4t^2 + 6t^3$", [0, 3, -4, 6], 3], ["$s = 5t$ (সমবেগ)", [0, 5, 0, 0], 10]];

  /* ---------- আঁকার সহায়ক ---------- */
  function plot(x, box, c, tmax, col, o = {}) {      // box = [x0,y0,w,h]; o: {t, tan, sec, area, lo, hi, label}
    const [bx, by, bw, bh] = box, I = ink(), vals = Array.from({ length: 81 }, (_, i) => ev(c, (tmax * i) / 80)), lo = o.lo ?? Math.min(0, ...vals), hi = o.hi ?? Math.max(0.01, ...vals), pad = (hi - lo) * 0.1 || 1;
    const X = (t) => bx + 34 + (t / tmax) * (bw - 46), Y = (v) => by + bh - 22 - ((v - (lo - (lo < 0 ? pad : 0))) / (hi + pad - (lo - (lo < 0 ? pad : 0)))) * (bh - 32);
    x.strokeStyle = I; x.globalAlpha = 0.5; x.lineWidth = 1.2; x.beginPath(); x.moveTo(bx + 34, by + 4); x.lineTo(bx + 34, by + bh - 22); x.moveTo(bx + 34, Y(0)); x.lineTo(bx + bw - 8, Y(0)); x.stroke(); x.globalAlpha = 1;
    x.fillStyle = I; x.font = "600 11px 'Hind Siliguri',sans-serif"; x.textAlign = "right"; x.fillText(bd(f2(hi, 0)), bx + 30, by + 14); if (lo < 0) x.fillText(bd(f2(lo, 0)), bx + 30, by + bh - 22); x.textAlign = "left"; x.fillText(o.label || "", bx + 40, by + 14); x.textAlign = "right"; x.fillText("t(s)", bx + bw - 6, by + bh - 6);
    const t = o.t;
    if (o.area && t != null) { x.fillStyle = "rgba(255,178,31,.5)"; x.beginPath(); x.moveTo(X(0), Y(0)); for (let i = 0; i <= 40; i++) { const u = (t * i) / 40; x.lineTo(X(u), Y(ev(c, u))); } x.lineTo(X(t), Y(0)); x.closePath(); x.fill(); }
    x.strokeStyle = "rgba(23,32,70,.18)"; x.lineWidth = 3; x.beginPath(); vals.forEach((v, i) => (i ? x.lineTo(X((tmax * i) / 80), Y(v)) : x.moveTo(X(0), Y(v)))); x.stroke();
    x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); const te = t == null ? tmax : t, n = Math.max(2, Math.round((te / tmax) * 80)); for (let i = 0; i <= n; i++) { const u = (te * i) / n; i ? x.lineTo(X(u), Y(ev(c, u))) : x.moveTo(X(u), Y(ev(c, u))); } x.stroke();
    if (t != null) { const px = X(t), py = Y(ev(c, t));
      if (o.sec) { const dt = Math.min(o.sec, tmax - t) || 0.01, qx = X(t + dt), qy = Y(ev(c, t + dt)); x.strokeStyle = COL.sun; x.lineWidth = 3.5; x.setLineDash([8, 5]); x.beginPath(); x.moveTo(px - (qx - px) * 0.6, py - (qy - py) * 0.6); x.lineTo(qx + (qx - px) * 0.6, qy + (qy - py) * 0.6); x.stroke(); x.setLineDash([]); x.fillStyle = COL.sun; x.beginPath(); x.arc(qx, qy, 6, 0, 7); x.fill(); }
      if (o.tan) { const m = ev(der(c), t), dx = tmax * 0.2; x.strokeStyle = I; x.lineWidth = 2.5; x.beginPath(); x.moveTo(X(t - dx), Y(ev(c, t) - m * dx)); x.lineTo(X(t + dx), Y(ev(c, t) + m * dx)); x.stroke(); }
      x.strokeStyle = COL.violet; x.lineWidth = 1.5; x.setLineDash([3, 4]); x.beginPath(); x.moveTo(px, Y(0)); x.lineTo(px, py); x.stroke(); x.setLineDash([]); x.fillStyle = COL.sun; x.strokeStyle = I; x.lineWidth = 2.5; x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill(); x.stroke(); }
  }
  function car(x, W, y0, h, c, tmax, t) {   // রাস্তায় গাড়ি + স্পিডোমিটার
    const smax = Math.max(1, ...Array.from({ length: 41 }, (_, i) => Math.abs(ev(c, (tmax * i) / 40)))), I = ink(), sx = (s) => 40 + (Math.max(0, s) / smax) * (W - 130), ground = y0 + h - 28;
    const g = x.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, "#7dd3fc"); g.addColorStop(1, "#e0f2fe"); x.fillStyle = g; x.fillRect(0, y0, W, h);
    x.fillStyle = "#475569"; x.fillRect(0, ground, W, 26); x.strokeStyle = "#fff"; x.lineWidth = 3; x.setLineDash([14, 12]); x.beginPath(); x.moveTo(0, ground + 13); x.lineTo(W, ground + 13); x.stroke(); x.setLineDash([]);
    x.fillStyle = "#fff"; x.font = "600 11px 'Hind Siliguri',sans-serif"; x.textAlign = "center"; const st = [1, 2, 5, 10, 20, 50, 100].find((n) => (n / smax) * (W - 130) >= 46) || 100; for (let s = 0; s <= smax; s += st) { x.fillStyle = I; x.fillRect(sx(s) - 1, ground - 6, 2, 6); x.fillText(bd(s), sx(s), ground - 10); }
    const cx = sx(ev(c, t)), cy = ground - 10; x.save(); x.translate(cx, cy); x.fillStyle = "#ef4444"; x.strokeStyle = I; x.lineWidth = 3; x.beginPath(); x.roundRect(-26, -22, 52, 20, 7); x.fill(); x.stroke(); x.fillStyle = "#bae6fd"; x.beginPath(); x.roundRect(-12, -36, 26, 16, 5); x.fill(); x.stroke(); x.fillStyle = "#1e293b"; [-15, 15].forEach((a) => { x.beginPath(); x.arc(a, -2, 8, 0, 7); x.fill(); }); x.restore();
    // স্পিডোমিটার
    const v = ev(der(c), t), vmax = Math.max(1, ...Array.from({ length: 41 }, (_, i) => Math.abs(ev(der(c), (tmax * i) / 40)))), dx = W - 50, dy = y0 + 54; x.fillStyle = "#fff"; x.strokeStyle = I; x.lineWidth = 3; x.beginPath(); x.arc(dx, dy, 38, 0, 7); x.fill(); x.stroke();
    x.strokeStyle = "#cbd5e1"; x.lineWidth = 6; x.beginPath(); x.arc(dx, dy, 28, PI_, 2 * PI_ - 0); x.stroke(); const ang = PI_ + (Math.min(1, Math.abs(v) / vmax)) * PI_; x.strokeStyle = COL.rose; x.lineWidth = 4; x.beginPath(); x.moveTo(dx, dy); x.lineTo(dx + 26 * Math.cos(ang), dy + 26 * Math.sin(ang)); x.stroke();
    x.fillStyle = I; x.font = "700 12px 'Hind Siliguri',sans-serif"; x.textAlign = "center"; x.fillText("v=" + bd(f2(v, 1)), dx, dy + 22);
  }
  const PI_ = Math.PI;

  /* ===================== পাঠ ===================== */
  const T10 = [0, 0, 1, 0];
  const STEPS = [
    { t: "১) গাড়ি কতদূর গেল?", f: { road: 1, s: 1 }, txt: "গাড়িটি স্থির অবস্থান থেকে ছাড়ছে। ▶ চাপো — নিচের লেখে দেখো, **অবস্থান** $s$ সময়ের সাথে কীভাবে বাড়ছে। প্রথমে ধীরে, পরে ঢালু হয়ে যাচ্ছে — মানে গাড়ি **দ্রুত হচ্ছে**।", info: (t) => `$t = ${f2(t)}\\text{ s}$ ⟹ $s = ${f2(ev(T10, t))}\\text{ m}$` },
    { t: "২) লেখের ঢালই গতি", f: { road: 1, s: 1, tan: 1 }, sl: [["t", "সময় $t$", 0, 10, 0.1, "s"]], txt: "কালো সরলরেখাটি এই বিন্দুতে লেখের **স্পর্শক**। যত **খাড়া**, গাড়ি তত **দ্রুত** — স্পিডোমিটারের কাঁটা দেখো! অর্থাৎ **ঢাল = বেগ $v = \\frac{ds}{dt}$**।", info: (t) => `ঢাল $= \\frac{ds}{dt} = 2t = ${f2(2 * t)}\\text{ ms}^{-1}$` },
    { t: "৩) $\\Delta t$ ছোট করলে ঠিক গতি", f: { road: 1, s: 1, sec: 1 }, sl: [["t", "সময় $t$", 0, 9, 0.1, "s"], ["dt", "ব্যবধান $\\Delta t$", 0.05, 5, 0.05, "s"]], txt: "কমলা ছেদক-রেখা দুটি বিন্দু যোগ করে — ঢাল $\\frac{\\Delta s}{\\Delta t}$ = **গড় বেগ**। $\\Delta t$ কমাও: ছেদক ক্রমে স্পর্শক হয়ে যায়, গড় বেগ হয়ে যায় **তাৎক্ষণিক বেগ**। একেই বলে অন্তরীকরণ।", info: (t, dt) => `$\\frac{\\Delta s}{\\Delta t} = ${f2((ev(T10, t + dt) - ev(T10, t)) / dt, 3)}$ → $v = ${f2(2 * t, 3)}$` },
    { t: "৪) বেগ–সময় লেখ", f: { road: 1, s: 1, v: 1 }, sl: [["t", "সময় $t$", 0, 10, 0.1, "s"]], txt: "প্রতিটি মুহূর্তের ঢাল নিয়ে নতুন লেখ আঁকলে পাই **বেগ–সময়** লেখ। এখানেও ঢাল দেখো — সেটিই **ত্বরণ $a = \\frac{dv}{dt}$**। এখানে সরলরেখা, ঢাল ধ্রুবক ⟹ সমত্বরণ।", info: (t) => `$v = ${f2(2 * t)}\\text{ ms}^{-1}$, $a = \\frac{dv}{dt} = 2\\text{ ms}^{-2}$` },
    { t: "৫) উল্টো পথ: ক্ষেত্রফল = দূরত্ব", f: { road: 1, s: 1, v: 1, area: 1 }, sl: [["t", "সময় $t$", 0, 10, 0.1, "s"]], txt: "কমলা ক্ষেত্রফল = বেগ–সময় লেখের নিচের জায়গা। সেটি ঠিক ওপরের $s$-এর মানের সমান! তাই **ক্ষেত্রফল = সরণ**। (যোগজীকরণ = অন্তরীকরণের উল্টো)", info: (t) => `ক্ষেত্রফল $= \\frac{1}{2} \\times ${f2(t)} \\times ${f2(2 * t)} = ${f2(t * t)}\\text{ m}$ $= s$` },
    { t: "৬) নিজে বদলাও", f: { road: 1, s: 1, v: 1, tan: 1 }, pre: 1, sl: [["t", "সময় $t$", 0, 10, 0.1, "s"]], txt: "অন্য গতি বেছে নাও। দেখো কখন কাঁটা শূন্যে যায় ($v = 0$) — তখন $s$-লেখের স্পর্শক সমতল। বেগ ঋণাত্মক মানে গাড়ি উল্টো দিকে ফিরছে।", info: (t, dt, c) => `$v = ${f2(ev(der(c), t))}\\text{ ms}^{-1}$, $a = ${f2(ev(der(der(c)), t))}\\text{ ms}^{-2}$` },
  ];
  function lesson(root) {
    root.innerHTML = `<div class="lab-grid"><div><div class="stage kstage"><canvas id="kC"></canvas></div><div class="ctl"><button class="chip c-rose on" id="kGo">▶ চালাও</button><button class="chip" id="kRs">↺</button></div></div>
      <aside class="lpanel c-sky"><div class="dots" id="kDots"></div><h2 id="kT"></h2><p id="kTxt"></p><div class="live" id="kInfo"></div><div id="kPre"></div><div id="kSl"></div><div class="row"><button class="chip" id="kPrev">← আগের</button><button class="chip c-sky on" id="kNext">পরের →</button></div></aside></div>`;
    const L = { i: 0, t: 0, dt: 2, play: false, c: T10, tm: 10, last: 0 };
    const draw = () => { const s = STEPS[L.i], g = cv($("kC"), 120 + 190 + (s.f.v ? 190 : 0)); if (!g) return; const [x, W, H] = g, c = L.c, tm = L.tm;
      car(x, W, 0, 120, c, tm, L.t);
      plot(x, [0, 124, W, 186], c, tm, COL.sky, { t: L.t, tan: s.f.tan, sec: s.f.sec && L.dt, label: "অবস্থান s (m)" });
      if (s.f.v) plot(x, [0, 314, W, 186], der(c), tm, COL.rose, { t: L.t, tan: s.f.v && L.i >= 3 && !s.pre, area: s.f.area, label: "বেগ v (m/s)" });
      $("kInfo").innerHTML = MB(s.info(L.t, L.dt, c)); };
    const frame = (ts) => { if (L.play) { if (!L.last) L.last = ts; L.t += Math.min((ts - L.last) / 1000, 0.05); L.last = ts; if (L.t >= L.tm) { L.t = L.tm; L.play = false; $("kGo").textContent = "▶ আবার"; } sync(); draw(); } requestAnimationFrame(frame); };
    const sync = () => { const e = $("kt"); if (e) { e.value = L.t; $("kt-v").textContent = bd(f2(L.t, 1)); } };
    const render = () => { const s = STEPS[L.i]; if (!s.pre) { L.c = T10; L.tm = 10; } L.t = s.sl ? 4 : 0; L.dt = 2; L.play = false; $("kGo").textContent = "▶ চালাও";
      $("kT").innerHTML = MB(s.t); $("kTxt").innerHTML = MB(s.txt); $("kDots").innerHTML = STEPS.map((_, k) => `<i class="${k === L.i ? "on" : ""}"></i>`).join("");
      $("kPre").innerHTML = s.pre ? `<label class="sl"><span>গতির ধরন</span><select id="kp">${PRE.map(([n], i) => `<option value="${i}">${n.replace(/\$/g, "")}</option>`).join("")}</select></label>` : "";
      if (s.pre) $("kp").onchange = (e) => { const p = PRE[+e.target.value]; L.c = p[1]; L.tm = p[2]; L.t = Math.min(L.t, L.tm); $("kt").max = L.tm; draw(); };
      $("kSl").innerHTML = (s.sl || []).map(([k, lb, mn, mx, st, u]) => slider(k === "t" ? "kt" : "kdt", lb, mn, mx, st, k === "t" ? L.t : L.dt, u)).join("");
      if ($("kt")) bind(["kt"], () => { L.t = val("kt"); L.play = false; draw(); }); if ($("kdt")) bind(["kdt"], () => { L.dt = val("kdt"); draw(); });
      $("kPrev").disabled = !L.i; $("kNext").textContent = L.i === STEPS.length - 1 ? "🏆 গেম খেলো" : "পরের →"; draw(); };
    $("kGo").onclick = () => { if (L.t >= L.tm) L.t = 0; L.play = !L.play; L.last = 0; $("kGo").textContent = L.play ? "⏸ থামাও" : "▶ চালাও"; };
    $("kRs").onclick = () => { L.t = 0; L.play = false; $("kGo").textContent = "▶ চালাও"; sync(); draw(); };
    $("kPrev").onclick = () => { L.i--; render(); }; $("kNext").onclick = () => { if (L.i === STEPS.length - 1) location.hash = "#game"; else { L.i++; render(); } };
    new ResizeObserver(draw).observe($("kC").parentNode); requestAnimationFrame(frame); render(); return { pause() { L.play = false; } };
  }

  /* ===================== গেম: গ্রাফ-জুটি ===================== */
  const POOL = [[0, 0, 1, 0], [0, 12, -1, 0], [0, 0, 0, 0.1], [0, 2, 0.4, 0], [0, 10, -2, 0.2], [0, 0, 0.5, -0.04], [0, 6, 0.3, -0.05], [0, 20, -3, 0]];
  const NM = ["s", "v", "a"], NB = { s: "অবস্থান–সময়", v: "বেগ–সময়", a: "ত্বরণ–সময়" };
  function game(root) {
    const KEY = "phy1-ch3-calc-v2", sv = S.storage.readJSON(KEY, { best: 0 }), R = { n: 0, ok: 0, q: null };
    root.innerHTML = `<div class="lab-grid"><div><div class="graphbox"><h3 class="gh" id="gQ"></h3><canvas id="gMain"></canvas></div><div class="opts" id="gOpts"></div><p class="msg" id="gMsg"></p></div>
      <aside class="lpanel c-rose"><h2>🏆 গ্রাফ-জুটি</h2><p class="muted">দেওয়া লেখের **ঢাল** দেখে বলো — তার অন্তরক (পরের ধাপ) কোন লেখটি? 💡 ঢাল ধনাত্মক হলে নতুন লেখ ওপরে, ঋণাত্মক হলে নিচে, সমতল হলে শূন্যে।</p><div class="live" id="gScore"></div><button class="chip c-rose on" id="gNext">▶ নতুন প্রশ্ন</button></aside></div>`;
    const mini = (cv_, c, tm, col) => { const g = cv(cv_, 110); if (!g) return; const [x, W, H] = g, vals = Array.from({ length: 41 }, (_, i) => ev(c, (tm * i) / 40)), lo = Math.min(0, ...vals), hi = Math.max(0.001, ...vals), pad = (hi - lo) * 0.12 || 1;
      const X = (t) => 10 + (t / tm) * (W - 20), Y = (v) => H - 10 - ((v - lo + pad * (lo < 0 ? 1 : 0)) / (hi - lo + pad * (lo < 0 ? 2 : 1))) * (H - 20); x.strokeStyle = "rgba(23,32,70,.4)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(10, 6); x.lineTo(10, H - 10); x.moveTo(10, Y(0)); x.lineTo(W - 6, Y(0)); x.stroke();
      x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); vals.forEach((v, i) => (i ? x.lineTo(X((tm * i) / 40), Y(v)) : x.moveTo(X(0), Y(v)))); x.stroke(); };
    const ask = () => { const c = POOL[Math.floor(Math.random() * POOL.length)], tm = 8, kind = R.n % 2 === 0 ? 0 : 1, f = kind ? der(c) : c;   // 0: s দেওয়া → v; 1: v দেওয়া → a
      const ds = der(f), opts = [{ c: ds, ok: 1, n: kind ? "a" : "v" }, { c: f, n: kind ? "v" : "s" }, { c: kind ? integ(f) : der(ds), n: kind ? "s" : "a" }];
      opts.sort(() => Math.random() - 0.5); R.q = { opts, f, tm, kind }; $("gQ").innerHTML = `এটি <b>${NB[NM[kind]]}</b> লেখ — তাহলে <b>${NB[NM[kind + 1]]}</b> লেখ কোনটি?`; $("gMsg").textContent = "";
      requestAnimationFrame(() => { mini($("gMain"), f, tm, kind ? COL.rose : COL.sky); $("gOpts").innerHTML = opts.map((_, i) => `<button class="opt" data-i="${i}"><canvas></canvas></button>`).join(""); document.querySelectorAll("#gOpts .opt canvas").forEach((cc, i) => mini(cc, opts[i].c, tm, kind ? COL.leaf : COL.rose)); }); };
    const score = () => { $("gScore").innerHTML = MB(`প্রশ্ন ${bd(R.n)} · ঠিক ${bd(R.ok)} · সেরা ${bd(sv.best)}`); };
    $("gOpts").onclick = (e) => { const b = e.target.closest(".opt"); if (!b || b.dataset.done || !R.q) return; const o = R.q.opts[+b.dataset.i]; document.querySelectorAll("#gOpts .opt").forEach((x) => (x.dataset.done = 1)); R.n++;
      if (o.ok) { R.ok++; b.classList.add("ok"); $("gMsg").textContent = "🎉 ঠিক! ঢাল ধরে অন্তরক পাওয়া যায়।"; } else { b.classList.add("no"); document.querySelectorAll("#gOpts .opt").forEach((x, i) => R.q.opts[i].ok && x.classList.add("ok")); $("gMsg").textContent = "😅 ওটা নয় — সবুজটিই সঠিক: মূল লেখের ঢাল মিলিয়ে দেখো।"; }
      sv.best = Math.max(sv.best, R.ok); S.storage.writeJSON(KEY, sv); score(); };
    $("gNext").onclick = ask; new ResizeObserver(() => R.q && ask_redraw()).observe(root); const ask_redraw = () => { if (!R.q) return; mini($("gMain"), R.q.f, R.q.tm, R.q.kind ? COL.rose : COL.sky); document.querySelectorAll("#gOpts .opt canvas").forEach((cc, i) => mini(cc, R.q.opts[i].c, R.q.tm, R.q.kind ? COL.leaf : COL.rose)); };
    score(); ask();
  }

  /* ===================== অনুশীলন ===================== */
  function practice(root) {
    ui.practice(root, [
      { q: "একটি গাড়ি $s = \\left(\\frac{1}{2}t^2 + 20t\\right)\\text{ m}$ সূত্র অনুযায়ী চলছে। $180\\text{ s}$ পর বেগ কত? (উদাহরণ ৩.১.১)", ans: 200, u: "m/s", h: ["বেগ $v = \\frac{ds}{dt}$।", "$\\frac{d}{dt}\\left(\\frac{1}{2}t^2\\right) = t$ এবং $\\frac{d}{dt}(20t) = 20$।"], s: ["$v = t + 20 = 180 + 20 = 200\\text{ ms}^{-1}$"] },
      { q: "$x = 24t - 4t^2$ হলে $t = 2\\text{ s}$-এ তাৎক্ষণিক বেগ কত?", ans: 8, u: "m/s", h: ["$x$-কে $t$ দিয়ে অন্তরীকরণ করো।"], s: ["$v = \\frac{dx}{dt} = 24 - 8t$", "$v(2) = 24 - 16 = 8\\text{ ms}^{-1}$"] },
      { q: "$x = 24t - 4t^2$ হলে $t = 1\\text{ s}$ থেকে $t = 2\\text{ s}$ পর্যন্ত গড় বেগ কত?", ans: 12, u: "m/s", h: ["গড় বেগ $= \\frac{\\Delta x}{\\Delta t}$ — আগে $x(1)$ ও $x(2)$ বের করো।"], s: ["$x_1 = 20$, $x_2 = 32$", "$\\bar{v} = \\frac{32 - 20}{2 - 1} = 12\\text{ ms}^{-1}$"] },
      { q: "$S = 3t - 4t^2 + 6t^3$ হলে $3\\text{ s}$ পর বেগ কত?", ans: 141, u: "m/s", h: ["$v = \\frac{dS}{dt} = 3 - 8t + 18t^2$"], s: ["$v(3) = 3 - 24 + 162 = 141\\text{ ms}^{-1}$"] },
      { q: "$S = 3t - 4t^2 + 6t^3$ হলে $3\\text{ s}$ পর ত্বরণ কত?", ans: 100, u: "m/s²", h: ["ত্বরণ $a = \\frac{dv}{dt}$ — বেগের অন্তরক।", "$a = -8 + 36t$"], s: ["$a(3) = -8 + 108 = 100\\text{ ms}^{-2}$"] },
      { q: "একটি কণার দূরত্ব $s = 3t^2$ (m)। কণাটির ত্বরণ কত?", ans: 6, u: "m/s²", h: ["$v = 6t$, তারপর আবার অন্তরীকরণ।"], s: ["$v = 6t$, $a = \\frac{dv}{dt} = 6\\text{ ms}^{-2}$ — ধ্রুবক, তাই সমত্বরণ।"] },
    ], "phy1-ch3-calc-v1");
  }
  S.phyLab.calculus = (app) => ui.tabs(app, [["lesson", "🎓", "পাঠ", "sky"], ["game", "🏆", "গ্রাফ-জুটি", "rose"], ["practice", "📝", "অনুশীলন", "sun"]], { lesson, game, practice });
})((window.Study = window.Study || {}));
