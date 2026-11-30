import { test } from "node:test";
import assert from "node:assert/strict";
import {
  norm, tokenize, heardWords, advance, joinResults, wpmAt, wordDelay, splitPivot, checkStop,
  summarize, advice, pickToday, levelAfter, dailyBest, guessLevel, median, unreadAtLevel,
} from "../logic.js";

test("norm strips case, punctuation, apostrophes; digits become words", () => {
  assert.equal(norm("Karim's"), "karims");
  assert.equal(norm("Hello,"), "hello");
  assert.equal(norm("7"), "seven");
  assert.equal(norm("100"), "hundred");
  assert.equal(norm('"Wow!"'), "wow");
});

test("tokenize marks sentence ends, pauses and sentence index", () => {
  const T = tokenize("Hi, Karim. How are you?\nFine.");
  assert.deepEqual(T.map(t => t.n), ["hi", "karim", "how", "are", "you", "fine"]);
  assert.equal(T[0].pause, true);
  assert.equal(T[1].end, true);
  assert.deepEqual(T.map(t => t.s), [0, 0, 1, 1, 1, 2]);
});

test("advance: a mispronounced word still counts as said", () => {
  const T = tokenize("The very old man sits on the bench.");
  const m = new Set();
  const p = advance(T, 0, heardWords("the berry old man"), m);
  assert.equal(p, 4);
  assert.ok(!m.has(1));
  assert.ok(m.has(0) && m.has(2) && m.has(3));
});

test("advance: fillers are ignored and a clear match can jump ahead", () => {
  const T = tokenize("one two three four five six seven eight");
  const m = new Set();
  assert.equal(advance(T, 0, ["um", "uh"], m), 0);
  assert.equal(advance(T, 0, heardWords("one two six"), m), 6);
});

test("advance never goes past the end", () => {
  const T = tokenize("a short text.");
  assert.equal(advance(T, 0, heardWords("a short text and more words here"), new Set()), 3);
});

test("joinResults: Android repeats earlier text; desktop gives pieces", () => {
  assert.equal(joinResults(["the old", "the old man sits"]), "the old man sits");
  assert.equal(joinResults(["the old man", " sits on the bench"]), "the old man sits on the bench");
  assert.equal(joinResults(["", "Hello", "hello there"]), "hello there");
});

test("wpmAt steps evenly per sentence and rounds to 5", () => {
  const T = tokenize("One. Two. Three. Four. Five.");
  assert.equal(wpmAt(T, 0, 130, 200), 130);
  assert.equal(wpmAt(T, 4, 130, 200), 200);
  assert.equal(wpmAt(T, 2, 130, 200), 165);
  assert.equal(wpmAt(T, 1, 130, 200), 150); // 147.5 -> 150
  assert.equal(wpmAt(tokenize("Just one sentence here."), 3, 120, 200), 120);
  assert.equal(wpmAt(T, 99, 100, 250), 250);
});

test("wordDelay is longer after commas and full stops", () => {
  assert.equal(wordDelay({ end: false, pause: false }, 120), 500);
  assert.equal(wordDelay({ end: false, pause: true }, 120), 675);
  assert.equal(wordDelay({ end: true, pause: false }, 120), 900);
});

test("splitPivot puts the focus letter by word length", () => {
  assert.deepEqual(splitPivot("a"), { l: "", p: "a", r: "" });
  assert.deepEqual(splitPivot("tea"), { l: "t", p: "e", r: "a" });
  assert.deepEqual(splitPivot('"Hello,'), { l: '"H', p: "e", r: "llo," });
});

test("checkStop: auto-stop off never stops", () => {
  const r = checkStop({ now: 99999, shown: 50, heard: 0, wpm: 200, behindSince: 1, lastHeard: 0, lagMs: 0, autoStop: false });
  assert.equal(r.stop, null);
});

test("checkStop: behind for more than 1 second stops; listening delay widens the allowance", () => {
  const base = { now: 10000, shown: 20, heard: 10, wpm: 120, lastHeard: 9900, autoStop: true };
  // allow at 120 wpm, no lag = max(5, ceil(2 * 2.2)) = 5; gap 10 > 5
  assert.equal(checkStop({ ...base, behindSince: 0, lagMs: 0 }).stop, null);
  assert.equal(checkStop({ ...base, behindSince: 8900, lagMs: 0 }).stop, "behind");
  // with 3 s lag: allow = ceil(2 * 5.2) = 11; gap 10 is fine
  assert.equal(checkStop({ ...base, behindSince: 8900, lagMs: 3000 }).stop, null);
});

