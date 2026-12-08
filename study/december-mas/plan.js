"use strict";
/*
 * ২য় পত্র মোডের রুটিন বানায় (মূল data.js না ছুঁয়ে)। পরীক্ষার আগের দিন পর্যন্ত, চারটি পদ্ধতিতে:
 *  - Interleaving: প্রতিদিন ৪টি আলাদা বিষয় ঘুরিয়ে (এক বিষয় টানা নয়)
 *  - Spaced repetition: প্রতিটি পড়া ১, ৩ ও ৭ দিন পর স্লট ১-এর প্রথম পোমোডোরোতে ঝালানো
 *  - Active recall: প্রতিটি স্লটের শেষ পোমোডোরো বই বন্ধ করে লিখে/প্রশ্ন সমাধানে; পরে মক টেস্ট
 *  - Pomodoro: ২৫ মি. + ৫ মি. বিরতি (২ ঘণ্টা = ৪টি, ১.৫ ঘণ্টা = ৩টি)
 * ভারী শুরু, হালকা শেষ: শিখন (সপ্তাহ ১–২) → প্র্যাকটিস → মক → ক্রমে কমে আসা দিন।
 * টপিকের "t<id>" একই থাকে, তাই আগের ✔ বজায় থাকে।
 */
(function (Study) {
  const DAY_MS = 86400000;
  const parseDate = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  const FIRST = /(?:১ম|1st)/;
  const SUFFIX = /\s*\((?:শুরু|শেষাংশ|চলমান)\)\s*$/;
  const SLOT_TIMES = [["06:30–08:30", 2], ["09:00–11:00", 2], ["16:00–17:30", 1.5], ["19:00–20:30", 1.5]];
  const GAPS = [1, 3, 7];
  const TAIL_DAYS = 7;
  const short = (t) => (t.split("·")[1] || t).trim();
  const bnStr = (x) => String(x).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
  const pomCount = (h) => Math.max(1, Math.floor(h * 2));

  const TXT = {
    R: "২৫ মি. — উপরের তালিকা ধরে প্রতিটি ~২ মিনিটে বই না দেখে মনে করো; আটকালে দাগ দিয়ে রাখো",
    L: "বুঝে নিজের ভাষায় নোট/সূত্র লেখো, মুখস্থ নয়",
    A: "বই বন্ধ করে টপিকগুলোর সংজ্ঞা/সূত্র/চিত্র লেখো, তারপর ২–৩টি বোর্ড প্রশ্ন সমাধান করে মিলিয়ে ভুল ভুলের খাতায় তোলো",
    P: "এই অধ্যায়গুলোর বোর্ড/মডেল প্রশ্ন সময় ধরে সমাধান করো, বই দেখে নয়",
    E: "ভুল প্রশ্নের সূত্র/ধারণা আবার লিখে ভুলের খাতায় তোলো",
    M: "পরীক্ষার মতো সময় ধরে, বই দেখা নিষেধ",
    W: "সূত্র/ধারণা আবার শিখে সঙ্গে সঙ্গে ২–৩টি প্রশ্ন সমাধান করো",
    Q: "শুধু নোট, সূত্র ও ভুলের খাতা; নতুন কিছু নয়",
  };
  const poms = (codes) => codes.map((c) => [c, TXT[c]]);
  const repeat = (c, n) => Array.from({ length: n }, () => c);

  // ১ম পত্র বাদ দিয়ে বিষয় অনুযায়ী ২য় পত্র/পত্রহীন অধ্যায় (ভাগ হয়ে থাকা অধ্যায় জোড়া লাগিয়ে, মূল ক্রমে)
  function collect(data) {
    const by = new Map(data.subjects.map((s) => [s, []]));
    const idx = new Map();
    for (const d of data.days)
      for (const s of d.slots) {
        if (s.rid) continue;
        for (const c of s.chapters) {
          if (FIRST.test(c.title.split("·")[0])) continue;
          const base = c.title.replace(SUFFIX, "");
          const key = s.subject + "|" + base;
          let ch = idx.get(key);
          if (!ch) {
            ch = { title: base, topics: [] };
            idx.set(key, ch);
            by.get(s.subject).push(ch);
          }
          ch.topics.push(...c.topics);
        }
      }
    return by;
  }

  // বিষয়ের পরের n টি টপিক নিয়ে অধ্যায়ের অংশ বানায় (ভাগ হলে শুরু/চলমান/শেষাংশ লেখে)
  function take(queue, n) {
    const items = queue.splice(0, n);
    const parts = [];
    for (const it of items) {
      const last = parts[parts.length - 1];
      if (last && last.ch === it.ch) last.topics.push(it.topic);
      else parts.push({ ch: it.ch, topics: [it.topic] });
    }
    return parts.map((p) => {
      const first = p.ch.taken === 0;
      p.ch.taken += p.topics.length;
      const lastPart = p.ch.taken === p.ch.topics.length;
      const tag = first && lastPart ? "" : first ? " (শুরু)" : lastPart ? " (শেষাংশ)" : " (চলমান)";
      return { title: p.ch.title + tag, topics: p.topics };
    });
  }

  function build(data, plan) {
    const nDays = Math.round((parseDate(plan.exam) - parseDate(plan.start)) / DAY_MS);
    const chaptersBy = collect(data);
    const subjects = data.subjects.filter((s) => chaptersBy.get(s).length);
    chaptersBy.forEach((list) => list.forEach((ch) => (ch.taken = 0)));
    const queues = new Map(subjects.map((s) => [s, chaptersBy.get(s).flatMap((ch) => ch.topics.map((topic) => ({ ch, topic })))]));
    const rest = () => subjects.reduce((a, s) => a + queues.get(s).length, 0);

    const days = [];
    const learnDay = (n) => days[n - 1];

    // দিন n-এর স্পেসড রিভিশন তালিকা: ১, ৩, ৭ দিন আগে শেখা বিষয়ের সেশন
    function reviewFor(n) {
      const items = [];
      for (const gap of GAPS) {
        const src = days[n - gap - 1];
        if (!src || !src.learn) continue;
        for (const sl of src.slots) {
          if (!sl.chapters) continue;
          const more = sl.chapters.length > 1 ? ` +${bnStr(sl.chapters.length - 1)}টি` : "";
          items.push({ gap, label: `${sl.subject} — ${short(sl.chapters[0].title.replace(SUFFIX, ""))}${more}` });
        }
      }
      return items.map((r, i) => Object.assign(r, { k: `v${n}-${i + 1}` }));
    }
    const withReview = (slot, review, codes) => {
      if (review.length) {
        slot.review = review;
        codes = ["R"].concat(codes);
      }
      slot.pom = poms(codes);
      return slot;
    };

    // ১) শিখন পর্ব — ভারী: প্রতিদিন ৪ স্লট, প্রতি স্লটে আলাদা বিষয় (interleaving)
    while (rest() > 0) {
      const n = days.length + 1;
      const review = reviewFor(n);
      const order = subjects.filter((s) => queues.get(s).length).sort((a, b) => queues.get(b).length - queues.get(a).length).slice(0, 4);
      const slots = SLOT_TIMES.map(([time, hours], i) => {
        const total = pomCount(hours);
        const hasR = i === 0 && review.length > 0;
        const learnPoms = total - (hasR ? 1 : 0);
        const slot = { s: i + 1, time, hours };
        if (order[i]) {
          slot.subject = order[i];
          const q = queues.get(order[i]);
          let cap = Math.round(learnPoms * 1.5);
          if (q.length - cap <= 2) cap = q.length; // ২টির কম টপিক পড়ে থাকলে এই স্লটেই নিয়ে নাও
          slot.chapters = take(q, cap);
          return withReview(slot, hasR ? review : [], [...repeat("L", learnPoms - 1), "A"]);
        }
        // শেষ শিখন দিনে ফাঁকা স্লট: প্র্যাকটিস
        slot.subject = "রিভিশন ও মক";
        slot.rid = `p${n}-${i + 1}`;
        slot.note = "আজ ও গত কয়েকদিনের পড়া থেকে বোর্ড/মডেল প্রশ্ন সময় ধরে সমাধান (Active recall)";
        return withReview(slot, hasR ? review : [], [...repeat("P", learnPoms - 1), "E"]);
      });
      days.push({ n, type: "বিষয়ভিত্তিক রিভিশন", learn: true, slots });
    }
    const L = days.length;

    // ২) প্র্যাকটিস পর্ব — বিষয় ঘুরিয়ে ঘুরিয়ে (৭ বিষয়, দিনে ৪টি আলাদা), প্রতিবার সিলেবাসের এক-চতুর্থাংশ
    const B = Math.max(0, nDays - L - TAIL_DAYS);
    const visits = new Map(subjects.map((s) => [s, 0]));
    const chunkOf = (s, k) => {
      const flat = chaptersBy.get(s).flatMap((ch) => ch.topics.map(() => ch));
      const lo = Math.floor((flat.length * k) / 4);
      const hi = Math.max(lo + 1, Math.floor((flat.length * (k + 1)) / 4));
      return [...new Set(flat.slice(lo, hi))].map((c) => short(c.title)).join(" · ");
    };
    for (let j = 0; j < B; j++) {
      const n = L + j + 1;
      const review = reviewFor(n);
      const slots = SLOT_TIMES.map(([time, hours], i) => {
        const subject = subjects[(j * 4 + i) % subjects.length];
        const k = visits.get(subject) % 4;
        visits.set(subject, visits.get(subject) + 1);
        const total = pomCount(hours);
        const hasR = i === 0 && review.length > 0;
        const slot = { s: i + 1, time, hours, subject, rid: `p${n}-${i + 1}`, note: `${subject}: ${chunkOf(subject, k)}` };
        return withReview(slot, hasR ? review : [], [...repeat("P", total - (hasR ? 1 : 0) - 1), "E"]);
      });
      days.push({ n, type: "সক্রিয় স্মরণ + প্র্যাকটিস", slots });
    }

    // ৩) শেষ ৭ দিন — মক, দুর্বল অংশ, তারপর ক্রমে হালকা
    const T = (time, hours) => [time, hours];
    const [t1, t2, t3] = SLOT_TIMES;
    const tail = [
      ["সাপ্তাহিক রিভিশন + মক", [
        [t1, "মক", "মক ১ — পদার্থ ২য় + গণিত ২য়, সময় ধরে"],
        [t2, "মক", "মক ২ — রসায়ন ২য় + জীব ২য়, সময় ধরে"],
        [t3, "ভুল", "মক ১ ও ২-এর ভুল বিশ্লেষণ"] ]],
      ["সাপ্তাহিক রিভিশন + মক", [
        [t1, "মক", "মক ৩ — বাংলা ২য়, Eng 2nd, ICT, সময় ধরে"],
        [t2, "ভুল", "মক ৩-এর ভুল বিশ্লেষণ ও ভুলের তালিকা হালনাগাদ"],
        [t3, "দুর্বল", "সবচেয়ে দুর্বল ৩টি অধ্যায় দ্রুত রিভিশন"] ]],
      ["চূড়ান্ত রিভিশন", [
        [t1, "দুর্বল", "দুর্বল অধ্যায় — পদার্থ ২য় + গণিত ২য়"],
        [t2, "দুর্বল", "দুর্বল অধ্যায় — রসায়ন ২য় + জীব ২য়"],
        [t3, "দুর্বল", "দুর্বল অধ্যায় — বাংলা ২য়, Eng 2nd, ICT"] ]],
      ["সাপ্তাহিক রিভিশন + মক", [
        [t1, "মক", "ফুল মক পর্ব ১ (সব বিষয় মিক্স, পরীক্ষার মতো সময়ে)"],
        [t2, "মক", "ফুল মক পর্ব ২"],
        [t3, "ভুল", "ফুল মকের ভুল বিশ্লেষণ"] ]],
      ["চূড়ান্ত রিভিশন", [
        [T("06:30–08:30", 2), "হালকা", "সূত্র, বিক্রিয়া, চিত্র ও সংজ্ঞা দ্রুত দেখা (সব বিষয় ঘুরিয়ে ঘুরিয়ে)"],
        [t3, "হালকা", "ভুলের খাতা পুনরায় পড়া"] ]],
      ["চূড়ান্ত রিভিশন", [
        [T("09:00–10:30", 1.5), "হালকা", "প্রতি বিষয়ে ১০টি প্রশ্ন মুখে/লিখে ঝালাই"],
        [T("16:00–17:00", 1), "হালকা", "নোট ও ভুলের খাতা হালকা পড়া"] ]],
      ["চূড়ান্ত রিভিশন", [
        [T("16:00–17:00", 1), "হালকা", "শুধু সূত্র ও নোট একবার দেখা — নতুন কিছু নয়"],
        [T("19:00–19:30", 0.5), "প্রস্তুতি", "প্রবেশপত্র, কেন্দ্র, কলম-সামগ্রী গুছিয়ে রাখা; তাড়াতাড়ি ঘুম"] ]],
    ];
    const KIND = { মক: "M", ভুল: "E", দুর্বল: "W", হালকা: "Q", প্রস্তুতি: "Q" };
    tail.slice(0, Math.max(0, nDays - days.length)).forEach(([type, rows]) => {
      const n = days.length + 1;
      days.push({
        n,
        type,
        slots: rows.map(([[time, hours], kind, note], i) => ({
          s: i + 1, time, hours, subject: "রিভিশন ও মক", rid: `p${n}-${i + 1}`, note,
          pom: poms(repeat(KIND[kind], pomCount(hours))),
        })),
      });
    });

    days.forEach((d) => delete d.learn);
    return Object.assign({}, data, { start: plan.start, days });
  }

  Study.masPlan = { build };
})((window.Study = window.Study || {}));
