// The words live in Notion. Each day the widget takes the 40 that are due and keeps only those.
// Each Know or Don't know tap adds 1 row to the answers list, which sets when a word comes back.
const VIEW = "PASTE_YOUR_NOTION_VIEW_URL_HERE"; // the "Widget today" view of your German words database
const ANSWERS = "PASTE_YOUR_ANSWERS_DATA_SOURCE_ID_HERE"; // the German answers database
const FIELDS = ["Word", "English", "Swiss German", "German sentence", "Swiss sentence", "English sentence"];

const DAY = 86400000;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const dayOf = (when, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(when))) p[type] = +value; return dayAt(p.year, p.month, p.day); };
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const clip = v => String(v ?? "").slice(0, 70);
const word = p => ({ id: String(p.url), de: clip(p.Word), en: clip(p.English), ch: clip(p["Swiss German"]), s: clip(p["German sentence"]), cs: clip(p["Swiss sentence"]), sen: clip(p["English sentence"]) });

// Today's words: the unanswered ones first, then the ones to learn again. Known ones drop out.
const queue = s => { const left = (s.words || []).filter(w => s.marks[w.id] !== 1); return [...left.filter(w => !s.marks[w.id]), ...left.filter(w => s.marks[w.id])]; };
const current = s => (s.words || []).find(w => w.id === s.cur) || queue(s)[0] || null;
const advance = (s, from) => {
  const all = s.words, at = all.findIndex(w => w.id === from);
  const after = [...all.slice(at + 1), ...all.slice(0, at + 1)].filter(w => s.marks[w.id] !== 1 && w.id !== from);
  const next = after.find(w => !s.marks[w.id]) || after[0] || all.find(w => w.id === from && s.marks[w.id] !== 1);
  s.cur = next ? next.id : null;
};
const rows = list => list.map(a => ({ properties: { Answer: a.de, Result: a.r === 1 ? "Know" : "Don't know", Word: [a.id] } }));
const armedFor = (ctx, w, r) => { const a = ctx.state.armed; return !!a && a.id === w.id && a.r === r && ctx.now < a.until; };

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = { light: "#2046B4", dark: "#132D77" }, WELL = { light: "#173796", dark: "#0B1F5B" };
const INK = "#FFFFFF", GRAY = "#FFFFFFC7", SIGN = "#F6DA6F", DARK = "#0B1F5B";
const ROOT = { containerBackground: { linear: [GROUND, GROUND] }, tint: SIGN, color: INK, lineGap: 3, padding: 4, ...FULL };
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });

const RING = { color: "#FFFFFF4D", width: 1 };
const nextButton = (size = 44) => Button({ action: "next" },
  Icon("arrow-right", { label: "Next word, no answer", font: 17, weight: "bold", width: size, height: size, border: RING, cornerRadius: size / 2 }));

// "Know" and "Don't know". The answer that a word has shows a check, or a yellow fill where room is short.
const mark = (ctx, w, r, label, width, height, compact = false) => {
  const armed = armedFor(ctx, w, r), got = ctx.state.marks[w.id];
  const on = compact && (got === r || armed), main = !compact && (r === 1 || armed);
  const color = main ? GROUND : on ? DARK : INK;
  return Button({ action: "mark", args: { id: w.id, r } },
    HStack({ spacing: 4, width, height, background: main ? INK : on ? SIGN : undefined, border: main || on ? undefined : RING, clip: "capsule" },
      !compact && got === r && !armed ? Icon("check", { font: 13, weight: "bold", color, label: "Answered" }) : null,
      armed && compact ? t("Tap\nagain", 13, "semibold", { color, lineLimit: 2, lineGap: 0, textAlign: "center" }) : t(armed ? "Tap again" : label, 13, "semibold", { color, minScale: 0.77 })));
};
const corner = (icon = "book-open", label = "Today's words", color = INK) => Button({ action: "library" },
  Icon(icon, { label, font: 17, color, width: 32, height: 32, border: RING, cornerRadius: 16 }));
const refresh = () => Button({ action: "refresh" },
  Icon("arrow-clockwise", { label: "Next 40 from Notion", font: 17, color: GRAY, width: 32, height: 32 }));

const waiting = s => s.pending.length ? s.pending.length + " not in Notion yet" : null;