test("checkStop: silent too long while behind stops", () => {
  const r = checkStop({ now: 10000, shown: 6, heard: 3, wpm: 120, behindSince: 0, lastHeard: 7000, lagMs: 0, autoStop: true });
  assert.equal(r.stop, "silent");
  const ok = checkStop({ now: 10000, shown: 6, heard: 3, wpm: 120, behindSince: 0, lastHeard: 7000, lagMs: 1000, autoStop: true });
  assert.equal(ok.stop, null);
});

test("summarize counts words heard, longest run and missed words", () => {
  const T = tokenize("The very old man sits, he waits.");
  const s = summarize(T, new Set([0, 2, 3, 4]), 7);
  assert.equal(s.said, 4);
  assert.equal(s.longest, 3);
  assert.deepEqual(s.missed, ["very", "he", "waits"]);
});

test("advice", () => {
  assert.deepEqual(advice({ finished: true, start: 130, end: 200 }), { text: "No break. Try 140 → 210.", start: 140, end: 210 });
  assert.equal(advice({ finished: true, start: 250, end: 250 }).start, undefined);
  assert.equal(advice({ finished: false, reason: "behind", start: 150, end: 200, heard: 5, total: 80 }).start, 140);
  assert.match(advice({ finished: false, reason: "silent", start: 150, end: 200 }).text, /stopped/);
});

const T1 = [
  { id: "s1", level: 1, kind: "series", series: "K", part: 1 },
  { id: "s2", level: 1, kind: "series", series: "K", part: 2 },
  { id: "a", level: 1, kind: "funny" },
  { id: "b", level: 1, kind: "calm" },
  { id: "c", level: 2, kind: "funny" },
];
const run = (textId, at, extra = {}) => ({ textId, at, breakWpm: 150, finished: false, end: 200, ...extra });

test("pickToday: next part of a started series comes first, the day after", () => {
  assert.equal(pickToday(T1, [run("s1", "2026-11-29T08:00:00Z")], 1, new Date("2026-11-30T09:00:00Z")).id, "s2");
});

test("pickToday: only one part of a series per day", () => {
  const p = pickToday(T1, [run("s1", "2026-11-30T08:00:00Z")], 1, new Date("2026-11-30T09:00:00Z"));
  assert.notEqual(p.id, "s2");
});

test("pickToday: otherwise an unread text of the kind read least recently", () => {
  const runs = [run("a", "2026-11-30T08:00:00Z")];
  const p = pickToday(T1, runs, 1);
  assert.ok(["s1", "b"].includes(p.id));
  assert.notEqual(p.kind, "funny");
});

test("pickToday: series part 2 is not offered before part 1", () => {
  assert.ok(!unreadAtLevel(T1, [], 1).some(t => t.id === "s2"));
});

test("pickToday: all read -> the lowest best at the level", () => {
  const runs = ["s1", "s2", "a", "b"].map((id, i) => run(id, `2026-11-2${i}T08:00:00Z`, { breakWpm: id === "b" ? 120 : 180 }));
  assert.equal(pickToday(T1, runs, 1).id, "b");
});

test("levelAfter: 3 different finished texts at 180+ moves up a level", () => {
  const texts = [{ id: "x", level: 1 }, { id: "y", level: 1 }, { id: "z", level: 1 }];
  const f = id => ({ textId: id, finished: true, end: 180 });
  assert.equal(levelAfter(1, texts, [f("x"), f("y")]), 1);
  assert.equal(levelAfter(1, texts, [f("x"), f("y"), f("y"), { ...f("z"), end: 170 }]), 1);
  assert.equal(levelAfter(1, texts, [f("x"), f("y"), f("z")]), 2);
  assert.equal(levelAfter(3, texts, [f("x"), f("y"), f("z")]), 3);
});

test("dailyBest gives one slot per day, oldest first", () => {
  const today = new Date(2026, 10, 30, 12);
  const runs = [
    { at: new Date(2026, 10, 30, 9).toISOString(), breakWpm: 150 },
    { at: new Date(2026, 10, 30, 10).toISOString(), breakWpm: 170 },
    { at: new Date(2026, 10, 28, 10).toISOString(), breakWpm: 140 },
  ];
  const d = dailyBest(runs, 3, today);
  assert.deepEqual(d.map(x => x.best), [140, null, 170]);
});

test("guessLevel and median", () => {
  assert.equal(guessLevel("I go. You go. We all go home now."), 1);
  assert.equal(guessLevel("This is a much longer sentence that keeps going on and on and on with commas, pauses and more words."), 3);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([]), 0);
});
