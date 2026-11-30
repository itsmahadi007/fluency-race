// Fluency Race: pure logic (no DOM). Tested by test/logic.test.mjs.

export const NUM = {
  0: "zero", 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight",
  9: "nine", 10: "ten", 11: "eleven", 12: "twelve", 13: "thirteen", 14: "fourteen", 15: "fifteen",
  16: "sixteen", 17: "seventeen", 18: "eighteen", 19: "nineteen", 20: "twenty", 30: "thirty",
  40: "forty", 50: "fifty", 60: "sixty", 70: "seventy", 80: "eighty", 90: "ninety", 100: "hundred",
  1000: "thousand",
};
export const FILL = new Set(["um", "uh", "uhm", "umm", "er", "erm", "ah", "hmm", "mm"]);

export const norm = w => {
  w = String(w).toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]/g, "");
  return NUM[w] || w;
};

// Text -> word tokens. s = sentence index (for speed steps).
export function tokenize(text) {
  let s = 0;
  return String(text).split(/\s+/).filter(Boolean).map(raw => {
    const t = { raw, n: norm(raw), end: /[.!?]["”’]?$/.test(raw), pause: /[,;:]["”’]?$/.test(raw), s };
    if (t.end) s++;
    return t;
  }).filter(t => t.n);
}

export const heardWords = text => String(text).replace(/[-–—/]/g, " ").split(/\s+/).map(norm).filter(Boolean);

export function lev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
export const same = (a, b) => a === b || (a.length > 3 && b.length > 3 && (a.slice(0, 4) === b.slice(0, 4) || lev(a, b) <= 1));

// Move the reading position p through heard words. Each heard word moves forward one word even
// without a match (a mispronounced word still counts as said). A clear match can pull back 2 words
// or jump up to 10 ahead. Matched word indexes are added to the set m.
export function advance(T, p, words, m) {
  for (const w of words) {
    if (FILL.has(w)) continue;
    let hit = -1;
    for (let k = Math.max(0, p - 2); k < Math.min(p + 10, T.length); k++) {
      if (!m.has(k) && same(T[k].n, w)) { hit = k; break; }
    }
    if (hit >= 0) { m.add(hit); p = Math.max(p, hit + 1); }
    else p = Math.min(T.length, p + 1);
  }
  return p;
}

// Join the transcripts of one recognition session. Chrome on Android repeats earlier text inside
// later results ("the old", "the old man sits"); desktop Chrome gives separate pieces.
export function joinResults(parts) {
  const out = [];
  for (const raw of parts) {
    const t = String(raw).trim();
    if (!t) continue;
    const last = out[out.length - 1];
    if (last !== undefined && t.toLowerCase().startsWith(last.toLowerCase())) out[out.length - 1] = t;
    else out.push(t);
  }
  return out.join(" ");
}

// Speed for word i: even steps per sentence from start to end, rounded to 5.
export function wpmAt(T, i, start, end) {
  if (!T.length) return start;
  const N = T[T.length - 1].s + 1;
  const s = T[Math.max(0, Math.min(i, T.length - 1))].s;
  if (N < 2) return start;
  return Math.round((start + (end - start) * Math.min(s, N - 1) / (N - 1)) / 5) * 5;
}
export const wordDelay = (t, wpm) => 60000 / wpm * (t.end ? 1.8 : t.pause ? 1.35 : 1);

export const pivotIndex = n => (n < 2 ? 0 : n < 6 ? 1 : n < 10 ? 2 : n < 14 ? 3 : 4);
export function splitPivot(raw) {
  const p = pivotIndex(raw.replace(/[^A-Za-z0-9]/g, "").length);
  let count = -1, idx = 0;
  for (let k = 0; k < raw.length; k++) {
    if (/[A-Za-z0-9]/.test(raw[k])) { count++; if (count === p) { idx = k; break; } }
  }
  return { l: raw.slice(0, idx), p: raw.slice(idx, idx + 1), r: raw.slice(idx + 1) };
}

export const median = a => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y), h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

// Auto-stop. Allowance grows with the measured listening delay (lagMs), capped at 3 s.
// Returns { stop: null | "behind" | "silent", behindSince }.
export function checkStop({ now, shown, heard, wpm, behindSince, lastHeard, lagMs, autoStop }) {
  if (!autoStop) return { stop: null, behindSince: 0 };
  const lag = Math.min(Math.max(lagMs || 0, 0), 3000);
  const allow = Math.max(5, Math.ceil(wpm / 60 * (2.2 + lag / 1000)));
  const gap = shown - heard;
  let since = 0;
  if (gap > allow) {
    since = behindSince || now;
    if (now - since > 1000) return { stop: "behind", behindSince: since };
  }
  if (now - lastHeard > 2500 + lag && gap > 2) return { stop: "silent", behindSince: since };
  return { stop: null, behindSince: since };
}