// Today's words with their answers: "Don't know" first, then the open ones, then the known ones.
const library = (ctx, rowHeight, control = corner("caret-left", "Back to the word")) => {
  const s = ctx.state, rank = w => (s.marks[w.id] === 2 ? 0 : s.marks[w.id] ? 2 : 1);
  const list = [...(s.words || [])].sort((a, b) => rank(a) - rank(b));
  const known = list.filter(w => s.marks[w.id] === 1).length, again = list.filter(w => s.marks[w.id] === 2).length;
  const pad = control ? 80 : 40;
  return ZStack({ align: "topTrailing", ...FULL },
    List({ id: "library", spacing: 0 },
      Header({ height: 32, padding: { trailing: pad } }, t(waiting(s) || known + " know · " + again + " don't", 15, "semibold", { color: SIGN, minScale: 0.77, ...LEFT })),
      list.map(w => Button({ action: "open", args: { id: w.id } },
        HStack({ spacing: 12, height: rowHeight, ...LEFT },
          Icon(s.marks[w.id] === 1 ? "check-circle" : s.marks[w.id] === 2 ? "question" : "circle", { font: 17, color: s.marks[w.id] === 2 ? SIGN : INK, label: s.marks[w.id] === 1 ? "You know it" : s.marks[w.id] === 2 ? "You don't know it" : "Not answered" }),
          VStack({ align: "leading", spacing: 4, ...LEFT },
            t(pair(w), 15, "semibold", LEFT),
            t(w.en, 15, "regular", { color: GRAY, ...LEFT })))))),
    HStack({ spacing: 8 }, refresh(), control));
};

// All text of a card starts on the same line as the text in the yellow sign.
const IN = 16;
const swiss = w => (w.ch ? "Swiss: " + w.ch : "No Swiss form yet");
// A long phrase gets 2 smaller lines, so that it is not cut off.
const headword = (w, limit, big, small, o = {}) => w.de.length <= limit
  ? t(w.de, big, "bold", { color: DARK, minScale: 0.6, accentable: true, ...LEFT, ...o })
  : t(w.de, small, "bold", { color: DARK, lineLimit: 2, lineGap: 0, minScale: 0.8, accentable: true, ...LEFT, ...o });
// A row holds 1 line: the Swiss form only joins a short word.
const pair = w => (w.ch && (w.de + w.ch).length <= 28 ? w.de + "  ·  " + w.ch : w.de);
const sentence = (s, o = {}) => t(s, String(s).length > 34 ? 13 : 15, o.weight || "semibold", { minScale: 0.77, ...LEFT, ...o });
// The daily count goes down with each answer, Know or Don't know. Words to learn still come round again.
const count = s => { const open = s.words.filter(w => !s.marks[w.id]).length; return open ? open + " of " + s.words.length + " left" : "all " + s.words.length + " done"; };
// The word on its sign, the Swiss form, both sentences, the answers.
const card = (ctx, w, withLibrary = true) => VStack({ align: "leading", spacing: 0, maxWidth: "infinity" },
  HStack({ height: 32, spacing: 8 }, t(waiting(ctx.state) || "German · " + count(ctx.state), 15, "semibold", { color: GRAY, minScale: 0.77, ...LEFT, padding: { leading: IN } }), withLibrary ? corner() : null),
  Spacer({ minLength: 8, maxHeight: 8 }),
  VStack({ align: "leading", spacing: 2, height: 78, padding: { horizontal: 16 }, background: SIGN, cornerRadius: 16, maxWidth: "infinity", frameAlign: "leading" },
    headword(w, 19, 34, 22),
    t(w.en || " ", 17, "regular", { color: DARK, minScale: 0.75, ...LEFT })),
  // (the sign pads its text by IN)
  Spacer({ minLength: 8, maxHeight: 8 }),
  t(swiss(w), 20, "bold", { color: SIGN, minScale: 0.65, height: 26, ...LEFT, padding: { leading: IN } }),
  Spacer({ minLength: 8, maxHeight: 8 }),
  VStack({ align: "leading", spacing: 8, height: 92, padding: { horizontal: IN }, background: WELL, cornerRadius: 16, maxWidth: "infinity", frameAlign: "leading" },
    sentence(w.s || "No example yet"),
    sentence(w.cs || " ", { color: SIGN }),
    sentence(w.sen || " ", { color: GRAY, weight: "regular" })),
  Spacer({ minLength: 10, maxHeight: ctx.family === "extraLarge" ? 10 : undefined }),
  HStack({ spacing: 8 }, mark(ctx, w, 1, "Know", 106, 44), mark(ctx, w, 2, "Don't know", 130, 44), nextButton()));

// The words that come after this one.
const upNext = (ctx, w, n, inset = 0) => VStack({ align: "leading", spacing: 20, maxWidth: "infinity" },
  queue(ctx.state).filter(x => x.id !== w.id).slice(0, n).map(x => VStack({ align: "leading", spacing: 8, ...LEFT },
    t(pair(x), 15, "semibold", { ...LEFT, padding: { leading: inset } }), t(x.en, 15, "regular", { color: GRAY, ...LEFT, padding: { leading: inset } }))));
const comingTitle = (inset = 0) => t("Coming up", 17, "semibold", { color: SIGN, ...LEFT, padding: { leading: inset } });

