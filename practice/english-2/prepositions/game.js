(() => {
const { cases, pairs } = window.PREP, KEY = "eng2-prep-v1";
const $ = id => document.getElementById(id), view = $("view");
const bn = n => String(n).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[d]);
const mix = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
let S = { xp: 0, best: 0, streak: 0, top: 0, solved: {}, seen: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
let timer;

const ranks = ["নবিশ", "খোঁজারু", "গোয়েন্দা", "ইন্সপেক্টর", "মাস্টার গোয়েন্দা"];
const badges = [["🔥", "টানা ১০টি ঠিক", () => S.top >= 10], ["📁", "প্রথম কেস শেষ", () => Object.keys(S.solved).length >= 1],
  ["🗄️", "১০টি কেস শেষ", () => Object.keys(S.solved).length >= 10], ["⚡", "স্প্রিন্টে ১৫টি", () => S.best >= 15],
  ["🧭", "১০টি অবস্থান দেখা", () => Object.keys(S.seen).length >= 10], ["🏆", "১০০০ XP", () => S.xp >= 1000]];
function hud() {
  const l = Math.floor(S.xp / 100);
  $("hud").innerHTML = `<span>🎖️ লেভেল ${bn(l + 1)} · ${ranks[Math.min(ranks.length - 1, l >> 1)]}</span><span class="bar"><i style="width:${S.xp % 100}%"></i></span><span>${bn(S.xp)} XP</span><span>🔥 ${bn(S.streak)}</span>`;
}
function score(ok) {
  S.streak = ok ? S.streak + 1 : 0;
  S.top = Math.max(S.top, S.streak);
  if (ok) S.xp += 5 + Math.min(S.streak, 5);
  save(); hud();
}
function choices(box, answer, also, done) {
  const pool = ["of", "in", "to", "for", "on", "from", "with", "at", "by", "into", "about"].filter(x => x !== answer && !also.includes(x));
  box.className = "grid";
  box.replaceChildren(...mix([answer, ...mix(pool).slice(0, 3)]).map(w => {
    const b = document.createElement("button");
    b.className = "btn"; b.textContent = w;
    b.onclick = () => {
      const ok = w === answer || also.includes(w);
      box.querySelectorAll("button").forEach(x => { x.disabled = true; if (x.textContent === answer) x.classList.add("ok"); });
      b.classList.add(ok ? "ok" : "no");
      score(ok); done(ok);
    };
    return b;
  }));
}

function caseList() {
  view.innerHTML = `<h2 class="sec-title">📁 কেস ফাইল</h2><p>প্রতিটি passage একটি কেস। ৩টি ❤️ শেষ হওয়ার আগে ১০টি সূত্র মেলাও।</p><div class="grid"></div>`;
  view.lastChild.append(...cases.map((c, i) => {
    const b = document.createElement("button");
    b.className = "btn"; b.title = c[0];
    b.textContent = `${bn(i + 1)} ${S.solved[i] ? "⭐".repeat(S.solved[i]) : ""}`;
    b.onclick = () => play(i);
    return b;
  }));
}
function play(i) {
  const [src, text, blanks] = cases[i];
  let n = 0, life = 3;
  view.innerHTML = `<h2 class="sec-title">কেস ${bn(i + 1)} <span class="pill">${src || "অনুশীলন"}</span></h2><p id="life"></p>
    <p class="story">${text.split("~").map((t, k) => t + (k < 10 ? `<span class="gap" id="g${k}">${"abcdefghij"[k]}</span>` : "")).join("")}</p><div class="dock"><p id="why" aria-live="polite"></p><div id="opts"></div><div class="row" id="next"></div></div>`;
  const button = (label, fn) => { const b = document.createElement("button"); b.className = "btn"; b.textContent = label; b.onclick = fn; $("next").append(b); };
  const ask = () => {
    const [ans, also, why] = blanks[n];
    $("life").textContent = "❤️".repeat(life) + "🤍".repeat(3 - life);
    $("why").textContent = ""; $("next").replaceChildren();
    $("opts").hidden = false;
    $("g" + n).classList.add("now");
    $("g" + n).scrollIntoView({ block: "center", behavior: "smooth" });
    choices($("opts"), ans, also, ok => {
      if (!ok) life--;
      const g = $("g" + n); g.textContent = ans; g.classList.remove("now");
      $("life").textContent = "❤️".repeat(life) + "🤍".repeat(3 - life);
      $("why").textContent = (ok ? "✅ " : "❌ ") + why;
      n++;
      setTimeout(() => { if ($("next").children.length) $("opts").hidden = true; }, 700);
      if (!life) button("আবার তদন্ত করো", () => play(i));
      else if (n < 10) button("পরের সূত্র", ask);
      else { S.solved[i] = Math.max(life, S.solved[i] || 0); save(); hud(); button(`কেস শেষ ${"⭐".repeat(life)} · তালিকায় ফেরো`, caseList); }
    });
  };
  ask();
}

function sprint() {
  view.innerHTML = `<h2 class="sec-title">⚡ ৬০ সেকেন্ড স্প্রিন্ট</h2><p>সেরা: ${bn(S.best)}। যত পারো জোড়া মেলাও।</p><button class="btn">শুরু করো</button>`;
  view.querySelector("button").onclick = () => {
    let left = 60, hit = 0;
    const list = pairs.filter(p => /^[a-z]+$/.test(p[1]) && new RegExp(`\\b${p[1]}\\b`).test(p[0]));
    view.innerHTML = `<p id="clock" class="pill"></p><p class="big" id="q"></p><div class="dock"><p id="why"></p><div id="opts"></div></div>`;
    const tick = () => $("clock").textContent = `⏱️ ${bn(left)} · ✅ ${bn(hit)}`;
    const ask = () => {
      const [phrase, ans, why] = list[Math.random() * list.length | 0];
      $("q").textContent = phrase.replace(new RegExp(`\\b${ans}\\b`), "___");
      choices($("opts"), ans, [], ok => {
        if (ok) hit++; tick(); Study2.mark(phrase, ok);
        $("why").textContent = `${phrase} · ${why}`;
        setTimeout(() => { if (left > 0 && $("q")) ask(); }, ok ? 500 : 1600);
      });
    };
    tick(); ask();
    timer = setInterval(() => {
      left--; tick();
      if (!left) { clearInterval(timer); S.best = Math.max(S.best, hit); save(); hud(); sprint(); }
    }, 1000);
  };
}

// [word, meaning, end x, end y, start x, start y]; box spans x 150–250, y 90–170
const places = [["in", "ভিতরে", 200, 150], ["on", "উপরে, গায়ে লেগে", 200, 76], ["over", "উপরে, না ছুঁয়ে", 200, 35],
  ["under", "নিচে", 200, 192], ["beside", "পাশে", 280, 156], ["behind", "পিছনে", 245, 90], ["between", "দুইয়ের মাঝে", 300, 150],
  ["at", "একটি বিন্দুতে", 340, 180], ["into", "বাইরে থেকে ভিতরে", 200, 150, 40, 40], ["onto", "গিয়ে উপরে ওঠা", 200, 76, 40, 180],
  ["through", "ভেতর দিয়ে পার", 370, 135, 30, 135], ["across", "এপার থেকে ওপার", 370, 185, 30, 185], ["towards", "দিকে", 125, 150, 30, 150]];
function lab() {
  view.innerHTML = `<h2 class="sec-title">🧭 অবস্থান ল্যাব</h2><svg viewBox="0 0 400 210" role="img" aria-label="বল ও বাক্স">
    <circle id="ball" r="14" fill="#e8590c"/><rect x="150" y="90" width="100" height="80" fill="#8b5cf6" fill-opacity=".35" stroke="currentColor" stroke-width="3"/>
    <rect id="two" x="350" y="90" width="40" height="80" fill="none" stroke="currentColor" stroke-width="3"/><circle id="pin" cx="340" cy="180" r="4" fill="currentColor"/></svg>
    <p class="big" id="say">একটি শব্দ চাপো</p><div class="dock"><div id="opts"></div><div class="row" id="words"></div><button class="btn" id="test">🎯 আমাকে পরীক্ষা করো</button></div>`;
  const move = (p) => {
    const [w, , x, y, sx, sy] = p, ball = $("ball"), to = `translate(${x}px,${y}px)`;
    $("two").style.display = w === "between" ? "" : "none";
    $("pin").style.display = w === "at" ? "" : "none";
    ball.getAnimations().forEach(a => a.cancel());
    ball.style.transform = to;
    if (sx) ball.animate([{ transform: `translate(${sx}px,${sy}px)` }, { transform: to }], { duration: 1200, easing: "ease-in-out" });
  };
  move(places[0]);
  $("words").append(...places.map(p => {
    const b = document.createElement("button");
    b.className = "btn"; b.textContent = p[0];
    b.onclick = () => { move(p); $("opts").replaceChildren(); $("say").textContent = `${p[0]} = ${p[1]}`; S.seen[p[0]] = 1; save(); hud(); };
    return b;
  }));
  $("test").onclick = () => {
    const p = places[Math.random() * places.length | 0], others = mix(places.filter(x => x !== p)).slice(0, 3);
    move(p); $("say").textContent = "বলটি কোথায় / কোন দিকে?";
    $("opts").className = "row";
    $("opts").replaceChildren(...mix([p, ...others]).map(o => {
      const b = document.createElement("button");
      b.className = "btn"; b.textContent = o[0];
      b.onclick = () => { const ok = o === p; score(ok); b.classList.add(ok ? "ok" : "no"); $("say").textContent = `${ok ? "✅" : "❌"} ${p[0]} = ${p[1]}`; [...$("opts").children].forEach(x => x.disabled = true); };
      return b;
    }));
  };
}
function wall() {
  view.innerHTML = `<h2 class="sec-title">🏅 ব্যাজ</h2><div class="row">${badges.map(([i, t, f]) => `<span class="btn" style="opacity:${f() ? 1 : .35}">${f() ? i : "🔒"} ${t}</span>`).join("")}</div>`;
}

const Study2 = window.extra({ S, save, $, view, bn, mix, choices, pairs });
const tabs = [["🃏 কার্ড", Study2.decks], ["👹 বস", Study2.boss], ["🔀 যমজ", Study2.twins], ["📁 কেস", caseList], ["⚡ স্প্রিন্ট", sprint], ["🧭 ল্যাব", lab], ["🏅 ব্যাজ", wall]];
tabs.forEach(([label, fn], i) => {
  const b = document.createElement("button");
  b.className = "btn"; b.textContent = label; b.setAttribute("aria-pressed", label === "📁 কেস");
  b.onclick = () => { clearInterval(timer); [...$("tabs").children].forEach(x => x.setAttribute("aria-pressed", x === b)); fn(); };
  $("tabs").append(b);
});
hud(); caseList();
})();
