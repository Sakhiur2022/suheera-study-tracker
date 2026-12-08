"use strict";
/* ডিসেম্বর মাস: মডেল, ভিউ ও ইভেন্ট জোড়া লাগায়। */
(function (Study) {
  const { $ } = Study.dom;
  const V = Study.masViews;
  const m = Study.createMasModel(Study.masData);

  function renderAll() {
    const active = document.activeElement;
    const key = active && active.dataset ? active.dataset.key : null;
    V.renderSummary(m);
    V.renderStrip(m);
    V.renderDay(m);
    V.renderSubjects(m);
    if (key) {
      const el = document.querySelector(`input[data-key="${key}"]`);
      if (el) el.focus({ preventScroll: true });
    }
  }
  m.store.subscribe(renderAll);

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "start") m.setStart(t.value);
    else if (t.dataset && t.dataset.key) m.setMany([t.dataset.key], t.checked);
  });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const cur = m.store.get().day;
    if (b.dataset.day) m.setDay(Number(b.dataset.day));
    else if (b.id === "prev") m.setDay(m.step(cur, -1));
    else if (b.id === "next") m.setDay(m.step(cur, 1));
    else if (b.id === "today") m.setDay(m.todayIndex());
    else if (b.dataset.all) {
      const slot = m.data.days[cur - 1].slots.find((s) => s.s === Number(b.dataset.all));
      const keys = m.keysOf(slot);
      const all = keys.every((k) => m.store.get().done[k]);
      m.setMany(keys, !all);
    }
  });

  renderAll();
  const sel = document.querySelector(".chip.sel");
  if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: "nearest", inline: "center" });
})((window.Study = window.Study || {}));