// Words heard, longest smooth run and up to 10 missed words, over the first `reach` words.
export function summarize(T, m, reach) {
  let said = 0, longest = 0, cur = 0;
  const missed = [], seen = new Set();
  for (let k = 0; k < reach && k < T.length; k++) {
    if (m.has(k)) { said++; cur++; longest = Math.max(longest, cur); }
    else {
      cur = 0;
      const w = T[k].raw.replace(/[^A-Za-z’'-]/g, "").replace(/^'+|'+$/g, "");
      if (w && !seen.has(T[k].n) && missed.length < 10) { seen.add(T[k].n); missed.push(w); }
    }
  }
  return { said, longest, missed };
}

// One line of advice after a run, with optional new speeds.
export function advice(run) {
  const up = v => Math.min(250, v + 10), down = v => Math.max(100, v - 10);
  if (run.finished) {
    if (run.start >= 250 && run.end >= 250) return { text: "No break at top speed. Try a harder level." };
    return { text: `No break. Try ${up(run.start)} → ${up(run.end)}.`, start: up(run.start), end: up(run.end) };
  }
  if (run.reason === "silent") return { text: "You stopped for a few seconds. Next time, keep going even if you trip on a word." };
  if (run.total && run.heard / run.total < 0.3 && run.start > 100)
    return { text: `That broke early. Try ${down(run.start)} → ${down(run.end)} and build up.`, start: down(run.start), end: down(run.end) };
  return { text: "Go again at the same speeds. Aim for a few more words before the break." };
}

// Local calendar day, "YYYY-MM-DD".
export const dayKey = d => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

// Best break speed per day for the last `days` days (oldest first). null = no runs that day.
export function dailyBest(runs, days, today = new Date()) {
  const best = new Map();
  for (const r of runs) {
    const k = dayKey(r.at);
    best.set(k, Math.max(best.get(k) || 0, r.breakWpm));
  }
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const k = dayKey(d);
    out.push({ day: k, best: best.has(k) ? best.get(k) : null });
  }
  return out;
}

// Level for a pasted text, from its average sentence length.
export function guessLevel(text) {
  const sents = String(text).split(/(?<=[.!?])\s+/).filter(s => s.trim());
  const n = String(text).split(/\s+/).filter(Boolean).length;
  const avg = n / (sents.length || 1);
  return avg <= 10 ? 1 : avg <= 14 ? 2 : 3;
}

// A text counts as "read" once it has any run.
export function unreadAtLevel(texts, runs, level) {
  const read = new Set(runs.map(r => r.textId));
  return texts.filter(t => t.level === level && !t.custom && !read.has(t.id) && !(t.series && t.part > 1 && !seriesStarted(texts, runs, t.series)));
}
function seriesStarted(texts, runs, series) {
  const ids = new Set(texts.filter(t => t.series === series).map(t => t.id));
  return runs.some(r => ids.has(r.textId));
}

// Today's pick: (1) the next unread part of a started series (if no part of it was read today),
// (2) an unread text at the level,
// of the kind read least recently, (3) the text at the level with the lowest best speed.
export function pickToday(texts, runs, level, now = new Date()) {
  const today = dayKey(now);
  if (!texts.length) return null;
  const read = new Set(runs.map(r => r.textId));
  const lastRun = new Map();
  for (const r of runs) lastRun.set(r.textId, Math.max(lastRun.get(r.textId) || 0, Date.parse(r.at)));
  const series = new Map();
  for (const t of texts) if (t.series) {
    if (!series.has(t.series)) series.set(t.series, []);
    series.get(t.series).push(t);
  }
  let pick = null, pickTime = -1;
  for (const parts of series.values()) {
    const times = parts.map(t => lastRun.get(t.id) || 0);
    const latest = Math.max(...times);
    if (!latest || dayKey(latest) === today) continue; // one part of a series per day
    const next = parts.filter(t => !read.has(t.id)).sort((a, b) => a.part - b.part)[0];
    if (next && latest > pickTime) { pick = next; pickTime = latest; }
  }
  if (pick) return pick;
  const unread = unreadAtLevel(texts, runs, level);
  if (unread.length) {
    const kindTime = new Map();
    for (const t of texts) if (lastRun.has(t.id)) kindTime.set(t.kind, Math.max(kindTime.get(t.kind) || 0, lastRun.get(t.id)));
    return [...unread].sort((a, b) => (kindTime.get(a.kind) || 0) - (kindTime.get(b.kind) || 0))[0];
  }
  const bests = new Map();
  for (const r of runs) bests.set(r.textId, Math.max(bests.get(r.textId) || 0, r.breakWpm));
  const atLevel = texts.filter(t => t.level === level && !t.custom);
  const pool = atLevel.length ? atLevel : texts;
  return [...pool].sort((a, b) => (bests.get(a.id) || 0) - (bests.get(b.id) || 0))[0];
}

// Level goes up after finishing 3 different texts at that level with a finish speed of 180+.
export function levelAfter(level, texts, runs) {
  if (level >= 3) return 3;
  const lv = new Map(texts.map(t => [t.id, t.level]));
  const done = new Set(runs.filter(r => r.finished && r.end >= 180 && lv.get(r.textId) === level).map(r => r.textId));
  return done.size >= 3 ? level + 1 : level;
}
