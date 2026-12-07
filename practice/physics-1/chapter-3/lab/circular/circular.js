"use strict";
/* বৃত্তীয় গতি ল্যাব — বাস্তব দৃশ্য: মেরি-গো-রাউন্ড, সুতোয় পাথর, বাঁকে গাড়ি।
 * ট্যাব: পাঠ (৫ ধাপ) · খেলো · গেম (সুতো কাটো / বাঁক সামলাও) · অনুশীলন */
(function (S) {
  const { ui, bd, f2, COL } = S.phyLab, { $, MB, val, slider, tog, bind, cv, arrow, ink } = ui, PI = Math.PI, G = 9.8;
  const SCN = { merry: "🎠 মেরি-গো-রাউন্ড", stone: "🪨 সুতোয় পাথর", car: "🚗 বাঁকে গাড়ি" };
  const dir = (th) => [-Math.sin(th), -Math.cos(th)];          // স্ক্রিনে বেগের দিক (ঘড়ির উল্টো)

  class Circ {
    constructor(host, o) {
      host.innerHTML = '<div class="stage cstage"><canvas></canvas></div>'; this.cv = host.querySelector("canvas");
      this.o = Object.assign({ scene: "merry", vec: 1, acc: 0, force: 0, trail: 1, tan: 0, mini: 0, target: null }, o);
      this.p = { r: 5, v: 6, m: 1, mu: 0.8 }; this.th = 0; this.play = true; this.cut = null; this.rate = 1; this.last = 0; this.onEnd = null; this.onTick = null; this.skid = [];
      new ResizeObserver(() => this.draw()).observe(host);
      const loop = (ts) => { this.step(ts); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    }
    set(p) { Object.assign(this.p, p); this.draw(); }
    pause() { this.play = false; }
    reset() { this.cut = null; this.skid = []; this.th = 0; this.draw(); }
    geo() { const g = cv(this.cv, Math.max(300, Math.min(440, this.cv.parentNode.clientWidth * 0.82))); if (!g) return null; const [x, W, H] = g, R = Math.min(W, H) / 2 - 14; return { x, W, H, cx: W / 2, cy: H / 2, R, ppm: R / 11.5 }; }
    releaseNow() { if (this.cut) return null; const q = this.pos(); if (!q) return null; const [tx, ty] = dir(this.th), v = this.p.v; this.cut = { x: q.x, y: q.y, vx: tx * v, vy: ty * v, t: 0, th: this.th }; return this.cut; }
    pos() { const k = this.last_geo; if (!k) return null; const rp = this.p.r * k.ppm; return { x: k.cx + rp * Math.cos(this.th), y: k.cy - rp * Math.sin(this.th) }; }
    step(ts) {
      if (!this.last) this.last = ts; const dt = Math.min((ts - this.last) / 1000, 0.05) * this.rate; this.last = ts; if (!this.play) return;
      if (this.cut) { this.cut.t += dt; if (this.cut.t > 7 && this.onEnd) { const f = this.onEnd; this.onEnd = null; f(); } } else this.th += (this.p.v / this.p.r) * dt;
      this.draw(); this.onTick && this.onTick();
    }
    sprite(x, y, ang, k) {     // দৃশ্য অনুযায়ী বস্তু
      const c = k.x, s = this.o.scene, I = ink();
      c.save(); c.translate(x, y); c.scale(1.45, 1.45);
      if (s === "merry") { c.fillStyle = "#2f9bff"; c.strokeStyle = I; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, 12, 17, ang, 0, 7); c.fill(); c.stroke(); c.fillStyle = "#fcd9b6"; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.stroke(); c.fillStyle = "#4b2e16"; c.beginPath(); c.arc(0, -1, 9, PI, 0); c.fill(); }
      else if (s === "stone") { c.fillStyle = "#94a3b8"; c.strokeStyle = I; c.lineWidth = 3; c.beginPath(); [[-13, -4], [-6, -13], [8, -11], [14, 0], [8, 12], [-8, 11]].forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.arc(-3, -4, 4, 0, 7); c.fill(); }
      else { c.rotate(ang); c.fillStyle = "#ef4444"; c.strokeStyle = I; c.lineWidth = 3; c.beginPath(); c.roundRect(-20, -11, 40, 22, 7); c.fill(); c.stroke(); c.fillStyle = "#bae6fd"; c.beginPath(); c.roundRect(-3, -8, 12, 16, 3); c.fill(); c.stroke(); c.fillStyle = "#1e293b"; [[-13, -13], [11, -13], [-13, 13], [11, 13]].forEach(([a, b]) => c.fillRect(a - 4, b - 2, 8, 4)); }
      c.restore();
    }
    draw() {
      const k = this.geo(); if (!k) return; this.last_geo = k; const { x, cx, cy, R, ppm } = k, p = this.p, s = this.o.scene, I = ink(), rp = p.r * ppm;
      // পটভূমি
      x.fillStyle = s === "stone" ? "#dbeafe" : "#86efac"; x.fillRect(0, 0, k.W, k.H);
      if (s === "merry") { const cols = ["#ff5d7d", "#ffb21f", "#2f9bff", "#12b886", "#7b61f2", "#fb923c"], rr = (p.r + 1.4) * ppm;
        cols.forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, rr, (i * PI) / 3, ((i + 1) * PI) / 3); x.fill(); }); x.strokeStyle = I; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.stroke(); }
      if (s === "car") { x.strokeStyle = "#475569"; x.lineWidth = 3.4 * ppm; x.beginPath(); x.arc(cx, cy, rp, 0, 7); x.stroke(); x.strokeStyle = "#fff"; x.lineWidth = 3; x.setLineDash([12, 14]); x.beginPath(); x.arc(cx, cy, rp, 0, 7); x.stroke(); x.setLineDash([]); }
      if (this.o.trail && s !== "car") { x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 3; x.setLineDash([2, 9]); x.lineCap = "round"; x.beginPath(); x.arc(cx, cy, rp, 0, 7); x.stroke(); x.setLineDash([]); }
      // লক্ষ্য
      const tg = this.o.target; if (tg) { const X = cx + tg.x * ppm, Y = cy - tg.y * ppm; [["#fff", 2.4], [COL.rose, 1.7], ["#fff", 1.0], [COL.rose, 0.4]].forEach(([c, q]) => { x.fillStyle = c; x.strokeStyle = I; x.lineWidth = 1.5; x.beginPath(); x.arc(X, Y, q * ppm, 0, 7); x.fill(); x.stroke(); }); }
      // বস্তুর অবস্থান
      let bx, by, ang = 0, th = this.th; const c = this.cut;
      if (c) { bx = c.x + c.vx * c.t * ppm; by = c.y + c.vy * c.t * ppm; th = c.th; ang = Math.atan2(c.vy, c.vx); } else { bx = cx + rp * Math.cos(th); by = cy - rp * Math.sin(th); ang = Math.atan2(dir(th)[1], dir(th)[0]); }
      if (!c && s !== "car") { x.strokeStyle = s === "stone" ? "#78350f" : "#fff"; x.lineWidth = s === "stone" ? 3 : 4; x.beginPath(); x.moveTo(cx, cy); x.lineTo(bx, by); x.stroke(); }
      // স্পর্শক-রেখা (সাহায্য)
      if (this.o.tan && !c) { const [tx, ty] = dir(th); x.strokeStyle = "rgba(23,32,70,.55)"; x.lineWidth = 2; x.setLineDash([8, 7]); x.beginPath(); x.moveTo(bx - tx * 40, by - ty * 40); x.lineTo(bx + tx * k.W, by + ty * k.W); x.stroke(); x.setLineDash([]); }
      // কেন্দ্র
      x.fillStyle = s === "stone" ? "#fcd9b6" : "#334155"; x.strokeStyle = I; x.lineWidth = 2.5; x.beginPath(); x.arc(cx, cy, s === "stone" ? 13 : 10, 0, 7); x.fill(); x.stroke();
      if (c && s === "car") { this.skid.push([bx, by]); if (this.skid.length > 60) this.skid.shift(); x.strokeStyle = "rgba(15,23,42,.5)"; x.lineWidth = 4; x.beginPath(); this.skid.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); }
      this.sprite(bx, by, ang, k);
      // তীর
      const L = (q) => 26 + 70 * (q / (q + 10)), v = p.v, a = (v * v) / p.r, F = p.m * a, [tx, ty] = dir(th), ux = (cx - bx) / (rp || 1), uy = (cy - by) / (rp || 1);
      const lab = (t, X, Y, col) => { x.fillStyle = col; x.font = "700 15px 'Hind Siliguri',sans-serif"; x.textAlign = "center"; x.fillText(t, X, Y); };
      if (this.o.vec) { const e = [bx + tx * L(v), by + ty * L(v)]; arrow(x, bx, by, e[0], e[1], COL.sky, 4.5); lab("v", e[0] + tx * 12, e[1] + ty * 12 + 5, "#0b6bd6"); }
      if (this.o.acc && !c) { const e = [bx + ux * L(a), by + uy * L(a)]; arrow(x, bx, by, e[0], e[1], COL.rose, 4.5); lab("a", e[0] + ux * 12, e[1] + uy * 12 + 5, "#d6204a"); }
      if (this.o.force && !c) { const e = [bx + ux * L(F) * 0.8 + uy * 7, by + uy * L(F) * 0.8 - ux * 7]; arrow(x, bx + uy * 7, by - ux * 7, e[0], e[1], COL.sun, 3.5); lab(s === "car" ? "ঘর্ষণ" : s === "stone" ? "টান" : "F", e[0] + ux * 16, e[1] + uy * 16 + 5, "#b45309"); }
      if (this.o.mini) this.minidiag(k);
    }
    minidiag(k) { const x = k.x, I = ink(), bx = 62, by = k.H - 26, d = 50 * PI / 180, th = this.th, v1 = dir(th - d), v2 = dir(th), Lm = 48;
      x.fillStyle = "rgba(255,255,255,.92)"; x.strokeStyle = I; x.lineWidth = 2.5; x.beginPath(); x.roundRect(8, k.H - 138, 140, 128, 14); x.fill(); x.stroke();
      const P1 = [bx - 20 + v1[0] * Lm, by - 14 + v1[1] * Lm], P2 = [bx - 20 + v2[0] * Lm, by - 14 + v2[1] * Lm], O = [bx - 20, by - 14];
      arrow(x, O[0], O[1], P1[0], P1[1], COL.sky, 3); arrow(x, O[0], O[1], P2[0], P2[1], COL.leaf, 3); arrow(x, P1[0], P1[1], P2[0], P2[1], COL.rose, 3.5);
      x.fillStyle = I; x.font = "700 12px 'Hind Siliguri',sans-serif"; x.textAlign = "left"; x.fillText("আগের v", 14, k.H - 122); x.fillStyle = "#0b8a63"; x.fillText("পরের v", 14, k.H - 108); x.fillStyle = "#d6204a"; x.fillText("Δv = পরের − আগের", 14, k.H - 20); }
  }
  const calc = (p) => ({ w: p.v / p.r, a: (p.v * p.v) / p.r, F: (p.m * p.v * p.v) / p.r, T: (2 * PI * p.r) / p.v });
  const ctlbar = (id) => `<div class="ctl"><button class="chip c-rose on" id="${id}Go">⏸ থামাও</button><button class="chip" id="${id}Rs">↺</button><select id="${id}Sp" class="chip" aria-label="গতি"><option value="1" selected>১×</option><option value="0.5">০.৫×</option><option value="0.25">০.২৫×</option></select></div>`;
  function wire(st, id) { $(id + "Go").onclick = () => { st.play = !st.play; $(id + "Go").textContent = st.play ? "⏸ থামাও" : "▶ চালাও"; }; $(id + "Rs").onclick = () => { st.reset(); st.play = true; $(id + "Go").textContent = "⏸ থামাও"; }; $(id + "Sp").onchange = (e) => (st.rate = +e.target.value); }
  const MUS = [["শুকনো রাস্তা", 0.8], ["ভেজা রাস্তা", 0.4], ["বরফ", 0.15]];

  /* ===================== পাঠ ===================== */
  const STEPS = [
    { t: "১) ঘুরছে — কিন্তু কেমন ঘোরা?", sc: "merry", o: { vec: 0, acc: 0, force: 0, tan: 0, mini: 0 }, sl: ["v", "গতি $v$", 1, 12, 1, "m/s"], txt: "শিশুটি মেরি-গো-রাউন্ডে একই দ্রুতিতে ঘুরছে। দ্রুতি একই থাকলেও সে প্রতি মুহূর্তে **দিক বদলাচ্ছে**। এই ঘোরাকেই বলে **সুষম বৃত্তীয় গতি**।", info: (p) => `$v = ${f2(p.v)}\\text{ ms}^{-1}$, $T = ${f2(calc(p).T)}\\text{ s}$ (এক পাক)` },
    { t: "২) বেগ কোন দিকে?", sc: "stone", o: { vec: 1, acc: 0, force: 0, tan: 1, mini: 0 }, cut: 1, sl: ["v", "গতি $v$", 1, 12, 1, "m/s"], txt: "নীল তীর = **বেগ**। সে সবসময় বৃত্তের **স্পর্শক** বরাবর। ✂️ **সুতো কাটো** চাপো — পাথর ঠিক ওই কাটা দাগের দিকে সোজা ছুটবে!", info: () => "বেগের দিক = স্পর্শক (ব্যাসার্ধের সাথে $90^\\circ$)" },
    { t: "৩) দিক বদলায়, তাই বেগ বদলায়", sc: "merry", o: { vec: 1, acc: 0, force: 0, tan: 0, mini: 1 }, sl: ["v", "গতি $v$", 1, 12, 1, "m/s"], txt: "বাঁ-নিচের বাক্সে দেখো: **আগের** ও **পরের** বেগ একই লম্বা, কিন্তু দিক আলাদা। তাই তাদের পার্থক্য $\\Delta v$ শূন্য নয় — আর সেটি **কেন্দ্রের দিকে** তাক করা।", info: () => "$\\Delta v$ কেন্দ্রমুখী ⟹ ত্বরণ কেন্দ্রমুখী" },
    { t: "৪) ত্বরণ কেন্দ্রের দিকে", sc: "merry", o: { vec: 1, acc: 1, force: 0, tan: 0, mini: 0 }, sl: ["v", "গতি $v$", 1, 12, 1, "m/s"], sl2: ["r", "ব্যাসার্ধ $r$", 2, 10, 1, "m"], txt: "লাল তীর = **ত্বরণ $a$**, সবসময় কেন্দ্রের দিকে। বেগ বাড়াও — তীর লম্বা হয়। ব্যাসার্ধ ছোট করো — তীর আরও লম্বা! কারণ $a = \\frac{v^2}{r}$।", info: (p) => `$a = \\frac{v^2}{r} = \\frac{${f2(p.v)}^2}{${f2(p.r)}} = ${f2(calc(p).a)}\\text{ ms}^{-2}$` },
    { t: "৫) কেন্দ্রের দিকে বল চাই", sc: "car", o: { vec: 1, acc: 1, force: 1, tan: 0, mini: 0 }, sl: ["v", "গতি $v$", 1, 12, 1, "m/s"], sl2: ["m", "গাড়ির ভর $m$", 100, 2000, 100, "kg"], txt: "ত্বরণ থাকলে বলও থাকবে ($F = ma$)। গাড়ি বাঁক নিতে পারে কারণ টায়ারের **ঘর্ষণ** কেন্দ্রের দিকে ঠেলে। ভর বা গতি বাড়ালে বেশি বল লাগে।", info: (p) => `$F = \\frac{mv^2}{r} = ${f2(calc(p).F, 0)}\\text{ N}$` },
  ];
  function lesson(root) {
    root.innerHTML = `<div class="lab-grid"><div id="lsSt"></div><aside class="lpanel c-violet"><div class="dots" id="lsDots"></div><h2 id="lsT"></h2><p id="lsTxt"></p><div class="live" id="lsInfo"></div><div id="lsSl"></div>
      <div class="row"><button class="chip c-sun on" id="lsCut" hidden>✂️ সুতো কাটো</button><button class="chip" id="lsRs">↺</button><button class="chip" id="lsPrev">← আগের</button><button class="chip c-sky on" id="lsNext">পরের →</button></div></aside></div>`;
    const st = new Circ($("lsSt")), L = { i: 0 };
    const render = () => { const s = STEPS[L.i]; st.o.scene = s.sc; Object.assign(st.o, s.o); st.reset(); st.play = true; st.set({ r: 5, v: 6, m: 800, mu: 0.8 });
      $("lsT").textContent = s.t; $("lsTxt").innerHTML = MB(s.txt); $("lsDots").innerHTML = STEPS.map((_, k) => `<i class="${k === L.i ? "on" : ""}"></i>`).join("");
      const mk = (a, id) => (a ? slider(id, a[1], a[2], a[3], a[4], st.p[a[0]], a[5]) : ""); $("lsSl").innerHTML = mk(s.sl, "ls1") + mk(s.sl2, "ls2");
      if (s.sl) bind(["ls1"], () => { st.set({ [s.sl[0]]: val("ls1") }); info(); }); if (s.sl2) bind(["ls2"], () => { st.set({ [s.sl2[0]]: val("ls2") }); info(); });
      $("lsCut").hidden = !s.cut; $("lsPrev").disabled = !L.i; $("lsNext").textContent = L.i === STEPS.length - 1 ? "🎮 খেলতে যাও" : "পরের →"; info(); };
    const info = () => { $("lsInfo").innerHTML = MB(STEPS[L.i].info(st.p)); };
    $("lsCut").onclick = () => st.releaseNow(); $("lsRs").onclick = () => { st.reset(); st.play = true; };
    $("lsPrev").onclick = () => { L.i--; render(); }; $("lsNext").onclick = () => { if (L.i === STEPS.length - 1) location.hash = "#play"; else { L.i++; render(); } };
    render(); return st;
  }

  /* ===================== খেলো ===================== */
  function playTab(root) {
    root.innerHTML = `<div class="lab-grid"><div><div id="plSt"></div>${ctlbar("pl")}</div><aside class="lpanel c-sky"><h2>🎠 কোন দৃশ্য?</h2><div class="toolbar" id="plSc">${Object.entries(SCN).map(([k, n], i) => `<button class="chip c-sky${i ? "" : " on"}" data-s="${k}">${n}</button>`).join("")}</div>
      ${slider("plV", "গতি $v$", 1, 12, 1, 6, "m/s")}${slider("plR", "ব্যাসার্ধ $r$", 2, 10, 1, 5, "m")}<div id="plX"></div>
      <div class="tgs">${tog("plVec", "➡️ বেগ", 1)}${tog("plAcc", "⬅️ ত্বরণ", 0)}${tog("plF", "💪 বল", 0)}</div><div class="live" id="plRes"></div><div class="row"><button class="chip c-sun on" id="plCut">✂️ ছেড়ে দাও</button></div></aside></div>`;
    const st = new Circ($("plSt")), sync = () => { st.set({ v: val("plV"), r: val("plR") }); Object.assign(st.o, { vec: +$("plVec").checked, acc: +$("plAcc").checked, force: +$("plF").checked }); res(); };
    const res = () => { const k = calc(st.p); $("plRes").innerHTML = MB(`$\\omega = \\frac{v}{r} = ${f2(k.w)}\\text{ rad/s}$<br>$a = \\frac{v^2}{r} = ${f2(k.a)}\\text{ ms}^{-2}$`); };
    const extra = () => { $("plX").innerHTML = st.o.scene === "car" ? `<label class="sl"><span>রাস্তা</span><select id="plMu">${MUS.map(([n, m]) => `<option value="${m}">${n}</option>`).join("")}</select></label>` : ""; if ($("plMu")) $("plMu").onchange = () => st.set({ mu: +$("plMu").value }); };
    bind(["plV", "plR"], sync); ["plVec", "plAcc", "plF"].forEach((id) => ($(id).onchange = sync));
    $("plSc").onclick = (e) => { const k = e.target.dataset.s; if (!k) return; root.querySelectorAll("[data-s]").forEach((b) => b.classList.toggle("on", b === e.target)); st.o.scene = k; st.reset(); st.play = true; $("plCut").textContent = k === "car" ? "💨 পিছলে যাক" : "✂️ ছেড়ে দাও"; extra(); sync(); };
    $("plCut").onclick = () => st.releaseNow(); wire(st, "pl"); sync(); return st;
  }

  /* ===================== গেম ===================== */
  const KL = [{ r: 3, v: 4 }, { r: 4, v: 6 }, { r: 5, v: 8 }], CL = [{ n: "শুকনো রাস্তা", mu: 0.8, r: 6 }, { n: "ভেজা রাস্তা", mu: 0.4, r: 8 }, { n: "বরফ!", mu: 0.15, r: 6 }, { n: "বড়ো বাঁক", mu: 0.5, r: 10 }];
  const gsave = () => S.storage.readJSON("phy1-ch3-circ-v2", { k: {}, c: {} });
  function gameTab(root) {
    const sv = gsave(), persist = () => S.storage.writeJSON("phy1-ch3-circ-v2", sv);
    root.innerHTML = `<div class="toolbar gsw"><button class="chip c-rose on" data-g="k">✂️ সুতো কাটো</button><button class="chip c-leaf" data-g="c">🚗 বাঁক সামলাও</button></div><div id="gm"></div>`;
    const show = (g) => { root.querySelectorAll("[data-g]").forEach((b) => b.classList.toggle("on", b.dataset.g === g)); stopOld(); G_.cur = (g === "k" ? cutGame : carGame)($("gm")); };
    const G_ = { cur: null }, stopOld = () => G_.cur && G_.cur.pause && G_.cur.pause();
    root.querySelector(".gsw").onclick = (e) => { if (e.target.dataset.g) show(e.target.dataset.g); };
    const stars = (o, n) => Array.from({ length: n }, (_, i) => `<span class="${o[i] ? "got" : ""}">${bd(i + 1)}: ${"★".repeat(o[i] || 0)}${"☆".repeat(3 - (o[i] || 0))}</span>`).join("");
    function cutGame(host) {
      host.innerHTML = `<div class="lab-grid"><div><div id="kgSt"></div><div class="ctl"><button class="chip c-sun on" id="kgCut">✂️ সুতো কাটো!</button><button class="chip" id="kgNew">🎲 নতুন লক্ষ্য</button><span class="msg" id="kgMsg">পাথর সোজা ছুটে লক্ষ্যে লাগাতে ঠিক সময়ে সুতো কাটো।</span></div></div>
        <aside class="lpanel c-rose"><h2>✂️ সুতো কাটো</h2><div class="toolbar" id="kgLv">${KL.map((_, i) => `<button class="chip c-rose${i ? "" : " on"}" data-l="${i}">${bd(i + 1)}</button>`).join("")}</div>
        <p class="muted">মনে রাখো: ছাড়া পাথর **স্পর্শক বরাবর** সোজা যায়। 💡 ডটেড রেখা দেখলে বুঝবে কোথায় যাবে।</p><div class="tgs">${tog("kgTan", "💡 স্পর্শক-রেখা দেখাও", 1)}</div>
        <label class="sl"><span>গতি</span><select id="kgSp"><option value="0.25">ধীর ০.২৫×</option><option value="0.5" selected>০.৫×</option><option value="1">স্বাভাবিক ১×</option></select></label><div class="stars" id="kgStars"></div></aside></div>`;
      const st = new Circ($("kgSt"), { scene: "stone", vec: 0, tan: 1 }), C = { l: 0, tries: 0, hit: null, busy: false }; st.rate = 0.5;
      const fresh = () => { const l = KL[C.l], phi = Math.random() * 2 * PI, Lg = 5 + Math.random() * 4, tx = -Math.sin(phi), ty = Math.cos(phi); // স্ক্রিন-অক্ষে নয়, মিটারে (y ঊর্ধ্বমুখী)
        const px = l.r * Math.cos(phi), py = l.r * Math.sin(phi), dx = -Math.sin(phi), dy = -Math.cos(phi); // স্ক্রিনের (x, y-নিচে) বেগ-দিক = (-sin, -cos); মিটার-y উল্টো → (−sin, +cos)
        st.o.target = { x: px + Lg * -Math.sin(phi), y: py + Lg * Math.cos(phi) }; C.tries = 0; C.busy = false; st.reset(); st.set({ r: l.r, v: l.v }); st.play = true; $("kgMsg").textContent = "সঠিক সময়ে ✂️ চাপো!"; stars_(); };
      const stars_ = () => ($("kgStars").innerHTML = stars(sv.k, 3));
      $("kgNew").onclick = fresh; $("kgLv").onclick = (e) => { const l = e.target.dataset.l; if (l == null) return; C.l = +l; host.querySelectorAll("[data-l]").forEach((b) => b.classList.toggle("on", b === e.target)); fresh(); };
      $("kgTan").onchange = (e) => { st.o.tan = +e.target.checked; st.draw(); }; $("kgSp").onchange = (e) => (st.rate = +e.target.value);
      $("kgCut").onclick = () => { if (C.busy) return; const q = st.pos(), c = st.releaseNow(); if (!c) return; C.busy = true; C.tries++;
        const k = st.last_geo, [tx, ty] = dir(st.th), P = [q.x, q.y], T = [k.cx + st.o.target.x * k.ppm, k.cy - st.o.target.y * k.ppm], d = [(T[0] - P[0]) / k.ppm, (T[1] - P[1]) / k.ppm], along = d[0] * tx + d[1] * ty, perp = Math.abs(d[0] * ty - d[1] * tx);
        const ok = along > 0 && perp <= 2.2; st.onEnd = null; const wait = Math.max(0.2, along / st.p.v) + 0.5;
        setTimeout(() => { if (ok) { const s = Math.max(1, 4 - C.tries); sv.k[C.l] = Math.max(sv.k[C.l] || 0, s); persist(); stars_(); $("kgMsg").textContent = `🎉 লক্ষ্যভেদ! ${"★".repeat(s)}`; } else $("kgMsg").textContent = along <= 0 ? "😅 পাথর উল্টো দিকে গেল — লক্ষ্যের দিকে মুখ করা অবস্থায় কাটো।" : `😅 ${bd(f2(perp, 1))} m পাশ দিয়ে গেল। আবার চেষ্টা!`; setTimeout(() => { st.cut = null; st.th = st.th; C.busy = false; st.play = true; }, 900); }, (wait * 1000) / st.rate);
      };
      fresh(); return st;
    }
    function carGame(host) {
      host.innerHTML = `<div class="lab-grid"><div><div id="cgSt"></div><div class="ctl"><button class="chip c-leaf on" id="cgGo">🚗 চালাও</button><span class="msg" id="cgMsg">গতি ঠিক করে চালাও — যত বেশি সম্ভব, কিন্তু পিছলে গেলে চলবে না!</span></div></div>
        <aside class="lpanel c-leaf"><h2>🚗 বাঁক সামলাও</h2><div class="toolbar" id="cgLv">${CL.map((_, i) => `<button class="chip c-leaf${i ? "" : " on"}" data-l="${i}">${bd(i + 1)}</button>`).join("")}</div><div class="live" id="cgName"></div>
        ${slider("cgV", "গাড়ির গতি $v$", 1, 12, 0.5, 4, "m/s")}<div class="meterbox"><div class="mt"><span>ঘর্ষণ বলের চাহিদা ÷ সর্বোচ্চ</span><b id="cgPct"></b></div><div class="meter"><i id="cgBar"></i></div></div>
        <p class="muted" id="cgWhy"></p><div class="stars" id="cgStars"></div></aside></div>`;
      const st = new Circ($("cgSt"), { scene: "car", vec: 1, acc: 0, force: 1 }), C = { l: 0, run: false, laps: 0 }; st.play = false; st.set({ m: 1000 });
      const lv = () => CL[C.l], ratio = () => (val("cgV") ** 2 / lv().r) / (lv().mu * G), vmax = () => Math.sqrt(lv().mu * G * lv().r);
      const meter = () => { const q = ratio(); $("cgPct").textContent = bd(Math.round(q * 100)) + "%"; $("cgBar").style.width = Math.min(q, 1.5) / 1.5 * 100 + "%"; $("cgBar").className = q > 1 ? "bad" : q > 0.85 ? "warn" : ""; st.set({ v: val("cgV") }); };
      const setl = (i) => { C.l = i; C.run = false; st.reset(); st.play = false; st.set({ r: lv().r, mu: lv().mu, v: val("cgV") }); $("cgName").innerHTML = MB(`<b>${lv().n}</b> · ব্যাসার্ধ ${bd(lv().r)} m · ঘর্ষণ সহগ $\\mu = ${lv().mu}$`);
        $("cgWhy").innerHTML = MB(`টায়ার সর্বোচ্চ $\\mu m g$ বল দিতে পারে; লাগে $\\frac{mv^2}{r}$। তাই $v \\le \\sqrt{\\mu g r}$।`); $("cgStars").innerHTML = stars(sv.c, 4); $("cgMsg").textContent = "গতি ঠিক করে চালাও — যত বেশি সম্ভব, কিন্তু পিছলে গেলে চলবে না!"; meter(); };
      bind(["cgV"], () => { if (!C.run) meter(); });
      $("cgLv").onclick = (e) => { const l = e.target.dataset.l; if (l == null) return; host.querySelectorAll("[data-l]").forEach((b) => b.classList.toggle("on", b === e.target)); setl(+l); };
      $("cgGo").onclick = () => { setl(C.l); C.run = true; st.play = true; C.laps = 0; };
      st.onTick = () => { if (!C.run) return; if (!st.cut && ratio() > 1 && st.th > 1.2) { st.releaseNow(); $("cgMsg").textContent = "💥 পিছলে গেল! গতি কমাও (লাল মিটার ১০০%-এর নিচে রাখো)।"; C.run = false; }
        else if (!st.cut && st.th > 2 * PI) { C.run = false; st.play = false; const q = ratio(), s = q > 0.85 ? 3 : q > 0.6 ? 2 : 1; sv.c[C.l] = Math.max(sv.c[C.l] || 0, s); persist(); $("cgStars").innerHTML = stars(sv.c, 4); $("cgMsg").textContent = `🎉 এক পাক নিরাপদে! ${"★".repeat(s)} ${s < 3 ? "— আরও জোরে চেষ্টা করো" : "— প্রায় সীমায়!"}`; } };
      setl(0); return st;
    }
    show("k"); return { pause: stopOld };
  }

  /* ===================== অনুশীলন ===================== */
  function practice(root) {
    ui.practice(root, [
      { q: "একটি কণা $2\\text{ m}$ ব্যাসার্ধের বৃত্তে $\\omega = 3\\text{ rad/s}$ কৌণিক বেগে ঘুরছে। কেন্দ্রমুখী ত্বরণ কত?", ans: 18, u: "m/s²", h: ["কৌণিক বেগ ও ব্যাসার্ধ দেওয়া — কোন সূত্র?", "$a = \\omega^2 r$"], s: ["$a = \\omega^2 r = 3^2 \\times 2 = 18\\text{ ms}^{-2}$"] },
      { q: "$5\\text{ m}$ ব্যাসার্ধের বৃত্তপথে $10\\text{ ms}^{-1}$ দ্রুতিতে ঘুরলে কেন্দ্রমুখী ত্বরণ কত?", ans: 20, u: "m/s²", h: ["রৈখিক দ্রুতি ও ব্যাসার্ধ দেওয়া আছে।", "$a = \\frac{v^2}{r}$"], s: ["$a = \\frac{10^2}{5} = 20\\text{ ms}^{-2}$"] },
      { q: "$2\\text{ kg}$ ভরের বস্তু $3\\text{ m}$ ব্যাসার্ধের বৃত্তে $6\\text{ ms}^{-1}$ দ্রুতিতে ঘুরছে। কেন্দ্রমুখী বল কত?", ans: 24, u: "N", h: ["আগে ত্বরণ, তারপর $F = ma$।", "$F = \\frac{mv^2}{r}$"], s: ["$F = \\frac{2 \\times 6^2}{3} = 24\\text{ N}$"] },
      { q: "$2\\text{ m}$ ব্যাসার্ধের বৃত্তে একবার ঘুরতে $4\\text{ s}$ লাগে। বস্তুর রৈখিক দ্রুতি কত?", ans: (2 * PI * 2) / 4, u: "m/s", h: ["একবার ঘুরলে দূরত্ব = পরিধি।", "$v = \\frac{2\\pi r}{T}$"], s: ["$v = \\frac{2\\pi \\times 2}{4} = \\pi = 3.14\\text{ ms}^{-1}$"] },
      { q: "একটি চাকা মিনিটে $120$ বার ঘোরে। কৌণিক বেগ কত? ($\\text{rad/s}$)", ans: 4 * PI, u: "rad/s", h: ["$120$ বার/মিনিট $= 2$ বার/সেকেন্ড।", "$\\omega = 2\\pi f$"], s: ["$f = 2\\text{ Hz}$, $\\omega = 4\\pi = 12.57\\text{ rad/s}$"] },
      { q: "একই দ্রুতিতে ব্যাসার্ধ অর্ধেক করা হলে কেন্দ্রমুখী ত্বরণ কত গুণ হবে?", ans: 2, u: "গুণ", h: ["$a = \\frac{v^2}{r}$ — $r$ বদলালে $a$ কীভাবে বদলায়?"], s: ["$a \\propto \\frac{1}{r}$, তাই $r$ অর্ধেক হলে $a$ দ্বিগুণ।"] },
      { q: "$1000\\text{ kg}$ ভরের গাড়ি $10\\text{ m}$ ব্যাসার্ধের বাঁকে $10\\text{ ms}^{-1}$ বেগে ঘুরছে। প্রয়োজনীয় ঘর্ষণ বল কত?", ans: 10000, u: "N", h: ["ঘর্ষণই এখানে কেন্দ্রমুখী বল।"], s: ["$F = \\frac{mv^2}{r} = \\frac{1000 \\times 100}{10} = 10000\\text{ N}$"] },
    ], "phy1-ch3-circ-v1");
  }
  S.phyLab.circular = (app) => ui.tabs(app, [["lesson", "🎓", "পাঠ", "violet"], ["play", "🎮", "খেলো", "sky"], ["game", "🏆", "গেম", "rose"], ["practice", "📝", "অনুশীলন", "sun"]], { lesson, play: playTab, game: gameTab, practice });
})((window.Study = window.Study || {}));
