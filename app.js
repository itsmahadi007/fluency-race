// Fluency Race: screens, the race, listening (Chrome's speech recognition) and local storage.
import { TEXTS } from "./texts.js";
import * as L from "./logic.js";

const $ = id => document.getElementById(id);
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, "");
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
const KIND = { series: "Series", story: "Story", funny: "Funny", suspense: "Suspense", inspiring: "Inspiring", dialogue: "Dialogue", real: "Real life", calm: "Calm", about: "About me", thought: "Thought", news: "News", email: "Email", speech: "Speech", howto: "How to", explainer: "Explainer", folktale: "Folk tale", interview: "Interview", review: "Review", commentary: "Commentary", diary: "Diary", twister: "Tongue twister", history: "History", book: "Book", mine: "My text" };

// ---------- storage (this device only) ----------
const KEY = "fluencyRace.v1";
const DEF = () => ({ v: 1, settings: { start: 130, end: 200, autoStop: true, lang: "en-US" }, level: 1, runs: [], custom: [], books: {} });
const merge = x => { const d = DEF(); return { ...d, ...x, settings: { ...d.settings, ...(x.settings || {}) }, runs: Array.isArray(x.runs) ? x.runs : [], custom: Array.isArray(x.custom) ? x.custom : [], books: x.books && typeof x.books === "object" ? x.books : {} }; };
let db = load();
function load() {
  try { const x = JSON.parse(localStorage.getItem(KEY) || "null"); if (x && x.v === 1) return merge(x); } catch (e) {}
  return DEF();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
  catch (e) { flash("Couldn't save. Your phone's storage may be full or blocked."); return false; }
}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

const S = () => db.settings;
const allTexts = () => TEXTS.concat(db.custom);
const runsOf = id => db.runs.filter(r => r.textId === id);
const bestOf = id => runsOf(id).reduce((m, r) => Math.max(m, r.breakWpm), 0);
const wordCount = t => t.text.split(/\s+/).filter(Boolean).length;
const metaOf = t => t.kind === "book" ? ["Book", t.chapter, wordCount(t) + " words"].filter(Boolean).join(" · ") : [t.custom ? "My text" : "Level " + t.level, t.custom ? null : KIND[t.kind] || t.kind, t.series ? "part " + t.part : null, wordCount(t) + " words"].filter(Boolean).join(" · ");

