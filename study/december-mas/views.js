"use strict";
/* রেন্ডার ফাংশন: মডেল থেকে HTML বানায়, কোনো অবস্থা ধরে রাখে না। */
(function (Study) {
  const { $, bn, esc } = Study.dom;
  const DIG = "০১২৩৪৫৬৭৮৯";
  const bnStr = (s) => String(s).replace(/\d/g, (d) => DIG[d]);
  const pct = (p) => (p.total ? Math.round((p.done / p.total) * 100) : 0);
  const fmtDate = (date, opts) => date.toLocaleDateString("bn-BD", Object.assign({ timeZone: "UTC" }, opts));
  const TYPE_CLASS = { "সাপ্তাহিক রিভিশন + মক": "weekly", "চূড়ান্ত রিভিশন": "final" };

  function ring(p, size) {
    const r = 34;
    const c = 2 * Math.PI * r;
    const v = pct(p);
    return (
      `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 80 80" role="img" aria-label="${bn(v)}%">` +
      `<circle cx="40" cy="40" r="${r}" class="ring-bg"/>` +
      `<circle cx="40" cy="40" r="${r}" class="ring-fg" stroke-dasharray="${(c * v) / 100} ${c}" transform="rotate(-90 40 40)"/>` +
      `<text x="40" y="46" text-anchor="middle" class="ring-txt">${bn(v)}%</text></svg>`
    );
  }

  const bar = (p) => `<div class="bar" aria-hidden="true"><i style="width:${pct(p)}%"></i></div>`;

  function renderSummary(m) {
    const s = m.store.get();
    const o = m.overall();
    const t = m.todayIndex();
    let when;
    if (t < 1) when = `শুরু হবে ${fmtDate(m.dateOf(1), { day: "numeric", month: "long" })}-এ (আর ${bn(1 - t)} দিন)`;
    else if (t > m.lastDay) when = `${bn(m.lastDay)} দিনের রুটিন শেষ`;
    else when = `আজ দিন ${bn(t)} / ${bn(m.lastDay)}`;
    $("summary").innerHTML =
      `<div class="sum-ring">${ring(o, 104)}</div>` +
      `<div class="sum-info"><p class="sum-when">${when}</p>` +
      `<p class="sum-count">${bn(o.done)} / ${bn(o.total)} টপিক সম্পন্ন</p>` +
      `<label class="start"><span>শুরুর তারিখ</span><input type="date" id="start" value="${esc(s.start)}"></label></div>`;
  }

  function renderStrip(m) {
    const s = m.store.get();
    const t = m.todayIndex();
    let html = "";
    m.data.days.forEach((d) => {
      const p = m.dayProgress(d.n);
      const cls = ["chip", TYPE_CLASS[d.type] || "", d.n === s.day ? "sel" : "", d.n === t ? "now" : "", p.total && p.done === p.total ? "full" : ""];
      html +=
        `<button type="button" class="${cls.join(" ")}" data-day="${d.n}" style="--p:${pct(p)}%" aria-pressed="${d.n === s.day}"` +
        `${d.n === t ? ' aria-current="date"' : ""} title="${esc(d.type)}">` +
        `<b>${bn(d.n)}</b><small>${fmtDate(m.dateOf(d.n), { day: "numeric", month: "short" })}</small></button>`;
    });
    $("strip").innerHTML = html;
    $("prev").disabled = s.day <= 1;
    $("next").disabled = s.day >= m.lastDay;
    $("today").disabled = m.clamp(t) === s.day && t >= 1 && t <= m.lastDay;
  }

  function slotHtml(m, slot, done) {
    const p = m.slotProgress(slot);
    const full = p.total && p.done === p.total;
    let body = "";
    if (slot.rid) {
      const lines = slot.note.split(/\s*\n\s*/);
      body =
        `<div class="note">${lines.map((l) => `<p>${esc(l)}</p>`).join("")}</div>` +
        `<label class="topic big"><input type="checkbox" data-key="${slot.rid}"${done[slot.rid] ? " checked" : ""}><span>এই স্লট শেষ</span></label>`;
    } else {
      body = slot.chapters
        .map(
          (c) =>
            `<div class="chapter"><h4>${esc(c.title)}</h4><ul class="topics">` +
            c.topics
              .map((t) => `<li><label class="topic"><input type="checkbox" data-key="t${t.id}"${done["t" + t.id] ? " checked" : ""}><span>${esc(t.t)}</span></label></li>`)
              .join("") +
            `</ul></div>`
        )
        .join("");
    }
    const all = slot.rid ? "" : `<button type="button" class="all" data-all="${slot.s}">${full ? "টিক তোলো" : "সব টিক"}</button>`;
    return (
      `<section class="slot${full ? " full" : ""}" aria-label="স্লট ${bn(slot.s)}">` +
      `<header class="slot-head"><span class="slot-no">স্লট ${bn(slot.s)}</span>` +
      `<span class="slot-time">${bnStr(slot.time)} · ${bn(slot.hours)} ঘণ্টা</span>` +
      `<h3>${esc(slot.subject)}</h3>` +
      `<span class="slot-cnt">${slot.rid ? (full ? "✔" : "") : `${bn(p.done)}/${bn(p.total)}`}</span>${all}</header>` +
      bar(p) + body + `</section>`
    );
  }

  function renderDay(m) {
    const s = m.store.get();
    const d = m.data.days[s.day - 1];
    const p = m.dayProgress(d.n);
    const isNow = d.n === m.todayIndex();
    const hrs = d.slots.reduce((a, x) => a + x.hours, 0);
    $("day").innerHTML =
      `<div class="day-head"><div><h2>দিন ${bn(d.n)} · ${fmtDate(m.dateOf(d.n), { day: "numeric", month: "long", weekday: "long" })}` +
      `${isNow ? '<span class="today-tag">আজ</span>' : ""}</h2>` +
      `<p class="day-type ${TYPE_CLASS[d.type] || ""}">${esc(d.type)} · ${bn(hrs)} ঘণ্টা · ${bn(p.done)}/${bn(p.total)}</p></div>` +
      `<div class="day-ring">${ring(p, 76)}</div></div>` +
      `<div class="slots">${d.slots.map((x) => slotHtml(m, x, s.done)).join("")}</div>`;
  }

  function renderSubjects(m) {
    $("subjects").innerHTML = m
      .subjectStats()
      .map(
        (r) =>
          `<li><div class="sub-row"><span>${esc(r.name)}</span><span>${bn(r.done)}/${bn(r.total)} · ${bn(pct(r))}%</span></div>${bar(r)}</li>`
      )
      .join("");
  }

  Study.mashViews = { renderSummary, renderStrip, renderDay, renderSubjects };
})((window.Study = window.Study || {}));
