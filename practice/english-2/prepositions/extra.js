window.extra = ({ S, save, $, view, bn, mix, choices, pairs }) => {
  const { types } = window.PREP;
  S.miss = S.miss || {};
  const has = p => /^[a-z]+$/.test(p[1]) && new RegExp(`\\b${p[1]}\\b`).test(p[0]);
  const list = pairs.filter(has);
  const weak = () => list.filter(p => S.miss[p[0]]).sort((a, b) => S.miss[b[0]].w - S.miss[a[0]].w);
  // a missed pair leaves the notebook after 3 correct answers in a row
  function mark(phrase, ok) {
    const m = S.miss[phrase];
    if (!ok) S.miss[phrase] = { n: 0, w: (m ? m.w : 0) + 1 };
    else if (m && ++m.n >= 3) delete S.miss[phrase];
    save();
  }
  const btn = (label, fn) => { const b = document.createElement("button"); b.className = "btn"; b.textContent = label; b.onclick = fn; return b; };
  const layout = top => view.innerHTML = `${top}<p class="big" id="q"></p><div class="dock"><p id="why" aria-live="polite"></p><div id="opts"></div><div class="row" id="next"></div></div>`;
  function question([phrase, ans, why], done) {
    $("q").textContent = phrase.replace(new RegExp(`\\b${ans}\\b`), "___");
    $("why").textContent = ""; $("next").replaceChildren(); $("opts").hidden = false;
    choices($("opts"), ans, [...why.matchAll(/([a-z]+)-ও চলে/g)].map(m => m[1]), ok => {
      mark(phrase, ok);
      $("why").textContent = `${ok ? "✅" : "❌"} ${phrase} · ${why}`;
      done(ok);
    });
  }
  function run(title, deck) {
    let i = 0, hit = 0;
    const cards = mix(deck).slice(0, 15);
    const ask = () => {
      layout(`<h2 class="sec-title">${title}</h2><p>কার্ড ${bn(i + 1)}/${bn(cards.length)} · ✅ ${bn(hit)}</p>`);
      question(cards[i], ok => {
        if (ok) hit++;
        i++;
        $("next").append(i < cards.length ? btn("পরের কার্ড", ask) : btn(`শেষ: ${bn(hit)}/${bn(cards.length)} · ডেক তালিকা`, decks));
      });
    };
    ask();
  }
  function decks() {
    const w = weak();
    view.innerHTML = `<h2 class="sec-title">🃏 ফ্ল্যাশকার্ড</h2><p>ধরন বেছে নাও। প্রতি রাউন্ডে ১৫টি পর্যন্ত কার্ড।</p><div class="row"></div><h3>বেশি ভুল হওয়া</h3><p></p>`;
    const row = view.querySelector(".row");
    const book = btn(`📕 ভুলের খাতা (${bn(w.length)})`, () => run("📕 ভুলের খাতা", w.slice(0, 15)));
    book.disabled = !w.length; row.append(book);
    types.forEach((t, k) => {
      const d = list.filter(p => p[3] === k);
      if (d.length) row.append(btn(`${t} (${bn(d.length)})`, () => run(t, d)));
    });
    view.lastChild.textContent = w.slice(0, 8).map(p => `${p[0]} (${bn(S.miss[p[0]].w)} বার)`).join(", ") || "এখনো কোনো ভুল জমা নেই।";
  }
  function boss() {
    let hp = 20, life = 5, queue = [];
    const ids = [...new Set(list.map(p => p[3]))];
    const ask = () => {
      if (!queue.length) queue = mix(ids);
      const k = queue.pop(), old = weak().filter(p => p[3] === k);
      const pool = old.length && Math.random() < .6 ? old : list.filter(p => p[3] === k);
      layout(`<h2 class="sec-title">👹 বস চ্যালেঞ্জ <span class="pill">${types[k]}</span></h2><p>👹 <progress max="20" value="${hp}"></progress> ${bn(hp)}<br>তুমি ${"❤️".repeat(life)}</p>`);
      question(pool[Math.random() * pool.length | 0], ok => {
        ok ? hp-- : life--;
        if (!hp) { S.xp += 100; save(); }
        $("next").append(!hp ? btn("🏆 বস হেরে গেছে! +১০০ XP · আবার খেলো", boss) : !life ? btn("💀 বস জিতেছে · আবার লড়ো", boss) : btn("পরের আঘাত", ask));
      });
    };
    ask();
  }
  function twins() {
    view.innerHTML = `<h2 class="sec-title">🔀 একই শব্দ, ভিন্ন অর্থ</h2><p>শব্দ বেছে নাও। বাক্যগুলো তোমার passage থেকে।</p><div class="row"></div><div class="stack"></div>`;
    const [row, out] = [view.querySelector(".row"), view.querySelector(".stack")];
    row.append(...window.TWINS.map(([word, uses]) => btn(word, () => {
      out.innerHTML = uses.map(([p, m, n, x]) => `<div class="card"><h3>${word} <span class="pill">${p}</span></h3><p>${m}</p><p class="muted">${x.replace(`[${p}]`, `<b>${p}</b>`)} (passage ${bn(n)})</p></div>`).join("");
    })));
    row.firstChild.click();
  }
  return { decks, boss, twins, mark };
};
