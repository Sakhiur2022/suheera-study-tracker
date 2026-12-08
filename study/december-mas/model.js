"use strict";
/*
 * দিন, তারিখ ও অগ্রগতির হিসাব। অবস্থা (শুরুর তারিখ, ✔ দেওয়া টপিক) Observer-এ থাকে
 * এবং localStorage-এ সংরক্ষিত হয়। টপিকের কী: "t<id>", রিভিশন/মক/চূড়ান্ত স্লটের কী: "r<দিন>-<স্লট>"।
 */
(function (Study) {
  const KEY = "december-mas-status-v3";
  const OLD_KEY = "december-mas-status-v2"; // আগের ৩১ দিনের রুটিন; শুধু ✔ নেওয়া হয়, শুরুর তারিখ নয়
  const DAY_MS = 86400000;

  const parseDate = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  const localToday = () => {
    const n = new Date();
    return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
  };
  const validDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(parseDate(s));

  function slotKeys(slot) {
    if (slot.rid) return [slot.rid];
    const keys = [];
    for (const c of slot.chapters) for (const t of c.topics) keys.push("t" + t.id);
    return keys;
  }


  // কোন পত্র দেখাবে। "2nd" = শুধু ২য় পত্র (+ ICT-র মতো পত্রহীন বিষয়), plan.js রুটিন বানায়। ১ম পত্রের ডেটা data.js-এ থাকে, শুধু লুকানো।
  // null = মূল ৩১ দিনের পূর্ণ রুটিন।
  const PAPER_VIEW = "2nd";
  // ২য় পত্র মোডে রুটিন শুরু PLAN.start-এ, শেষ পরীক্ষার আগের দিন (PLAN.exam)
  const PLAN = { start: "2026-12-08", exam: "2027-01-04" };

  function createModel(fullData) {
    const data = PAPER_VIEW ? Study.masPlan.build(fullData, PLAN) : fullData;
    let saved = Study.storage.readJSON(KEY, null);
    if (!saved) saved = { done: (Study.storage.readJSON(OLD_KEY, {}) || {}).done };
    const start = validDate(saved.start) ? saved.start : data.start;
    const done = saved.done && typeof saved.done === "object" ? saved.done : {};
    const lastDay = data.days.length;
    const visible = data.days.filter((d) => d.slots.length).map((d) => d.n);
    // সবচেয়ে কাছের দৃশ্যমান দিন (লুকানো দিনে পড়লে পরের দৃশ্যমান দিন, না থাকলে আগেরটা)
    const clamp = (n) => {
      const c = Math.min(lastDay, Math.max(1, n));
      return visible.find((v) => v >= c) || visible[visible.length - 1] || c;
    };

    const keyCache = new Map();
    const keysOf = (slot) => {
      if (!keyCache.has(slot)) keyCache.set(slot, slotKeys(slot));
      return keyCache.get(slot);
    };

    const store = Study.createObservable({ start, done, day: 1 });
    const tally = (keys) => {
      const d = store.get().done;
      let n = 0;
      for (const k of keys) if (d[k]) n++;
      return { done: n, total: keys.length };
    };

    const model = {
      store,
      data,
      keysOf,
      lastDay,
      exam: PAPER_VIEW ? PLAN.exam : null,
      // পরীক্ষার আর কত দিন বাকি (আজ = ০ হলে পরীক্ষা আজ)
      daysToExam() {
        return PAPER_VIEW ? Math.round((parseDate(PLAN.exam) - localToday()) / DAY_MS) : null;
      },
      clamp,
      visible,
      step(day, dir) {
        const i = visible.indexOf(day);
        return visible[Math.min(visible.length - 1, Math.max(0, i + dir))];
      },
      // আজ শুরুর তারিখ থেকে কত নম্বর দিন (১ = প্রথম দিন; ১-এর কম = শুরু হয়নি; লাস্ট দিনের বেশি = শেষ)
      todayIndex() {
        return Math.round((localToday() - parseDate(store.get().start)) / DAY_MS) + 1;
      },
      dateOf(day) {
        return new Date(parseDate(store.get().start) + (day - 1) * DAY_MS);
      },
      slotProgress: (slot) => tally(keysOf(slot)),
      dayProgress(day) {
        const keys = [];
        for (const s of data.days[day - 1].slots) keys.push(...keysOf(s));
        return tally(keys);
      },
      overall() {
        const keys = [];
        for (const d of data.days) for (const s of d.slots) if (!s.rid) keys.push(...keysOf(s));
        return tally(keys);
      },
      // বিষয়ভিত্তিক টপিক অগ্রগতি + রিভিশন/মক স্লটের অগ্রগতি
      subjectStats() {
        const rows = data.subjects.map((name) => {
          const keys = [];
          for (const d of data.days) for (const s of d.slots) if (!s.rid && s.subject === name) keys.push(...keysOf(s));
          return Object.assign({ name }, tally(keys));
        });
        const rev = [];
        for (const d of data.days) for (const s of d.slots) if (s.rid) rev.push(s.rid);
        rows.push(Object.assign({ name: "রিভিশন, মক ও চূড়ান্ত (স্লট)" }, tally(rev)));
        const spaced = [];
        for (const d of data.days) for (const s of d.slots) if (s.review) for (const r of s.review) spaced.push(r.k);
        if (spaced.length) rows.push(Object.assign({ name: "স্পেসড রিভিশন (১, ৩, ৭ দিন পর)" }, tally(spaced)));
        return rows;
      },
      setStart(value) {
        if (!validDate(value)) return;
        store.set({ start: value });
        store.set({ day: clamp(model.todayIndex()) });
      },
      setDay: (n) => store.set({ day: clamp(n) }),
      setMany(keys, value) {
        const next = Object.assign({}, store.get().done);
        for (const k of keys) {
          if (value) next[k] = 1;
          else delete next[k];
        }
        store.set({ done: next });
      },
      toggle(key) {
        model.setMany([key], !store.get().done[key]);
      },
    };

    store.set({ day: clamp(model.todayIndex()) });
    store.subscribe((s, changed) => {
      if (changed.includes("start") || changed.includes("done")) {
        Study.storage.writeJSON(KEY, { start: s.start, done: s.done });
      }
    });
    return model;
  }

  Study.createMasModel = createModel;
})((window.Study = window.Study || {}));
