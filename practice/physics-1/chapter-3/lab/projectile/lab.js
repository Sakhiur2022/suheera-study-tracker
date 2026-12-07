"use strict";
/* প্রক্ষেপণ ল্যাব — ২য় অংশ: পাঁচটি ট্যাব (পাঠ, সিমুলেটর, চ্যালেঞ্জ, সমাধান, অনুশীলন)। হিসাব ও আঁকা: lab-core.js */
(function (S) {
  const { $, esc } = S.dom, md = S.mdBook, { phys, Stage, drawGraph, bd, f2, D2R } = S.phyLab;
  const KEY = "phy1-ch3-lab-v1", save = S.storage.readJSON(KEY, { done: {}, best: {} });
  const persist = () => S.storage.writeJSON(KEY, save);
  // $..$ বাদে বাকি লেখায় অঙ্ক বাংলা; সূত্রের ভেতরে ইংরেজি অঙ্কই থাকে (বইয়ের মতো)
  const MB = (s) => md.inline(String(s).split(/(\$[^$\n]+\$)/).map((x, i) => (i % 2 ? x : bd(x))).join(""));
  const GS = [["9.8", "🌍 পৃথিবী (৯.৮)"], ["1.6", "🌙 চাঁদ (১.৬)"], ["3.7", "🔴 মঙ্গল (৩.৭)"], ["24.8", "🪐 বৃহস্পতি (২৪.৮)"]];
  const slider = (id, label, min, max, step, val, unit) => `<label class="sl"><span>${MB(label)} <b id="${id}-v">${bd(val)}</b> ${unit}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
  const gsel = (id) => `<label class="sl"><span>🌐 অভিকর্ষজ ত্বরণ <i>g</i></span><select id="${id}">${GS.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></label>`;
  const tog = (id, label, on) => `<label class="tg"><input type="checkbox" id="${id}"${on ? " checked" : ""}> ${MB(label)}</label>`;
  const num = (e) => parseFloat(String(e).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(",", "."));
  function bind(ids, fn) { ids.forEach((id) => { const el = $(id); el.addEventListener("input", () => { const v = $(id + "-v"); if (v) v.textContent = bd(el.value); fn(); }); }); }
  const val = (id) => +$(id).value;
  let go; // ট্যাব বদল (নিচে সংজ্ঞায়িত)

  /* ===================== ১. পাঠ ===================== */
  const STEPS = [
    { t: "১) ছুড়লে বল কোন পথে যায়?", p: { v0: 30, th: 50, h0: 0 }, o: { apex: 0, vec: 0, comp: 0, strobe: 0, ghost: 0, drop: 0 }, sl: ["th", "কোণ $\\theta$", 5, 85, 1, "°"],
      txt: "তির্যকভাবে ছুড়লে বল একটি **প্যারাবোলা** পথে যায়। ▶ চাপো, তারপর কোণ বদলে দেখো — পথ উঁচু-নিচু হয়, কিন্তু আকৃতি একই থাকে।", info: () => "সঞ্চারপথ: $y = x\\tan\\theta - \\frac{g}{2v_0^2\\cos^2\\theta}x^2$" },
    { t: "২) গতিকে দুই ভাগে ভাঙো", p: { v0: 30, th: 50, h0: 0 }, o: { apex: 0, vec: 1, comp: 1, strobe: 1, ghost: 0, drop: 0 }, sl: ["v0", "বেগ $v_0$", 5, 60, 1, "m/s"],
      txt: "🔵 **অনুভূমিক** বেগ $v_x = v_0\\cos\\theta$ **বদলায় না** — তাই লাল ছাপগুলো সমান দূরত্বে। 🔴 **উল্লম্ব** বেগ $v_y = v_0\\sin\\theta - gt$ প্রতি সেকেন্ডে $g$ করে কমে।", info: (a) => `$v_x = ${f2(a.vx)}$ ও $v_{y0} = ${f2(a.vy)}\\text{ ms}^{-1}$` },
    { t: "৩) সর্বোচ্চ বিন্দু", p: { v0: 30, th: 55, h0: 0 }, o: { apex: 1, vec: 1, comp: 1, strobe: 0, ghost: 0, drop: 0 }, sl: ["th", "কোণ $\\theta$", 5, 85, 1, "°"],
      txt: "সর্বোচ্চ বিন্দুতে $v_y = 0$; শুধু $v_x$ থাকে। উঠতে সময় $t_m = \\frac{v_0\\sin\\theta}{g}$, মোট সময় $T = 2t_m$, উচ্চতা $H = \\frac{v_0^2\\sin^2\\theta}{2g}$।", info: (a) => `$t_m = ${f2(a.tm)}\\text{ s}$, $T = ${f2(a.T)}\\text{ s}$, $H = ${f2(a.H)}\\text{ m}$` },
    { t: "৪) পাল্লা ও কোণ", p: { v0: 30, th: 30, h0: 0 }, o: { apex: 1, vec: 0, comp: 0, strobe: 0, ghost: 1, drop: 0 }, sl: ["th", "কোণ $\\theta$", 5, 85, 1, "°"],
      txt: "$R = \\frac{v_0^2\\sin 2\\theta}{g}$। 🟠 কমলা পথটি $90^\\circ - \\theta$ কোণের — **পাল্লা সমান!** কোণ $45^\\circ$ করলে দুটি মিলে যায়, আর পাল্লা সর্বাধিক।", info: (a, p) => `$R = ${f2(a.R)}\\text{ m}$ ($\\theta = ${p.th}^\\circ$ ও $${90 - p.th}^\\circ$ দুটোতেই)`.replace("$$", "$") },
    { t: "৫) অনুভূমিক প্রাস", p: { v0: 12, th: 0, h0: 40 }, o: { apex: 0, vec: 0, comp: 0, strobe: 1, ghost: 0, drop: 1 }, sl: ["v0", "অনুভূমিক বেগ $u$", 2, 30, 1, "m/s"],
      txt: "সামনে ছুড়লেও নামার ব্যাপারটা **সোজা পড়ার মতোই**: 🟢 সবুজ বলটি সোজা পড়ছে, 🔴 লাল বলটি ছোড়া — দুটি সবসময় একই উচ্চতায়! $t = \\sqrt{\\frac{2h}{g}}$, $R = u\\sqrt{\\frac{2h}{g}}$।", info: (a) => `$t = ${f2(a.T)}\\text{ s}$, $R = ${f2(a.R)}\\text{ m}$` },
  ];
  function lesson(root) {
    root.innerHTML = `<div class="lab-grid"><div id="lsStage"></div><aside class="lpanel c-sun"><div class="dots" id="lsDots"></div><h2 id="lsT"></h2><p id="lsTxt"></p><div class="live" id="lsInfo"></div>
      <div id="lsSl"></div><div class="row"><button class="chip c-rose on" id="lsPlay">▶ ছোড়ো</button><button class="chip" id="lsPrev">← আগের</button><button class="chip c-sky" id="lsNext">পরের →</button></div></aside></div>`;
    const st = new Stage($("lsStage")), L = { i: 0 };
    const render = () => {
      const s = STEPS[L.i]; Object.assign(st.o, s.o); st.set({ ...s.p, g: 9.8 }); st.reset(); $("lsT").innerHTML = s.t; $("lsTxt").innerHTML = MB(s.txt);
      $("lsDots").innerHTML = STEPS.map((_, k) => `<i class="${k === L.i ? "on" : ""}"></i>`).join("");
      const [k, lb, mn, mx, stp, u] = s.sl; $("lsSl").innerHTML = slider("lsS", lb, mn, mx, stp, s.p[k], u);
      bind(["lsS"], () => { st.set({ [k]: val("lsS") }); st.reset(); info(); });
      $("lsPrev").disabled = !L.i; $("lsNext").textContent = L.i === STEPS.length - 1 ? "🎮 সিমুলেটরে যাও" : "পরের →"; info();
    };
    const info = () => { $("lsInfo").innerHTML = MB(STEPS[L.i].info(phys(st.p), st.p)); };
    $("lsPlay").onclick = () => (st.playing ? st.pause() : st.play());
    $("lsPrev").onclick = () => { L.i--; render(); };
    $("lsNext").onclick = () => { if (L.i === STEPS.length - 1) go("sim"); else { L.i++; render(); } };
    render(); return st;
  }

  /* ===================== ২. সিমুলেটর ===================== */
  function sim(root) {
    root.innerHTML = `<div class="lab-grid"><div><div id="smStage"></div>
      <div class="ctl"><button class="chip c-rose on" id="smGo">▶ ছোড়ো</button><button class="chip" id="smReset">↺</button>
        <input type="range" id="smT" min="0" max="1000" value="0" aria-label="সময়"><select id="smSp" class="chip"><option value="0.25">০.২৫×</option><option value="0.5">০.৫×</option><option value="1" selected>১×</option><option value="2">২×</option></select></div>
      <div class="graphbox"><div class="toolbar">${[["y", "উচ্চতা–সময়"], ["x", "দূরত্ব–সময়"], ["vy", "উল্লম্ব বেগ–সময়"]].map(([k, l], i) => `<button class="chip c-sky${i ? "" : " on"}" data-g="${k}">${l}</button>`).join("")}</div><canvas id="smGraph"></canvas></div></div>
      <aside class="lpanel c-sky"><h2>🎛️ নিয়ন্ত্রণ</h2>${slider("smV", "বেগ $v_0$", 1, 100, 1, 40, "m/s")}${slider("smA", "কোণ $\\theta$", 0, 90, 1, 45, "°")}${slider("smH", "প্রারম্ভিক উচ্চতা $h_0$", 0, 80, 1, 0, "m")}${gsel("smG")}
      <div class="tgs">${tog("smVec", "➡️ বেগ-তীর", 1)}${tog("smComp", "🔵🔴 উপাংশ", 0)}${tog("smStro", "⚪ ছাপ", 0)}${tog("smGh", "🟠 $90^\\circ-\\theta$ কোণ", 0)}</div>
      <div class="live" id="smNow"></div><div class="live res" id="smRes"></div></aside></div>`;
    const st = new Stage($("smStage")); let gk = "y";
    const sync = () => { st.set({ v0: val("smV"), th: val("smA"), h0: val("smH"), g: val("smG") }); Object.assign(st.o, { vec: +$("smVec").checked, comp: +$("smComp").checked, strobe: +$("smStro").checked, ghost: +$("smGh").checked }); st.draw(); tick(); res(); };
    const res = () => { const a = phys(st.p); $("smRes").innerHTML = MB(`$H = ${f2(a.H)}\\text{ m}$ · $T = ${f2(a.T)}\\text{ s}$ · $R = ${f2(a.R)}\\text{ m}$ · $t_m = ${f2(a.tm)}\\text{ s}$`); };
    const tick = () => { const q = phys(st.p).at(st.t); $("smT").value = (st.t / st.total) * 1000;
      $("smNow").innerHTML = MB(`$t = ${f2(q.t)}\\text{ s}$ · $x = ${f2(q.x)}\\text{ m}$ · $y = ${f2(q.y)}\\text{ m}$`) + "<br>" + MB(`$v_x = ${f2(q.vx)}$ · $v_y = ${f2(q.vy)}$ · $v = ${f2(q.sp)}\\text{ ms}^{-1}$`); drawGraph($("smGraph"), st.p, st.t, gk); };
    st.onTick = tick; st.onEnd = () => ($("smGo").textContent = "▶ আবার");
    bind(["smV", "smA", "smH"], () => { st.reset(); sync(); }); $("smG").onchange = () => { st.reset(); sync(); };
    ["smVec", "smComp", "smStro", "smGh"].forEach((id) => ($(id).onchange = sync));
    $("smGo").onclick = () => { if (st.playing) { st.pause(); $("smGo").textContent = "▶ চালাও"; } else { st.play(); $("smGo").textContent = "⏸ থামাও"; } };
    $("smReset").onclick = () => { st.reset(); $("smGo").textContent = "▶ ছোড়ো"; };
    $("smT").oninput = (e) => { st.pause(); st.seek((e.target.value / 1000) * st.total); }; $("smSp").onchange = (e) => (st.speed = +e.target.value);
    root.querySelector(".graphbox .toolbar").onclick = (e) => { const k = e.target.dataset.g; if (!k) return; gk = k; root.querySelectorAll("[data-g]").forEach((b) => b.classList.toggle("on", b === e.target)); tick(); };
    new ResizeObserver(tick).observe($("smGraph")); sync();
    st.load = (p) => { ["V:v0", "A:th", "H:h0"].forEach((s) => { const [i, k] = s.split(":"); $("sm" + i).value = p[k]; $("sm" + i + "-v").textContent = bd(p[k]); }); sync(); st.reset(); };
    return st;
  }

  /* ===================== ৩. চ্যালেঞ্জ ===================== */
  const LV = [{ n: "সমতলে — কাছে", g: 9.8, y: [0, 0], d: [25, 70] }, { n: "সমতলে — দূরে", g: 9.8, y: [0, 0], d: [90, 220] }, { n: "উঁচু মাচায়", g: 9.8, y: [8, 18], d: [35, 90] }, { n: "চাঁদে!", g: 1.6, y: [0, 0], d: [60, 200] }, { n: "মঙ্গলের মাচা", g: 3.7, y: [6, 16], d: [45, 120] }];
  function challenge(root) {
    root.innerHTML = `<div class="lab-grid"><div><div id="chStage"></div><div class="ctl"><button class="chip c-rose on" id="chGo">🚀 ছোড়ো!</button><button class="chip" id="chNew">🎲 নতুন লক্ষ্য</button><span id="chMsg" class="msg">লক্ষ্যে মারো — বেগ ও কোণ ঠিক করো।</span></div></div>
      <aside class="lpanel c-rose"><h2>🎯 লক্ষ্যভেদ</h2><div class="toolbar" id="chLv">${LV.map((l, i) => `<button class="chip c-rose${i ? "" : " on"}" data-l="${i}">${bd(i + 1)}</button>`).join("")}</div><div id="chName" class="live"></div>
      ${slider("chV", "বেগ $v_0$", 5, 90, 1, 30, "m/s")}${slider("chA", "কোণ $\\theta$", 5, 85, 1, 45, "°")}
      <div class="tgs">${tog("chPrev", "🔭 আন্দাজ-রেখা দেখাও", 0)}</div><div class="live" id="chInfo"></div><div id="chStars" class="stars"></div></aside></div>`;
    const st = new Stage($("chStage"), { apex: 0, preview: 0 }), C = { l: 0, tries: 0 };
    const rnd = (r) => Math.round(r[0] + Math.random() * (r[1] - r[0]));
    const stars = () => { $("chStars").innerHTML = LV.map((l, i) => `<span class="${save.best[i] ? "got" : ""}">${bd(i + 1)}: ${"★".repeat(save.best[i] || 0)}${"☆".repeat(3 - (save.best[i] || 0))}</span>`).join(""); };
    const newT = () => { const l = LV[C.l]; st.target = { x: rnd(l.d), y: rnd(l.y) }; st.marks = []; C.tries = 0; st.set({ g: l.g, h0: 0, v0: val("chV"), th: val("chA") }); st.reset();
      $("chName").innerHTML = MB(`<b>লেভেল ${bd(C.l + 1)}:</b> ${l.n} · $g = ${l.g}\\text{ ms}^{-2}$ · লক্ষ্য ${bd(st.target.x)} m দূরে${st.target.y ? `, ${bd(st.target.y)} m উঁচুতে` : ""}`); $("chMsg").textContent = "লক্ষ্যে মারো — বেগ ও কোণ ঠিক করো।"; stars(); };
    bind(["chV", "chA"], () => { st.set({ v0: val("chV"), th: val("chA") }); st.reset(); });
    $("chPrev").onchange = (e) => { st.o.preview = e.target.checked ? 1 : 0; st.draw(); };
    $("chLv").onclick = (e) => { const l = e.target.dataset.l; if (l == null) return; C.l = +l; root.querySelectorAll("[data-l]").forEach((b) => b.classList.toggle("on", b === e.target)); newT(); };
    $("chNew").onclick = newT;
    $("chGo").onclick = () => { st.reset(); st.play(); C.tries++; };
    st.onEnd = () => { const a = phys(st.p), tg = st.target; let best = 1e9;
      for (let t = 0; t <= a.T; t += 0.02) { const q = a.at(t); best = Math.min(best, Math.hypot(q.x - tg.x, q.y - tg.y)); }
      if (best <= 2.5) { const s = Math.max(1, 4 - C.tries); save.best[C.l] = Math.max(save.best[C.l] || 0, s); persist(); stars(); $("chMsg").innerHTML = `🎉 লক্ষ্যভেদ! ${"★".repeat(s)} (${bd(C.tries)}টি চেষ্টায়)`; }
      else { st.marks.push({ ...st.p }); const d = a.R - tg.x; $("chMsg").innerHTML = tg.y ? `😅 সবচেয়ে কাছে এসেছিল ${bd(f2(best, 1))} m দূরে। আবার চেষ্টা!` : `😅 ${bd(f2(Math.abs(d), 1))} m ${d < 0 ? "কম" : "বেশি"} দূরে পড়েছে।`;
        if (C.tries >= 2) $("chInfo").innerHTML = MB("💡 $R = \\frac{v_0^2\\sin 2\\theta}{g}$ — $\\theta = 45^\\circ$ রেখে $v_0$ বদলে দেখো।"); } };
    newT(); return st;
  }

  /* ===================== ৪. সমাধান ===================== */
  const PRE = [["উদাহরণ ৩.৬.১: দেয়ালে আঘাত", { v0: 40, th: 30, h0: 0, xq: 30 }], ["সর্বাধিক পাল্লা (৪৫°)", { v0: 30, th: 45, h0: 0, xq: 0 }], ["অনুভূমিক প্রাস (মিনার)", { v0: 15, th: 0, h0: 45, xq: 0 }], ["ঊর্ধ্বমুখী ছোড়া", { v0: 25, th: 90, h0: 0, xq: 0 }], ["উঁচু থেকে তির্যক", { v0: 20, th: 35, h0: 30, xq: 0 }]];
  function steps(p) {
    const a = phys(p), { v0, th, h0, g } = p, n = (x) => f2(x), r = [];
    r.push(["বেগকে উপাংশে ভাঙি", [`$v_x = v_0\\cos\\theta = ${v0}\\cos ${th}^\\circ = ${n(a.vx)}\\text{ ms}^{-1}$`, `$v_{y0} = v_0\\sin\\theta = ${v0}\\sin ${th}^\\circ = ${n(a.vy)}\\text{ ms}^{-1}$`]]);
    if (a.vy > 0) r.push(["সর্বোচ্চ বিন্দু", [`$t_m = \\frac{v_{y0}}{g} = \\frac{${n(a.vy)}}{${g}} = ${n(a.tm)}\\text{ s}$`, `$H = h_0 + \\frac{v_{y0}^2}{2g} = ${h0} + \\frac{${n(a.vy ** 2)}}{${n(2 * g)}} = ${n(a.H)}\\text{ m}$`]]);
    r.push(["বিচরণকাল", h0 ? [`ভূমিতে $y = 0$: $h_0 + v_{y0}T - \\frac{1}{2}gT^2 = 0$`, `$T = \\frac{v_{y0} + \\sqrt{v_{y0}^2 + 2gh_0}}{g} = ${n(a.T)}\\text{ s}$`] : [`$T = \\frac{2v_0\\sin\\theta}{g} = \\frac{2 \\times ${v0} \\times \\sin ${th}^\\circ}{${g}} = ${n(a.T)}\\text{ s}$`]]);
    r.push(["অনুভূমিক পাল্লা", [`$R = v_x T = ${n(a.vx)} \\times ${n(a.T)} = ${n(a.R)}\\text{ m}$`].concat(h0 ? [] : [`যাচাই: $R = \\frac{v_0^2\\sin 2\\theta}{g} = ${n((v0 * v0 * Math.sin(2 * th * D2R)) / g)}\\text{ m}$`])]);
    const e = a.at(a.T), ang = Math.atan2(-e.vy, e.vx) / D2R;
    r.push(["মাটি ছোঁয়ার মুহূর্তে বেগ", [`$v_y = v_{y0} - gT = ${n(e.vy)}\\text{ ms}^{-1}$`, `$v = \\sqrt{v_x^2 + v_y^2} = ${n(e.sp)}\\text{ ms}^{-1}$, অনুভূমিকের সাথে $${n(ang)}^\\circ$ নিচের দিকে`.replace("$$", "$")]]);
    if (p.xq) { const t = p.xq / a.vx;
      r.push([`$x = ${p.xq}\\text{ m}$ -এ অবস্থা`, t > a.T ? ["বলটি এর আগেই মাটিতে পড়ে যায় — $x$ পাল্লার বাইরে।"] : (() => { const q = a.at(t); return [`$t = \\frac{x}{v_x} = \\frac{${p.xq}}{${n(a.vx)}} = ${n(t)}\\text{ s}$`, `$y = h_0 + v_{y0}t - \\frac{1}{2}gt^2 = ${n(q.y)}\\text{ m}$`, `$v_y = ${n(q.vy)}$, $v = ${n(q.sp)}\\text{ ms}^{-1}$`]; })()]); }
    return r;
  }
  function solver(root) {
    root.innerHTML = `<div class="lab-grid"><div><div id="svStage"></div><div id="svSteps" class="steps"></div></div>
      <aside class="lpanel c-violet"><h2>🧮 সমাধান যন্ত্র</h2><div class="toolbar" id="svPre">${PRE.map(([l], i) => `<button class="chip c-violet${i ? "" : " on"}" data-p="${i}">${l}</button>`).join("")}</div>
      <p class="muted">নিচের সংখ্যা নিজে বদলাও — ধাপগুলো সাথে সাথে নতুন সংখ্যায় আসবে।</p>
      ${slider("svV", "বেগ $v_0$", 1, 100, 1, 40, "m/s")}${slider("svA", "কোণ $\\theta$", 0, 90, 1, 30, "°")}${slider("svH", "উচ্চতা $h_0$", 0, 100, 1, 0, "m")}${gsel("svG")}${slider("svX", "কোনো দূরত্ব $x$-এ অবস্থা (০ = বাদ)", 0, 300, 1, 30, "m")}
      <div class="row"><button class="chip c-rose on" id="svPlay">▶ ছুড়ে দেখো</button></div></aside></div>`;
    const st = new Stage($("svStage"), { apex: 1, vec: 0 });
    const run = () => { const p = { v0: val("svV"), th: val("svA"), h0: val("svH"), g: val("svG"), xq: val("svX") }; st.xq = p.xq; st.set(p); st.reset();
      $("svSteps").innerHTML = steps(p).map(([t, ls], i) => `<section class="step"><h3><span>${bd(i + 1)}</span> ${MB(t)}</h3>${ls.map((l) => `<p>${MB(l)}</p>`).join("")}</section>`).join(""); };
    bind(["svV", "svA", "svH", "svX"], run); $("svG").onchange = run;
    $("svPre").onclick = (e) => { const i = e.target.dataset.p; if (i == null) return; root.querySelectorAll("[data-p]").forEach((b) => b.classList.toggle("on", b === e.target));
      const p = PRE[i][1]; [["V", "v0"], ["A", "th"], ["H", "h0"], ["X", "xq"]].forEach(([k, f]) => { $("sv" + k).value = p[f]; $("sv" + k + "-v").textContent = bd(p[f]); }); $("svG").value = "9.8"; run(); };
    $("svPlay").onclick = () => { st.reset(); st.play(); };
    $("svPre").querySelector("button").click(); return st;
  }

  /* ===================== ৫. অনুশীলন ===================== */
  const PR = [
    { q: "$20\\text{ ms}^{-1}$ বেগে ভূমির সাথে $30^\\circ$ কোণে একটি বল ছোড়া হলো। সর্বাধিক উচ্চতা কত? ($g = 9.8\\text{ ms}^{-2}$)", p: { v0: 20, th: 30, h0: 0, g: 9.8 }, f: (a) => a.H, u: "m", h: ["আগে উল্লম্ব উপাংশ $v_{y0} = v_0\\sin\\theta$ বের করো।", "সর্বোচ্চ বিন্দুতে $v_y = 0$; $H = \\frac{v_0^2\\sin^2\\theta}{2g}$।"], s: (a) => [`$v_{y0} = 20\\sin 30^\\circ = 10$`, `$H = \\frac{10^2}{2 \\times 9.8} = ${f2(a.H)}\\text{ m}$`] },
    { q: "$30\\text{ ms}^{-1}$ বেগে $45^\\circ$ কোণে ছোড়া প্রাসের অনুভূমিক পাল্লা কত?", p: { v0: 30, th: 45, h0: 0, g: 9.8 }, f: (a) => a.R, u: "m", h: ["পাল্লার সূত্রে $\\sin 2\\theta$ আছে।", "$R = \\frac{v_0^2\\sin 2\\theta}{g}$; $\\sin 90^\\circ = 1$।"], s: (a) => [`$R = \\frac{30^2 \\times \\sin 90^\\circ}{9.8} = ${f2(a.R)}\\text{ m}$`] },
    { q: "(উদাহরণ ৩.৬.১) $40\\text{ ms}^{-1}$ বেগে $30^\\circ$ কোণে ছোড়া গোলা $30\\text{ m}$ দূরের দেয়ালে যত উচ্চতায় আঘাত করবে, তা কত?", p: { v0: 40, th: 30, h0: 0, g: 9.8 }, f: (a) => a.at(30 / a.vx).y, u: "m", h: ["দেয়ালে পৌঁছাতে সময়: $t = \\frac{x}{v_0\\cos\\theta}$।", "তারপর $y = (v_0\\sin\\theta)t - \\frac{1}{2}gt^2$।"], s: (a) => [`$t = \\frac{30}{40\\cos 30^\\circ} = ${f2(30 / a.vx, 3)}\\text{ s}$`, `$y = 20t - 4.9t^2 = ${f2(a.at(30 / a.vx).y, 3)}\\text{ m}$`] },
    { q: "$20\\text{ ms}^{-1}$ বেগে $60^\\circ$ কোণে ছোড়া প্রাসের বিচরণকাল কত?", p: { v0: 20, th: 60, h0: 0, g: 9.8 }, f: (a) => a.T, u: "s", h: ["বিচরণকাল = উঠতে সময়ের দ্বিগুণ।", "$T = \\frac{2v_0\\sin\\theta}{g}$"], s: (a) => [`$T = \\frac{2 \\times 20 \\times \\sin 60^\\circ}{9.8} = ${f2(a.T)}\\text{ s}$`] },
    { q: "$80\\text{ m}$ উঁচু ভবন থেকে $15\\text{ ms}^{-1}$ বেগে অনুভূমিকভাবে একটি পাথর ছোড়া হলো। ভবনের পাদদেশ থেকে কত দূরে পড়বে?", p: { v0: 15, th: 0, h0: 80, g: 9.8 }, f: (a) => a.R, u: "m", h: ["উল্লম্বে শুরুতে বেগ শূন্য: $h = \\frac{1}{2}gt^2$ থেকে $t$ বের করো।", "$R = u\\sqrt{\\frac{2h}{g}}$"], s: (a) => [`$t = \\sqrt{\\frac{2 \\times 80}{9.8}} = ${f2(a.T)}\\text{ s}$`, `$R = 15 \\times ${f2(a.T)} = ${f2(a.R)}\\text{ m}$`] },
    { q: "একটি প্রাসের সর্বাধিক পাল্লা $100\\text{ m}$। প্রাস কত বেগে ($\\text{ms}^{-1}$) ছোড়া হয়েছিল?", p: { v0: 31.3, th: 45, h0: 0, g: 9.8 }, f: () => Math.sqrt(100 * 9.8), u: "m/s", h: ["সর্বাধিক পাল্লা পাওয়া যায় কত কোণে?", "$R_{\\max} = \\frac{v_0^2}{g}$, তাই $v_0 = \\sqrt{R_{\\max}\\, g}$।"], s: () => [`$v_0 = \\sqrt{100 \\times 9.8} = ${f2(Math.sqrt(980))}\\text{ ms}^{-1}$`] },
    { q: "$50\\text{ ms}^{-1}$ বেগে $37^\\circ$ কোণে ছোড়া প্রাসের সর্বোচ্চ বিন্দুতে বেগ কত? ($\\cos 37^\\circ = 0.7986$)", p: { v0: 50, th: 37, h0: 0, g: 9.8 }, f: (a) => a.vx, u: "m/s", h: ["সর্বোচ্চ বিন্দুতে উল্লম্ব বেগ কত?", "তখন শুধু $v_x = v_0\\cos\\theta$ থাকে।"], s: (a) => [`$v = v_x = 50\\cos 37^\\circ = ${f2(a.vx)}\\text{ ms}^{-1}$`] },
    { q: "একটি বলকে $25\\text{ ms}^{-1}$ বেগে খাড়া ওপরে ছোড়া হলো। সর্বাধিক উচ্চতা কত?", p: { v0: 25, th: 90, h0: 0, g: 9.8 }, f: (a) => a.H, u: "m", h: ["এটি প্রাসের $\\theta = 90^\\circ$ বিশেষ রূপ।", "$H = \\frac{v_0^2}{2g}$"], s: (a) => [`$H = \\frac{25^2}{2 \\times 9.8} = ${f2(a.H)}\\text{ m}$`] },
  ];
  function practice(root) {
    const total = PR.length, upd = () => { const n = Object.values(save.done).filter(Boolean).length; $("prCount").textContent = `${bd(n)} / ${bd(total)} ঠিক`; $("prBar").style.width = (100 * n) / total + "%"; };
    root.innerHTML = `<div class="progress c-rose"><strong id="prCount"></strong><div class="bar"><i id="prBar"></i></div><button class="chip" id="prReset">↺ রিসেট</button></div><div class="stack">${PR.map((p, i) => `<section class="sec c-${["sky", "rose", "sun", "violet", "leaf"][i % 5]} prob${save.done[i] ? " done" : ""}" id="pr${i}">
      <h2 class="sec-title"><span class="num">${bd(i + 1)}</span> সমস্যা</h2><p>${MB(p.q)}</p>
      <div class="row"><input class="ans" type="text" inputmode="decimal" placeholder="উত্তর" aria-label="উত্তর"> <b>${p.u}</b><button class="chip c-leaf on" data-a="chk">✅ যাচাই</button><button class="chip c-sun" data-a="hint">💡 হিন্ট</button><button class="chip c-sky" data-a="sol">📖 সমাধান</button><button class="chip c-violet" data-a="sim">🎬 দেখো</button></div>
      <div class="fb" aria-live="polite"></div></section>`).join("")}</div>`;
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (!b) return; const sec = b.closest(".prob"), i = +sec.id.slice(2), p = PR[i], a = phys(p.p), fb = sec.querySelector(".fb"), act = b.dataset.a;
      if (act === "chk") { const v = num(sec.querySelector(".ans").value), want = p.f(a);
        if (isNaN(v)) fb.innerHTML = "একটা সংখ্যা লেখো।"; else if (Math.abs(v - want) <= Math.max(0.02 * Math.abs(want), 0.05)) { save.done[i] = true; persist(); sec.classList.add("done"); fb.innerHTML = `🎉 ঠিক! উত্তর ≈ ${bd(f2(want))} ${p.u}`; upd(); }
        else { sec.dataset.h = (+sec.dataset.h || 0) + 1; fb.innerHTML = `🤔 এখনো মেলেনি${v > want ? " — একটু বেশি হয়েছে" : " — একটু কম হয়েছে"}। হিন্ট নেবে?`; } }
      if (act === "hint") { const k = Math.min(+sec.dataset.k || 0, p.h.length - 1); sec.dataset.k = k + 1; fb.innerHTML = "💡 " + MB(p.h[k]) + (k < p.h.length - 1 ? " <small>(আরও হিন্ট আছে)</small>" : ""); }
      if (act === "sol") fb.innerHTML = `<div class="steps">${p.s(a).map((l) => `<p>${MB(l)}</p>`).join("")}<p><b>উত্তর: ${bd(f2(p.f(a)))} ${p.u}</b></p></div>`;
      if (act === "sim") go("sim", p.p); });
    $("prReset").onclick = () => { save.done = {}; persist(); root.querySelectorAll(".prob").forEach((s) => { s.classList.remove("done"); s.querySelector(".fb").innerHTML = ""; s.querySelector(".ans").value = ""; }); upd(); };
    upd();
  }

  /* ===================== ট্যাব ===================== */
  const TABS = [["lesson", "🎓", "পাঠ", "sky"], ["sim", "🎮", "সিমুলেটর", "leaf"], ["challenge", "🎯", "চ্যালেঞ্জ", "rose"], ["solver", "🧮", "সমাধান", "violet"], ["practice", "📝", "অনুশীলন", "sun"]];
  const BUILD = { lesson, sim, challenge, solver, practice }, made = {};
  S.phyLab.init = function (app) {
    app.insertAdjacentHTML("beforebegin", `<nav class="labtabs" id="labtabs" aria-label="ল্যাবের অংশ">${TABS.map(([k, e, t, c]) => `<button class="chip c-${c}" data-t="${k}">${e} ${t}</button>`).join("")}</nav>`);
    app.innerHTML = TABS.map(([k]) => `<section id="tab-${k}" hidden></section>`).join("");
    go = (k, p) => { if (!BUILD[k]) k = "lesson"; if (!made[k]) made[k] = BUILD[k]($("tab-" + k));
      TABS.forEach(([t]) => { $("tab-" + t).hidden = t !== k; }); document.querySelectorAll("#labtabs .chip").forEach((b) => b.classList.toggle("on", b.dataset.t === k));
      if (p && k === "sim") made.sim.load(p); history.replaceState(null, "", "#" + k); scrollTo({ top: 0 }); };
    $("labtabs").onclick = (e) => { const t = e.target.dataset.t; if (t) go(t); };
    addEventListener("hashchange", () => go(location.hash.slice(1) || "lesson"));
    go(location.hash.slice(1) || "lesson");
  };
})((window.Study = window.Study || {}));