let toastTimer = 0;
function flash(msg) {
  const t = $("toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 4000);
}

// ---------- views ----------
function show(v) {
  for (const [id, name] of [["vToday", "today"], ["vRace", "race"], ["vLib", "lib"], ["vProg", "prog"]]) $(id).hidden = name !== v;
  document.querySelectorAll("#tabs button").forEach(b => b.setAttribute("aria-current", b.dataset.v === v ? "page" : "false"));
  if (v === "today") renderToday(); else if (v === "lib") renderLib(); else if (v === "prog") renderProg();
  window.scrollTo(0, 0);
}
document.querySelectorAll("#tabs button").forEach(b => { b.onclick = () => { if (!run) show(b.dataset.v); }; });

// ---------- chart (inline SVG, numbers only) ----------
function chart(el, pts, compact) {
  el.replaceChildren();
  const vals = pts.filter(p => p.best != null);
  if (!vals.length) { el.append(h("p", { class: "note" }, "Your break speeds will show here after your first run.")); return; }
  const W = 360, H = compact ? 120 : 180, pl = 30, pr = 10, pt = 10, pb = 22, lo = 100, hi = 250;
  const x = i => pl + (W - pl - pr) * (pts.length === 1 ? 0.5 : i / (pts.length - 1));
  const y = v => pt + (H - pt - pb) * (1 - (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo));
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Best break speed per day. Latest: ${vals[vals.length - 1].best} words per minute.">`;
  for (const g of [100, 150, 200, 250]) s += `<line x1="${pl}" x2="${W - pr}" y1="${y(g)}" y2="${y(g)}" stroke="var(--line)"/><text x="${pl - 6}" y="${y(g) + 4}" text-anchor="end">${g}</text>`;
  const on = pts.map((p, i) => [p, i]).filter(([p]) => p.best != null);
  if (on.length > 1) s += `<polyline fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round" points="${on.map(([p, i]) => x(i) + "," + y(p.best)).join(" ")}"/>`;
  on.forEach(([p, i], k) => { const last = k === on.length - 1; s += `<circle cx="${x(i)}" cy="${y(p.best)}" r="${last ? 5 : 3.5}" fill="${last ? "var(--red)" : "var(--ink)"}"/>`; });
  s += `<text x="${pl}" y="${H - 4}">${compact ? "14 days ago" : "30 days ago"}</text><text x="${W - pr}" y="${H - 4}" text-anchor="end">Today</text></svg>`;
  el.innerHTML = s;
}

// ---------- today ----------
let todayPick = null;
function renderToday() {
  todayPick = L.pickToday(TEXTS, db.runs, db.level);
  const p = todayPick, b = p ? bestOf(p.id) : 0;
  $("pTitle").textContent = p ? p.title : "No texts yet";
  $("pMeta").textContent = p ? metaOf(p) + (b ? " · your best " + b : " · new") : "";
  const wk = $("week"); wk.replaceChildren();
  const now = new Date(), mon = new Date(now);
  mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const days = new Set(db.runs.map(r => L.dayKey(r.at)));
  "MTWTFSS".split("").forEach((c, i) => {
    const d = new Date(mon); d.setDate(mon.getDate() + i);
    const k = L.dayKey(d);
    wk.append(h("div", { class: "day" + (days.has(k) ? " on" : "") + (k === L.dayKey(now) ? " today" : "") }, h("i"), h("span", {}, c)));
  });
  const todays = db.runs.filter(r => L.dayKey(r.at) === L.dayKey(now));
  const mins = Math.round(todays.reduce((s, r) => s + r.secs, 0) / 60);
  $("todayRuns").textContent = todays.length
    ? `${todays.length} run${todays.length > 1 ? "s" : ""} today · ${mins} min · best ${Math.max(...todays.map(r => r.breakWpm))} words/min`
    : "No runs yet today. One run takes about a minute.";
  chart($("trend"), L.dailyBest(db.runs, 14), true);
  const unread = L.unreadAtLevel(TEXTS, db.runs, db.level).length, low = $("low");
  low.hidden = unread >= 15;
  low.textContent = unread === 0
    ? (db.level < 3 ? `You've read every level ${db.level} text, so today's text comes from a classic book. You can also move up a level in Progress.` : "You've read every text, so today's text comes from a classic book.")
    : `Only ${unread} new text${unread > 1 ? "s" : ""} left at level ${db.level}. After that, today's text comes from a classic book.`;
  renderBookPanel(unread);
  $("micNote").hidden = !!SR;
  $("micNote").textContent = "Listening needs Chrome. In this browser you can still race: read along out loud and tap the word box when you break.";
}
$("pStart").onclick = () => { if (todayPick) { openText(todayPick); go(); } };
$("pOther").onclick = () => show("lib");

// ---------- race ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let cur = null, T = [], run = null, rec = null, wake = null, micOff = !SR;
const note = msg => { $("note").textContent = msg; };
const readAlongNote = () => SR ? "Read-along mode: read out loud and tap the word box the moment you fall behind." : "This browser can't listen (use Chrome). Read along out loud and tap the word box the moment you fall behind.";

function openText(t) {
  if (run) return;
  cur = t; T = L.tokenize(t.text);
  $("tTitle").textContent = t.title;
  $("tMeta").textContent = metaOf(t) + (t.target ? " · practises " + t.target : "");
  $("tTip").textContent = t.tip || ""; $("tTip").hidden = !t.tip;
  const body = $("tBody"); body.replaceChildren();
  T.forEach((w, k) => { body.append(h("span", {}, w.raw)); if (k < T.length - 1) body.append(" "); });
  $("legend").textContent = "Tap any word to hear it.";
  $("result").hidden = true; $("heard").textContent = "";
  setPace(0, 0); $("paceLbl").textContent = "Ready"; $("paceLbl").className = "";
  paintBest(); paintIdle();
  note(micOff ? readAlongNote() : "Tap Start, then read each word out loud as it appears.");
  $("go").textContent = micOff ? "Start (read along)" : "Start race";
  show("race");
}
function paintBest() { const b = cur ? bestOf(cur.id) : 0; $("best").replaceChildren("Best on this text ", h("b", {}, b ? b + " wpm" : "–")); }
function showWord(i) {
  const { l, p, r } = L.splitPivot(T[i].raw), w = $("word").children;
  w[0].textContent = l; w[1].textContent = p; w[2].textContent = r;
  $("spd").replaceChildren(h("b", {}, L.wpmAt(T, i, S().start, S().end)), " words/min");
}
function paintIdle() { if (T.length) showWord(0); }
function setPace(f, g) { $("fill").style.width = f + "%"; $("gap").style.left = f + "%"; $("gap").style.width = g + "%"; }
function paintPace() {
  if (!run) return;
  const shown = Math.min(run.i + 1, T.length), you = run.mic ? Math.min(run.pLive, shown) : shown;
  setPace(you / T.length * 100, Math.max(0, shown - you) / T.length * 100);
  const lbl = $("paceLbl");
  if (!run.mic) { lbl.textContent = "Read along"; lbl.className = ""; return; }
  const gap = shown - you;
  lbl.textContent = gap <= 3 ? "On pace" : gap + " words behind";
  lbl.className = gap <= 3 ? "on" : "warn";
}
function lock(on) {
  $("go").hidden = on; $("broke").hidden = !on; $("hint").hidden = !on;
  $("stage").classList.toggle("running", on);
  ["sStart", "sEnd", "auto", "back"].forEach(id => { $(id).disabled = on; });
  $("tabs").hidden = on;
}

function go() {
  if (run || !cur) return;
  $("result").hidden = true; $("heard").textContent = "";
  [...$("tBody").children].forEach(s => { s.className = ""; });
  $("legend").textContent = "Tap any word to hear it.";
  run = { mic: !micOff, state: "starting", i: -1, pBase: 0, mBase: new Set(), pLive: 0, m: new Set(), shownAt: [], lags: [], lagMs: 0, behindSince: 0, lastHeard: 0, restarts: [], skip: 0, finals: 0, ended: false };
  lock(true);
  if (run.mic) {
    note("Allow the microphone if Chrome asks.");
    const r0 = run;
    setTimeout(() => { if (run === r0 && run.state === "starting") abortRace("The microphone didn't start. Tap Start to try again."); }, 10000);
    startRec();
  } else { note(readAlongNote()); countdown(); }
}
function countdown() {
  if (!run || run.state !== "starting") return;
  run.state = "count";
  const c = $("count"), r0 = run;
  let n = 3; c.hidden = false; c.textContent = n;
  const iv = setInterval(() => {
    if (run !== r0 || r0.ended) { clearInterval(iv); c.hidden = true; return; }
    n--;
    if (n > 0) c.textContent = n; else { clearInterval(iv); c.hidden = true; begin(); }
  }, 650);
}
function begin() {
  const now = performance.now();
  Object.assign(run, { state: "racing", t0: now, lastHeard: now + 1500, skip: run.finals });
  keepAwake(); tick(); run.poll = setInterval(check, 150);
}
function tick() {
  if (!run || run.ended) return;
  run.i++;
  if (run.i >= T.length) { run.i = T.length - 1; run.shownAll = performance.now(); return; }
  showWord(run.i); run.shownAt[run.i] = performance.now();
  run.timer = setTimeout(tick, L.wordDelay(T[run.i], L.wpmAt(T, run.i, S().start, S().end)));
}

// Chrome's speech recognition (Google). Each session is matched again from where the last one ended.
function startRec() {
  try {
    rec = new SR();
    rec.lang = S().lang; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onstart = () => { if (run && run.state === "starting") { note("Listening. Read every word out loud. Tap the word box the moment you break."); countdown(); } };
    rec.onresult = onResult; rec.onerror = onRecError; rec.onend = onRecEnd;
    rec.start();
  } catch (e) { micFail("Listening didn't start, so this race is read-along: tap the word box when you break."); }
}
function stopRec() {
  if (!rec) return;
  const r = rec; rec = null;
  r.onresult = r.onerror = r.onend = r.onstart = null;
  try { r.abort(); } catch (e) {}
}
function onResult(e) {
  if (!run || run.ended) return;
  let finals = 0; const parts = [];
  for (let i = 0; i < e.results.length; i++) {
    if (e.results[i].isFinal) finals++;
    if (i >= run.skip) parts.push(e.results[i][0].transcript);
  }
  run.finals = finals;
  if (run.state !== "racing") return;
  const text = L.joinResults(parts), now = performance.now();
  run.m = new Set(run.mBase);
  run.pLive = L.advance(T, run.pBase, L.heardWords(text), run.m);
  for (const k of run.m) if (!run.mBase.has(k) && run.shownAt[k] !== undefined && !run.lagSeen?.has(k)) {
    (run.lagSeen ||= new Set()).add(k);
    run.lags.push(now - run.shownAt[k]);
  }
  if (run.lags.length >= 5) run.lagMs = L.median(run.lags);
  run.lastHeard = now;
  if (text) $("heard").textContent = "“" + text.split(/\s+/).slice(-6).join(" ") + "”";
}
function onRecError(e) {
  if (!run || run.ended) return;
  const c = e.error;
  if (c === "no-speech" || c === "aborted") return;
  if (c === "not-allowed" || c === "service-not-allowed") {
    micOff = true; $("go").textContent = "Start (read along)";
    if (run.state === "starting") return abortRace("The microphone is blocked for this page. To fix it, tap the icon left of the web address, allow the microphone, and reload. Or tap Start to race in read-along mode.");
    return micFail("The microphone was blocked, so this race is now read-along: tap the word box when you break.");
  }
  if (c === "network") return micFail("Listening needs the internet. Finish in read-along mode: tap the word box when you break.");
  if (c === "audio-capture") { micOff = true; return micFail("No microphone found. Read along and tap the word box when you break."); }
  if (c === "language-not-supported") { db.settings.lang = "en-US"; save(); }
  micFail("Listening stopped (" + c + "). Finish in read-along mode: tap the word box when you break.");
}
function micFail(msg) {
  if (!run) return;
  stopRec(); run.mic = false; note(msg);
  if (run.state === "starting") countdown();
}
function onRecEnd() {
  if (!run || run.ended || !run.mic) return;
  run.pBase = run.pLive; run.mBase = new Set(run.m); run.skip = 0; run.finals = 0;
  const now = performance.now();
  run.restarts = run.restarts.filter(t => now - t < 5000); run.restarts.push(now);
  if (run.restarts.length > 5) return micFail("Listening keeps stopping, so this race is now read-along: tap the word box when you break.");
  try { rec.start(); } catch (e) { micFail("Listening stopped. Finish in read-along mode: tap the word box when you break."); }
}

function check() {
  if (!run || run.ended || run.state !== "racing") return;
  paintPace();
  const now = performance.now(), shown = Math.min(run.i + 1, T.length);
  if (!run.mic) { if (run.shownAll && now - run.shownAll > 1500) end("done"); return; }
  if (run.shownAll && run.pLive >= T.length - 1) return end("done");
  const r = L.checkStop({ now, shown, heard: run.pLive, wpm: L.wpmAt(T, run.i, S().start, S().end), behindSince: run.behindSince, lastHeard: run.lastHeard, lagMs: run.lags.length >= 5 ? run.lagMs : 800, autoStop: S().autoStop });
  run.behindSince = r.behindSince;
  if (r.stop) return end(r.stop);
  if (run.shownAll && now - run.shownAll > 4000 + Math.min(run.lagMs, 3000)) return end(run.pLive >= T.length * 0.9 ? "done" : "behind");
}

function end(reason) {
  if (!run || run.ended || run.state !== "racing") return;
  const r = run; r.ended = true; clearTimeout(r.timer); clearInterval(r.poll);
  stopRec(); releaseWake();
  const done = reason === "done", st = S();
  const breakWpm = done ? L.wpmAt(T, T.length - 1, st.start, st.end) : reason === "tap" ? L.wpmAt(T, Math.max(r.i, 0), st.start, st.end) : L.wpmAt(T, r.pLive, st.start, st.end);
  const reach = done ? T.length : r.mic ? Math.min(T.length, r.pLive) : r.i + 1;
  const sum = r.mic ? L.summarize(T, r.m, reach) : null;
  const res = {
    id: Date.now().toString(36), textId: cur.id, title: cur.title, level: cur.level, at: new Date().toISOString(),
    start: st.start, end: st.end, breakWpm, finished: done, reason, heard: sum ? sum.said : reach, total: T.length,
    longest: sum ? sum.longest : 0, missed: sum ? sum.missed : [], secs: Math.round((performance.now() - r.t0) / 1000),
    mic: r.mic, lagMs: Math.round(r.lagMs || 0),
  };
  const prevBest = bestOf(cur.id), last = runsOf(cur.id).slice(-1)[0];
  const saved = r.mic ? res.heard >= 3 : r.i >= 3;
  let levelUp = false;
  if (saved) {
    db.runs.push(res);
    if (cur.book) db.books[cur.book] = Math.max(db.books[cur.book] || 0, cur.n + 1);
    if (db.runs.length > 3000) db.runs = db.runs.slice(-3000);
    const nl = L.levelAfter(db.level, TEXTS, db.runs);
    if (nl > db.level) { db.level = nl; levelUp = true; }
    save();
  }
  run = null; lock(false);
  showResult(res, prevBest, last, saved, levelUp, r.mic ? r.m : null, reach);
}
function abortRace(msg) {
  if (!run) return;
  run.ended = true; clearTimeout(run.timer); clearInterval(run.poll); stopRec(); releaseWake();
  run = null; lock(false); $("count").hidden = true;
  setPace(0, 0); $("paceLbl").textContent = "Stopped"; $("paceLbl").className = "";
  note(msg); paintIdle();
}

function showResult(res, prevBest, last, saved, levelUp, m, reach) {
  $("rLbl").textContent = res.finished ? "Finished at" : "You broke at";
  $("rNum").textContent = res.breakWpm;
  const st = $("rStats"); st.replaceChildren();
  const add = (v, l) => st.append(h("div", {}, h("b", {}, v), l));
  if (res.mic) { add(res.heard + " / " + res.total, "words heard clearly"); add(res.longest, "longest smooth run"); }
  else add(res.heard + " / " + res.total, "words on screen");
  add(res.secs + "s", "time");
  const cmp = [];
  if (saved && prevBest && res.breakWpm > prevBest) cmp.push(`New best, up from ${prevBest}!`);
  else if (prevBest) cmp.push(`Your best on this text: ${prevBest}.`);
  if (last) cmp.push(`Last time: ${last.breakWpm}.`);
  if (!saved) cmp.push("Too short to count, so it wasn't saved.");
  if (levelUp) cmp.push(`Level up! Today's texts now come from level ${db.level}.`);
  $("rCmp").textContent = cmp.join(" "); $("rCmp").hidden = !cmp.length;
  const chips = $("chips"); chips.replaceChildren();
  res.missed.forEach(w => chips.append(h("button", { type: "button", class: "chip", onclick: () => say(w) }, w)));
  $("rWords").hidden = !res.missed.length;
  const adv = saved ? L.advice(res) : { text: "Tap Again when you're ready." };
  $("rNext").textContent = adv.text;
  const ab = $("rApply"); ab.hidden = adv.start == null;
  if (adv.start != null) { ab.textContent = `Set ${adv.start} → ${adv.end}`; ab.onclick = () => { setSpeeds(adv.start, adv.end); ab.hidden = true; flash(`Speeds set to ${adv.start} → ${adv.end}.`); }; }
  $("result").hidden = false;
  $("paceLbl").textContent = res.finished ? "Done" : "Break"; $("paceLbl").className = "";
  if (m) {
    [...$("tBody").children].forEach((s, k) => { s.className = m.has(k) ? "ok" : k < reach ? "miss" : "far"; });
    $("legend").textContent = "Green: heard clearly. Red: not heard. Tap any word to hear it.";
  }
  paintBest();
  if (window.matchMedia("(max-width:899px)").matches) $("result").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function keepAwake() { try { wake = await navigator.wakeLock.request("screen"); } catch (e) { wake = null; } }
function releaseWake() { try { wake && wake.release(); } catch (e) {} wake = null; }

function say(w) {
  w = String(w).replace(/[^A-Za-z’' -]/g, "").trim();
  if (!w || run || !("speechSynthesis" in window)) return;
  try {
    const lang = S().lang === "en-GB" ? "en-GB" : "en-US";
    const u = new SpeechSynthesisUtterance(w);
    u.lang = lang; u.rate = 0.85;
    const v = speechSynthesis.getVoices().find(x => x.lang.replace("_", "-") === lang);
    if (v) u.voice = v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) {}
}

$("go").onclick = () => go();
$("broke").onclick = () => end("tap");
$("stage").addEventListener("pointerdown", () => { if (run && run.state === "racing") end("tap"); });
document.addEventListener("keydown", e => {
  if (run && run.state === "racing" && (e.code === "Space" || e.key === "Enter")) { e.preventDefault(); end("tap"); }
});
document.addEventListener("visibilitychange", () => { if (document.hidden && run) abortRace("Stopped because you left the page. Tap Start to go again."); });
$("tBody").addEventListener("click", e => { const s = e.target.closest("span"); if (s) say(s.textContent); });
$("back").onclick = () => { if (!run) show("today"); };
$("rAgain").onclick = () => go();
$("rNextBtn").onclick = () => {
  if (cur && cur.book) return openBook(cur.book, cur.n + 1);
  const n = L.pickToday(TEXTS, db.runs, db.level); if (n) openText(n);
};

const sS = $("sStart"), sE = $("sEnd");
function speeds(src, keep) {
  let a = +sS.value, b = +sE.value;
  if (a > b) { if (src === sS) sE.value = b = a; else sS.value = a = b; }
  db.settings.start = a; db.settings.end = b;
  $("oStart").textContent = a; $("oEnd").textContent = b;
  $("rampNote").textContent = a === b ? `Steady speed: ${a} the whole way.` : `Speed climbs from ${a} to ${b}, a little every sentence.`;
  if (keep) save();
  if (!run) paintIdle();
}
function setSpeeds(a, b) { sS.value = a; sE.value = b; speeds(null, true); }
sS.oninput = () => speeds(sS, true); sE.oninput = () => speeds(sE, true);
sS.value = S().start; sE.value = S().end; speeds(null, false);
$("auto").checked = S().autoStop;
$("auto").onchange = e => { db.settings.autoStop = e.target.checked; save(); };

// ---------- library ----------
let libLevel = "all";
const kindSel = $("fKind");
kindSel.append(h("option", { value: "" }, "All kinds"));
for (const k of Object.keys(KIND)) if (k !== "mine" && TEXTS.some(t => t.kind === k)) kindSel.append(h("option", { value: k }, KIND[k]));
kindSel.onchange = () => renderLib();
document.querySelectorAll("#fLevel button").forEach(b => { b.onclick = () => { libLevel = b.dataset.l; renderLib(); }; });
function renderLib() {
  document.querySelectorAll("#fLevel button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.l === libLevel)));
  kindSel.hidden = libLevel === "books" || libLevel === "mine";
  if (libLevel === "books") return renderBooks();
  const kind = kindSel.value;
  let list = allTexts().filter(t => libLevel === "all" ? true : libLevel === "mine" ? t.custom : !t.custom && t.level === +libLevel);
  if (kind && libLevel !== "mine") list = list.filter(t => t.kind === kind);
  list.sort((a, b) => (a.custom ? 0 : 1) - (b.custom ? 0 : 1) || a.level - b.level || (a.series ? 0 : 1) - (b.series ? 0 : 1) || (a.series || "").localeCompare(b.series || "") || (a.part || 0) - (b.part || 0) || a.title.localeCompare(b.title));
  const box = $("libList"); box.replaceChildren();
  if (!list.length) box.append(h("p", { class: "note" }, libLevel === "mine" ? "No texts of your own yet. Tap “Add your own text” to paste one." : "No texts here."));
  let lastHead = "";
  for (const t of list) {
    const head = t.custom ? "My texts" : "Level " + t.level;
    if (head !== lastHead) { box.append(h("h3", { class: "libHead" }, head)); lastHead = head; }
    const b = bestOf(t.id);
    box.append(h("div", { class: "libRow" },
      h("button", { class: "libOpen", type: "button", onclick: () => openText(t) }, h("span", { class: "libTitle" }, t.title), h("span", { class: "libMeta" }, metaOf(t))),
      h("span", { class: "libBest" + (b ? "" : " new") }, b ? String(b) : "New"),
      t.custom ? h("button", { class: "btn small", type: "button", "aria-label": "Delete " + t.title, onclick: () => delCustom(t) }, "Delete") : null));
  }
}
function delCustom(t) {
  if (!confirm(`Delete “${t.title}”? Your runs on it stay in your progress.`)) return;
  db.custom = db.custom.filter(x => x.id !== t.id); save(); renderLib();
}
$("addBtn").onclick = () => { $("addForm").hidden = false; $("addText").focus(); };
$("addCancel").onclick = () => { $("addForm").reset(); $("addForm").hidden = true; };
$("addForm").onsubmit = e => {
  e.preventDefault();
  const text = $("addText").value.replace(/\s+/g, " ").trim(), n = text ? text.split(" ").length : 0;
  if (n < 10) { $("addMsg").textContent = "Paste at least 10 words."; return; }
  if (n > 600) { $("addMsg").textContent = `That's ${n} words. Paste up to 600 at a time.`; return; }
  const title = ($("addTitle").value.trim() || text.split(" ").slice(0, 5).join(" ") + "…").slice(0, 80);
  db.custom.push({ id: "my-" + Date.now().toString(36), title, level: L.guessLevel(text), kind: "mine", custom: true, target: "", tip: "", text });
  if (!save()) { db.custom.pop(); return; }
  $("addForm").reset(); $("addForm").hidden = true; libLevel = "mine"; renderLib(); flash("Saved. Tap it to practise.");
};

// ---------- books (public domain classics, read in order) ----------
let bookIndex = null;
const bookCache = new Map();
async function loadBookIndex() {
  if (bookIndex) return bookIndex;
  try { const r = await fetch("books/index.json"); if (!r.ok) throw new Error("load"); bookIndex = await r.json(); }
  catch (e) { return []; }
  return bookIndex;
}
async function loadBook(id) {
  if (bookCache.has(id)) return bookCache.get(id);
  const r = await fetch(`books/${id}.json`);
  if (!r.ok) throw new Error("load");
  const b = await r.json(); bookCache.set(id, b); return b;
}
const chapterLabel = c => /^[IVXLC]+$/.test(c) ? "Chapter " + c : c;
function bookText(b, n) {
  const p = b.passages[n];
  return { id: `bk:${b.id}:${n}`, title: `${b.title}, ${n + 1} of ${b.passages.length}`, kind: "book", level: b.level, book: b.id, n, chapter: chapterLabel(p.c), target: "", tip: "", text: p.t };
}
async function openBook(id, n) {
  try {
    const b = await loadBook(id);
    n = n == null ? (db.books[id] || 0) : n;
    if (n >= b.passages.length) { n = 0; flash(`You finished ${b.title}! Starting again from the beginning.`); }
    openText(bookText(b, n));
  } catch (e) { flash("Couldn't load the book. Check your internet and try again."); }
}
function lastBookId() {
  for (let i = db.runs.length - 1; i >= 0; i--) { const m = /^bk:([^:]+):/.exec(db.runs[i].textId); if (m) return m[1]; }
  return null;
}
function renderBooks() {
  const box = $("libList");
  box.replaceChildren(h("p", { class: "note" }, "Loading the books…"));
  loadBookIndex().then(list => {
    if (libLevel !== "books") return;
    box.replaceChildren(h("p", { class: "note" }, "Famous classic books, cut into short passages. Read them in order: every run is a new passage."));
    if (!list.length) box.append(h("p", { class: "note" }, "Couldn't load the books. Check your internet."));
    for (const b of list) {
      const next = db.books[b.id] || 0;
      box.append(h("div", { class: "libRow" },
        h("button", { class: "libOpen", type: "button", onclick: () => openBook(b.id) }, h("span", { class: "libTitle" }, b.title), h("span", { class: "libMeta" }, `${b.author} · level ${b.level} · ${b.count} passages`)),
        h("span", { class: "libBest" + (next ? "" : " new") }, next ? `${next} / ${b.count}` : "Start")));
    }
  });
}
function renderBookPanel(unread) {
  const line = $("bookLine"), btn = $("bookBtn");
  loadBookIndex().then(list => {
    if (!list.length) { $("bookPanel").hidden = true; return; }
    $("bookPanel").hidden = false;
    const id = lastBookId(), b = list.find(x => x.id === id);
    if (b) {
      const next = Math.min(db.books[b.id] || 0, b.count - 1);
      line.textContent = `You're reading ${b.title}: passage ${next + 1} of ${b.count}.`;
      btn.textContent = "Continue the book";
      btn.onclick = () => openBook(b.id);
    } else {
      line.textContent = `${list.length} classic books, cut into short passages. A new passage every time.`;
      btn.textContent = "Choose a book";
      btn.onclick = () => { libLevel = "books"; show("lib"); };
    }
    // When the checked texts at this level run out, today's text comes from a book.
    if (unread === 0) {
      const pickId = b ? b.id : (db.level >= 3 ? "sherlock" : "aesop");
      loadBook(pickId).then(book => {
        todayPick = bookText(book, Math.min(db.books[pickId] || 0, book.passages.length - 1));
        $("pTitle").textContent = todayPick.title;
        $("pMeta").textContent = metaOf(todayPick);
      }).catch(() => {});
    }
  });
}

// ---------- progress ----------
function topMissed(days, n) {
  const since = Date.now() - days * 864e5, c = new Map();
  for (const r of db.runs) if (Date.parse(r.at) >= since) for (const w of r.missed || []) { const k = w.toLowerCase(); c.set(k, (c.get(k) || 0) + 1); }
  return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}
function renderProg() {
  const now = Date.now(), week = db.runs.filter(r => now - Date.parse(r.at) < 7 * 864e5);
  const st = $("pgStats"); st.replaceChildren();
  const add = (v, l) => st.append(h("div", {}, h("b", {}, v), l));
  add(week.length, "runs this week");
  add(Math.round(week.reduce((s, r) => s + r.secs, 0) / 60), "minutes this week");
  add(db.runs.length ? Math.max(...db.runs.map(r => r.breakWpm)) : "–", "best break speed");
  add(new Set(db.runs.map(r => r.textId)).size, "texts read");
  chart($("pgChart"), L.dailyBest(db.runs, 30), false);
  const mc = $("pgMissed"); mc.replaceChildren();
  const top = topMissed(7, 15);
  if (!top.length) mc.append(h("p", { class: "note" }, "None yet."));
  top.forEach(([w, c]) => mc.append(h("button", { type: "button", class: "chip", onclick: () => say(w) }, c > 1 ? `${w} ×${c}` : w)));
  $("setLevel").value = String(db.level); $("setLang").value = S().lang;
}
$("setLevel").onchange = e => { db.level = +e.target.value; save(); flash(`Today's texts now come from level ${db.level}.`); };
$("setLang").onchange = e => { db.settings.lang = e.target.value; save(); };

function summaryText() {
  const fmt = iso => new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const lines = [`Fluency Race summary, ${L.dayKey(new Date())}`, `Level ${db.level}. Total runs: ${db.runs.length}.`];
  const days = L.dailyBest(db.runs, 14).filter(d => d.best);
  lines.push("Best break speed per day (words/min): " + (days.map(d => `${d.day.slice(5)} ${d.best}`).join(", ") || "none yet"));
  const top = topMissed(14, 20);
  lines.push("Most missed words, last 14 days: " + (top.map(([w, c]) => `${w} (${c})`).join(", ") || "none"));
  lines.push("Last 15 runs:");
  for (const r of db.runs.slice(-15).reverse())
    lines.push(`- ${fmt(r.at)} | ${r.title} | ${r.start}→${r.end} | ${r.finished ? "finished" : "broke at " + r.breakWpm} | heard ${r.heard}/${r.total}` + (r.missed && r.missed.length ? ` | missed: ${r.missed.join(", ")}` : ""));
  lines.push("", "I practise reading English aloud, one word at a time, to build fluency. Please tell me one thing I'm doing well and up to three things to work on next.");
  return lines.join("\n");
}
$("copyRes").onclick = async () => {
  const txt = summaryText(), box = $("sumBox");
  try { await navigator.clipboard.writeText(txt); flash("Copied. Paste it into any AI chat, or send it to a teacher."); box.hidden = true; }
  catch (e) { box.value = txt; box.hidden = false; box.select(); flash("Select the text below and copy it."); }
};
$("dlBackup").onclick = () => {
  const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(db)], { type: "application/json" })), download: `fluency-race-backup-${L.dayKey(new Date())}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};
$("restore").onchange = async e => {
  const f = e.target.files[0]; e.target.value = "";
  if (!f) return;
  try {
    const x = JSON.parse(await f.text());
    if (!x || x.v !== 1 || !Array.isArray(x.runs)) throw new Error("bad");
    if (!confirm(`Restore this backup? It has ${x.runs.length} runs. It replaces the data on this phone.`)) return;
    db = merge(x); save(); renderProg(); flash("Backup restored.");
  } catch (err) { flash("That file isn't a Fluency Race backup."); }
};

// ---------- start ----------
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
show("today");