// Nothing to show: not loaded yet, no connection, or all of today's words answered.
const panel = (ctx) => {
  const s = ctx.state, done = !!s.words?.length;
  const message = done ? "All " + s.words.length + " answered" : ctx.loadError ? "No words now" : s.words ? "No words in Notion" : "Loading words";
  const label = done ? "Next words" : "Load";
  const small = ctx.family === "small";
  return VStack({ ...ROOT, spacing: 12 },
    Icon(done ? "check-circle" : "book-open", { font: 28, color: SIGN }),
    t(message, small ? 15 : 17, "semibold", { minScale: 0.77 }),
    Button({ action: "refresh" }, HStack({ width: small ? 110 : 160, height: 40, background: INK, clip: "capsule" }, t(label, 15, "semibold", { color: GROUND }))));
};

widget = {
  layout: 2,
  initialState: { view: {}, words: null, day: null, cur: null, marks: {}, pending: [], armed: null, extra: 0, ver: null },
  refreshMinutes: 60,
  async load(ctx) {
    const s = ctx.state, day = dayOf(ctx.now, ctx.timeZone);
    // 1 batch a day: Notion is only asked again on a new day or when you tap for more.
    if (!ctx.isTap && s.day === day && s.ver === 2 && s.words?.length) return;
    if (s.day !== day) s.extra = 0;
    // The view lists the words in the order of the days: today's 40 first, then tomorrow's. Each tap on "next" moves 40 further.
    const rows = new Map();
    const read = async extra => {
      let cursor, pages = 0;
      while (rows.size < 40 * (extra + 1) && pages < 4) {
        const r = await connector.call("notion-query-data-sources", { data: { mode: "view", view_url: VIEW, page_size: 100, filter_properties: FIELDS, ...(cursor ? { start_cursor: cursor } : {}) } });
        const d = r.data;
        if (!d || !Array.isArray(d.results)) throw new Error("Notion sent no rows");
        for (const p of d.results) if (p && p.Word && p.url && !rows.has(p.url)) rows.set(p.url, p);
        pages++;
        if (!d.has_more || !d.next_cursor) break;
        cursor = d.next_cursor;
      }
    };
    let extra = s.extra || 0;
    await read(extra);
    let list = [...rows.values()].slice(extra * 40, extra * 40 + 40);
    if (!list.length) { extra = 0; list = [...rows.values()].slice(0, 40); }
    s.words = list.map(word);
    s.extra = extra; s.ver = 2;
    s.marks = Object.fromEntries(s.pending.map(a => [a.id, a.r]));
    s.day = day; s.cur = null; s.armed = null;
  },
  actions: {
    async mark(ctx, args) {
      const s = ctx.state, w = (s.words || []).find(x => x.id === args.id);
      if (!w || ![1, 2].includes(args.r)) return;
      // Answers that did not reach Notion go along with this one.
      const batch = [...s.pending.filter(a => a.id !== w.id), { id: w.id, de: w.de, r: args.r }].slice(-20);
      let saved = true;
      try {
        await connector.call("notion-create-pages", { parent: { type: "data_source_id", data_source_id: ANSWERS }, pages: rows(batch) });
      } catch (e) {
        if (e.confirm) { s.cur = w.id; s.armed = { id: w.id, r: args.r, until: ctx.now + 20000 }; return; }
        saved = false;
      }
      s.armed = null;
      s.pending = saved ? [] : batch;
      s.marks = { ...s.marks, [w.id]: args.r };
      advance(s, w.id);
    },
    next(ctx) { const w = current(ctx.state); ctx.state.armed = null; if (w) advance(ctx.state, w.id); },
    library(ctx) { ctx.state.view[ctx.family] = !ctx.state.view[ctx.family]; },
    open(ctx, args) { ctx.state.cur = args.id; ctx.state.view[ctx.family] = false; },
    async refresh(ctx) { ctx.isTap = true; ctx.state.extra = (ctx.state.extra || 0) + 1; await widget.load(ctx); },
  },
  leftOut: { small: ["library", "open", "refresh"] },
  timeline(ctx) {
    const a = ctx.state.armed;
    return [...(a && a.until > ctx.now ? [{ at: a.until, state: { armed: null } }] : []), ...midnights(ctx.now)];
  },
  render(ctx) {
    const f = ctx.family, s = ctx.state, w = current(s), open = s.view[f] && s.words?.length;
    if (!w && !(open && f !== "small")) return panel(ctx);
    if (f === "small") return VStack({ ...ROOT, align: "leading", spacing: 0 },
      // A tap on the sign shows the next word.
      Button({ action: "next" }, VStack({ align: "leading", spacing: 2, height: 70, padding: { horizontal: 10 }, margin: { horizontal: -4, top: -4 }, background: SIGN, cornerRadius: "concentric", maxWidth: "infinity", frameAlign: "leading" },
        headword(w, 13, 17, w.de.length > 21 ? 13 : 15),
        // Under a long phrase the meaning gets 1 line, so that the sign is not crowded.
        t(w.en || " ", 13, "regular", { color: DARK, lineLimit: w.de.length > 13 ? 1 : 2, lineGap: 0, minScale: 0.77, ...LEFT }))),
      Spacer({ minLength: 4 }),
      t(!w.ch ? "No Swiss form" : w.ch.length <= 13 ? "CH " + w.ch : w.ch, w.ch && w.ch.length > 13 ? 13 : 15, "semibold", { color: SIGN, minScale: 0.77, ...LEFT, padding: { leading: 6 } }),
      Spacer({ minLength: 4 }),
      HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, mark(ctx, w, 1, "Know", 58, 34, true), mark(ctx, w, 2, "Learn", 64, 34, true)));
    if (f === "medium") {
      if (open) return VStack({ ...ROOT, spacing: 0 }, library(ctx, 45));
      return VStack({ ...ROOT, align: "leading", spacing: 8 },
        HStack({ spacing: 8, align: "top", margin: { top: -4 } },
          VStack({ align: "leading", spacing: 0, height: 77, padding: { horizontal: 10 }, margin: { leading: -4 }, background: SIGN, cornerRadius: "concentric", maxWidth: "infinity", frameAlign: "leading" },
            headword(w, 14, 28, w.de.length > 24 ? 15 : 17, w.de.length > 14 && w.de.length <= 24 ? { lineLimit: 1, minScale: 0.75 } : {}),
            t(w.en || " ", w.de.length > 24 ? 13 : 15, "regular", { color: DARK, minScale: 0.75, ...LEFT }),
            t(w.ch || " ", w.de.length > 24 ? 13 : 15, "bold", { color: DARK, minScale: 0.75, ...LEFT })),
          VStack({ spacing: 8, width: 64 }, mark(ctx, w, 1, "Know", 64, 32, true), mark(ctx, w, 2, "Learn", 64, 32, true)),
          VStack({ spacing: 8, width: 32, margin: { top: 4 } }, corner(), nextButton(32))),
        sentence(w.s || "No example yet", { padding: { leading: 6 } }),
        sentence(waiting(s) || w.cs || " ", { color: SIGN, padding: { leading: 6 } }));
    }
    if (f === "extraWide") return HStack({ ...ROOT, spacing: 32, align: "top" },
      VStack({ width: 335, maxHeight: "infinity" }, w ? card(ctx, w, false) : null),
      VStack({ ...FULL }, open || !w
        ? ZStack({ align: "topTrailing", ...FULL }, VStack({ align: "leading", spacing: 12, ...FULL, frameAlign: "topLeading" }, HStack({ height: 32, padding: { trailing: 40 } }, comingTitle()), w ? upNext(ctx, w, 4) : null), corner("book-open", "Today's words"))
        : library(ctx, 46, corner("arrow-right", "Coming up"))));
    if (open) return VStack({ ...ROOT, spacing: 0 }, library(ctx, 46));
    if (f === "large") return VStack({ ...ROOT, spacing: 0 }, card(ctx, w));
    return VStack({ ...ROOT, spacing: 0 }, card(ctx, w), Spacer({ minLength: 20 }), comingTitle(IN), Spacer({ minLength: 10, maxHeight: 10 }), upNext(ctx, w, 2, IN));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => VStack({ spacing: 0 }, Icon("check-circle", { font: 17, label: "Words you know today" }), Text(String((ctx.state.words || []).filter(w => ctx.state.marks[w.id] === 1).length), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 })),
    rectangular: ctx => {
      const w = current(ctx.state);
      if (!w) return VStack({ align: "leading", spacing: 0, ...LEFT }, Text(ctx.state.words?.length ? "All answered" : "No words yet", { font: 15, weight: "semibold", lineLimit: 1 }));
      const long = w.de.length > 17;
      return VStack({ align: "leading", spacing: 0, ...LEFT },
        Text(w.de, { font: long ? 13 : 15, weight: "semibold", lineLimit: long ? 2 : 1, minScale: 0.8 }),
        Text(w.en || " ", { font: long ? 13 : 15, lineLimit: long && (w.en || "").length > 22 ? 2 : 1, minScale: 0.7 }),
        long ? null : Text(w.ch ? "CH " + w.ch : " ", { font: 15, color: "secondary", lineLimit: 1, minScale: 0.65 }));
    },
    inline: ctx => { const w = current(ctx.state); if (!w) return Text("German words"); const s = w.de + " · " + w.en; return Text(s.length <= 24 ? s : w.de); },
  },
};
