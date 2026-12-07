"use strict";
/* পদার্থবিজ্ঞান ১ম পত্র · ৩য় অধ্যায় (গতিবিদ্যা): প্রতিটি মোড-পাতার রেন্ডারিং ও সংযোগ। data: book-data.js, study-data.js */
(function (Study) {
  const { $, bn, esc } = Study.dom;
  const B = Study.phy1ch3, md = Study.mdBook;
  const ROOT = "../../../../assets/img/phy1-ch3/";
  const MODES = [
    { k: "revision", e: "⚡", t: "শেষ মুহূর্তের রিভিশন", c: "rose" },
    { k: "blueprint", e: "📐", t: "ব্লুপ্রিন্ট", c: "sky" },
    { k: "concepts", e: "💡", t: "মূল ধারণা", c: "sun" },
    { k: "points", e: "📌", t: "মূল বিষয় (পয়েন্টে)", c: "violet" },
    { k: "book", e: "📖", t: "পুরো বই", c: "leaf" },
    { k: "lab", e: "🎯", t: "ল্যাবসমূহ", c: "rose" },
  ];
  const figKey = (frag) => Object.keys(B.figs).find((k) => k.includes(frag)) || frag;
  const figUrl = (k) => ROOT + k + ".png";
  const strip = (frags) => `<div class="fig-strip">${frags.map((f) => { const k = figKey(f);
    return `<figure class="fig-thumb"><img src="${figUrl(k)}" alt="${esc(B.figs[k] || "")}" loading="lazy" data-zoom><figcaption>${esc(B.figs[k] || "")}</figcaption></figure>`; }).join("")}</div>`;
  const stars = (n) => "★".repeat(n) + "☆".repeat(3 - n);
  const link = (find) => `../book/index.html#q=${encodeURIComponent(find)}`;
  const N = (t) => String(t).normalize("NFD").replace(/[\u200c\u200d]/g, "").toLowerCase(); // বাংলা বর্ণের সমতুল্য এনকোডিং মেলাতে

  function modebar(cur) {
    const BASE = document.body.dataset.base || "../";
    $("modebar").innerHTML = `<a class="chip" href="${BASE}index.html">🏠 হোম</a>` + MODES.map((m) =>
      `<a class="chip c-${m.c}" href="${BASE}${m.k}/index.html"${m.k === cur ? ' aria-current="page"' : ""}>${m.e} ${m.t}</a>`).join("");
    const on = $("modebar").querySelector("[aria-current]"); if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
  }

  /* ---------- রিভিশন ---------- */
  function revision(app) {
    const KEY = "phy1-ch3-revision-v1", saved = Study.storage.readJSON(KEY, {});
    const total = B.revision.reduce((a, g) => a + g.items.length, 0);
    app.innerHTML = `<div class="progress c-rose"><strong id="pcount"></strong><div class="bar"><i id="pbar"></i></div>
      <label class="chip" style="--c:var(--rose)"><input type="checkbox" id="hide"> 🙈 উত্তর লুকাও</label><button class="chip" id="reset">↺ রিসেট</button></div>
      <div class="stack">${B.revision.map((g, gi) => `<section class="sec c-${g.c}"><h2 class="sec-title"><span class="num">${bn(gi + 1)}</span>${g.e} ${esc(g.t)}</h2>${strip(g.figs)}
        ${g.items.map((it, i) => `<div class="fact c-${g.c}${saved["g" + gi + "-" + i] ? " done" : ""}"><input type="checkbox" data-id="g${gi}-${i}" aria-label="মনে আছে"${saved["g" + gi + "-" + i] ? " checked" : ""}>
        <div><div class="q">${md.inline(it[0])}</div><div class="a">${md.inline(it[1])}</div></div></div>`).join("")}</section>`).join("")}</div>`;
    const update = () => { const n = Object.values(saved).filter(Boolean).length;
      $("pcount").textContent = `${bn(n)} / ${bn(total)} মনে আছে`; $("pbar").style.width = (100 * n / total) + "%"; };
    app.addEventListener("change", (e) => { const t = e.target;
      if (t.id === "hide") { app.classList.toggle("hide-ans", t.checked); return; }
      if (!t.dataset.id) return; saved[t.dataset.id] = t.checked; t.closest(".fact").classList.toggle("done", t.checked); Study.storage.writeJSON(KEY, saved); update(); });
    app.addEventListener("click", (e) => { if (e.target.classList.contains("a") && app.classList.contains("hide-ans")) e.target.classList.toggle("show"); });
    $("reset").onclick = () => { Object.keys(saved).forEach((k) => delete saved[k]); Study.storage.writeJSON(KEY, saved);
      app.querySelectorAll(".fact").forEach((f) => { f.classList.remove("done"); f.querySelector("input").checked = false; }); update(); };
    update();
  }

  /* ---------- ব্লুপ্রিন্ট ---------- */
  function blueprint(app) {
    const QN = { 1: "ক · জ্ঞান (১)", 2: "খ · অনুধাবন (২)", 3: "গ · প্রয়োগ (৩)", 4: "ঘ · উচ্চতর দক্ষতা (৪)" };
    app.innerHTML = `<div class="stack"><section class="sec c-sky"><h2 class="sec-title">📐 কীভাবে পড়বে</h2>
      <p class="muted">প্রতিটি টপিকে কোন ধরনের প্রশ্ন আসার সম্ভাবনা, কী আঁকতে হবে ও কোন পার্থক্য মুখস্থ — এক নজরে। <strong>এটি বইয়ের বিষয়বস্তু বিশ্লেষণ করে বানানো অনুমানভিত্তিক গাইড, বোর্ডের অফিসিয়াল ব্লুপ্রিন্ট নয়।</strong></p>
      <div class="legend">${[1, 2, 3, 4].map((n) => `<div><span class="tag q${n}">${QN[n]}</span></div>`).join("")}</div>
      <div class="toolbar" style="margin-top:12px" id="filters">${[["0", "সব"], ["3", "★★★ অবশ্যই"], ["2", "★★ গুরুত্বপূর্ণ"], ["1", "★ পরে"]].map(([v, l], i) =>
        `<button class="chip c-sky${i ? "" : " on"}" data-f="${v}">${l}</button>`).join("")}</div></section>
      <div class="cards" id="bpcards">${B.blueprint.map((b, i) => `<article class="card c-sky" data-s="${b.s}"><div class="stars" title="গুরুত্ব">${stars(b.s)}</div>
        <h3>${bn(i + 1)}. ${esc(b.t)}</h3><div class="lbl">সম্ভাব্য প্রশ্ন</div><div class="tags">${b.q.map((n) => `<span class="tag q${n}">${QN[n]}</span>`).join("")}</div>
        <div class="lbl">✏️ আঁকতে হবে</div>${strip(b.draw)}
        ${b.diffs.length ? `<div class="lbl">🔁 মুখস্থ পার্থক্য</div><div class="tags">${b.diffs.map((d) => `<span class="tag diff">${esc(d)}</span>`).join("")}</div>` : ""}
        <a class="go" href="${link(b.find)}">বইয়ে দেখো →</a></article>`).join("")}</div></div>`;
    $("filters").addEventListener("click", (e) => { const f = e.target.dataset.f; if (f == null) return;
      $("filters").querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === e.target));
      document.querySelectorAll("#bpcards .card").forEach((c) => { c.hidden = f !== "0" && c.dataset.s !== f; }); });
  }

  /* ---------- মূল ধারণা ---------- */
  function concepts(app) {
    const cols = ["sun", "leaf", "sky", "violet", "rose"];
    app.innerHTML = `<div class="cards">${B.concepts.map((c, i) => `<article class="card concept c-${cols[i % 5]}"><h3>${c.e} ${esc(c.t)}</h3>${strip(c.figs)}
      <p class="one">${md.inline(c.one)}</p><p class="why">🎯 ${md.inline(c.why)}</p><p class="hook">🪝 ${md.inline(c.hook)}</p>
      <a class="go" href="${link(c.find)}">বিস্তারিত পড়ো →</a></article>`).join("")}</div>`;
  }

  /* ---------- মূল বিষয় (পয়েন্টে) ---------- */
  function points(app) {
    app.innerHTML = `<div class="toolbar" style="margin-bottom:14px"><button class="chip c-violet on" id="open">সব খোলো</button><button class="chip c-violet" id="shut">সব বন্ধ করো</button></div>
      <div class="stack">${B.points.map((p, i) => `<details class="pt c-${p.c}" open><summary>${bn(i + 1)}. ${p.e} ${esc(p.t)}</summary><div class="body">${strip(p.figs)}
        <ol>${p.pts.map((x) => `<li><span>${md.inline(x)}</span></li>`).join("")}</ol><p><a class="go" href="${link(p.find)}">বইয়ে দেখো →</a></p></div></details>`).join("")}</div>`;
    const all = (v) => app.querySelectorAll("details").forEach((d) => (d.open = v));
    $("open").onclick = () => all(true); $("shut").onclick = () => all(false);
  }

  /* ---------- পুরো বই ---------- */
  function book(app) {
    const r = md.render(B.book, { figUrl });
    const toc = r.toc.filter((h) => h.level === 2 || h.level === 3);
    app.innerHTML = `<div class="reader"><aside class="toc" id="toc"><input id="tq" type="search" placeholder="🔎 সূচি খোঁজো" aria-label="সূচি খোঁজো">
      ${toc.map((h) => `<a href="#${h.id}" class="l${h.level}">${esc(h.text)}</a>`).join("")}</aside>
      <article class="book" id="bk"><div class="toolbar"><button class="chip c-leaf toc-toggle" id="tt">☰ সূচি</button><span class="grow"></span>
      <button class="chip" id="fm" aria-label="লেখা ছোট করো">A−</button><button class="chip" id="fp" aria-label="লেখা বড়ো করো">A+</button></div>${r.html}</article></div>
      <button class="to-top" id="up" aria-label="উপরে যাও" hidden>↑</button>`;
    const toc$ = $("toc"), bk = $("bk");
    if (matchMedia("(max-width: 900px)").matches) toc$.hidden = true;
    $("tt").onclick = () => (toc$.hidden = !toc$.hidden);
    $("tq").oninput = (e) => { const q = N(e.target.value.trim()); toc$.querySelectorAll("a").forEach((a) => (a.hidden = !!q && !N(a.textContent).includes(q))); };
    toc$.addEventListener("click", (e) => { if (e.target.tagName === "A" && matchMedia("(max-width: 900px)").matches) toc$.hidden = true; });
    let size = Study.storage.readJSON("phy1-ch3-fontsize", 1.04);
    const setSize = (v) => { size = Math.max(0.85, Math.min(1.6, v)); bk.style.setProperty("--bk-size", size + "rem"); Study.storage.writeJSON("phy1-ch3-fontsize", size); };
    setSize(size); $("fm").onclick = () => setSize(size - 0.08); $("fp").onclick = () => setSize(size + 0.08);
    // চলতি অংশ হাইলাইট + উপরে-যাও বোতাম
    const links = new Map([...toc$.querySelectorAll("a")].map((a) => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver((es) => es.forEach((e) => { const a = links.get(e.target.id); if (a && e.isIntersecting) { links.forEach((x) => x.classList.remove("on")); a.classList.add("on"); if (!toc$.hidden) toc$.scrollTop = a.offsetTop - toc$.clientHeight / 2; } }), { rootMargin: "-10% 0px -80% 0px" });
    bk.querySelectorAll("h2.bk-h, h3.bk-h").forEach((h) => io.observe(h));
    addEventListener("scroll", () => ($("up").hidden = scrollY < 800), { passive: true });
    $("up").onclick = () => scrollTo({ top: 0, behavior: "smooth" });
    // #q=শব্দ -> প্রথম মিলে যাওয়া শিরোনামে যাও
    const jump = () => { const m = decodeURIComponent(location.hash).match(/^#q=(.+)$/); if (!m) return;
      const h = [...bk.querySelectorAll(".bk-h")].find((x) => N(x.textContent).includes(N(m[1]))); if (!h) return;
      h.scrollIntoView({ block: "start", behavior: "instant" }); h.classList.remove("flash"); void h.offsetWidth; h.classList.add("flash"); };
    addEventListener("hashchange", jump); setTimeout(jump, 60);
  }

  /* ---------- ছবি বড়ো করা ---------- */
  function lightbox() {
    const lb = document.createElement("div"); lb.className = "lightbox"; lb.hidden = true;
    lb.innerHTML = `<figure><img alt=""><figcaption></figcaption></figure>`; document.body.appendChild(lb);
    document.addEventListener("click", (e) => { const im = e.target.closest("img[data-zoom]"); if (!im) return;
      lb.querySelector("img").src = im.src; lb.querySelector("figcaption").textContent = im.alt; lb.hidden = false; });
    lb.onclick = () => (lb.hidden = true); addEventListener("keydown", (e) => { if (e.key === "Escape") lb.hidden = true; });
  }

  Study.phyPage = { init(mode) { modebar(mode); lightbox(); ({ revision, blueprint, concepts, points, book, lab() {} })[mode]($("app")); } };
})((window.Study = window.Study || {}));
