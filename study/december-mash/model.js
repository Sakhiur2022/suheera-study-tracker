"use strict";
/*
 * দিন, তারিখ ও অগ্রগতির হিসাব। অবস্থা (শুরুর তারিখ, ✔ দেওয়া টপিক) Observer-এ থাকে
 * এবং localStorage-এ সংরক্ষিত হয়। টপিকের কী: "t<id>", রিভিশন/মক/চূড়ান্ত স্লটের কী: "r<দিন>-<স্লট>"।
 */
(function (Study) {
  const KEY = "december-mash-status-v1";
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

  function createModel(data) {
    const saved = Study.storage.readJSON(KEY, {});
    const start = validDate(saved.start) ? saved.start : data.start;
    const done = saved.done && typeof saved.done === "object" ? saved.done : {};
    const lastDay = data.days.length;
    const clamp = (n) => Math.min(lastDay, Math.max(1, n));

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
      clamp,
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

  Study.createMashModel = createModel;
})((window.Study = window.Study || {}));
