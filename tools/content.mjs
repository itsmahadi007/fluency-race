// Parse and check practice texts (content/texts/*.md). Pure functions, no I/O.
export const KINDS = ["series", "story", "funny", "suspense", "inspiring", "dialogue", "real", "calm", "about", "thought", "news", "email", "speech", "howto", "explainer", "folktale", "interview", "review", "commentary", "diary", "twister", "history"];
const LIMITS = { 1: { max: 12, avg: 10 }, 2: { max: 18, avg: 14 }, 3: { max: 30, avg: 22 } };

export function parseText(src) {
  const m = src.replace(/\r/g, "").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return { error: "missing front matter (--- block)" };
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const t = {
    id: meta.id, title: meta.title, level: Number(meta.level), kind: meta.kind,
    target: meta.target, tip: meta.tip,
    practice: (meta.practice || "").split(",").map(s => s.trim()).filter(Boolean),
    text: m[2].trim().replace(/[ \t]+/g, " "),
  };
  if (meta.series) { t.series = meta.series; t.part = Number(meta.part); }
  return { text: t };
}

export const words = s => s.split(/\s+/).filter(Boolean);
export function sentences(s) {
  return s.replace(/\n+/g, " ").split(/(?<=[.!?]"?)\s+/).map(x => x.trim()).filter(Boolean);
}

export function checkText(t, file) {
  const e = [];
  for (const k of ["id", "title", "kind", "target", "tip", "text"]) if (!t[k]) e.push(`missing ${k}`);
  if (t.id && file && file !== t.id + ".md") e.push(`file name must be ${t.id}.md`);
  if (t.id && !/^l[123]-[a-z0-9-]+$/.test(t.id)) e.push("id must look like l1-some-name");
  if (![1, 2, 3].includes(t.level)) e.push("level must be 1, 2 or 3");
  else if (t.id && !t.id.startsWith("l" + t.level + "-")) e.push("id must start with l" + t.level + "-");
  if (t.kind && !KINDS.includes(t.kind)) e.push(`kind must be one of ${KINDS.join(", ")}`);
  if (t.kind === "series" && (!t.series || !(t.part >= 1 && t.part <= 5))) e.push("series texts need series and part (1-5)");
  if (t.tip && t.tip.length > 200) e.push("tip over 200 characters");
  if (!t.text) return e;
  const bad = [...new Set(t.text.replace(/[A-Za-z .,?!';:"\n]/g, ""))];
  if (bad.length) e.push(`characters not allowed: ${bad.map(c => JSON.stringify(c)).join(" ")}`);
  const n = words(t.text).length;
  if (n < 70 || n > 100) e.push(`${n} words (must be 70-100)`);
  if (/\b(Mr|Mrs|Ms|Dr|St|etc|vs)\./.test(t.text) || /\b[a-z]\.[a-z]\./i.test(t.text)) e.push("abbreviation with a full stop");
  const lim = LIMITS[t.level];
  if (lim) {
    const lens = sentences(t.text).map(s => words(s).length);
    const long = sentences(t.text).filter(s => words(s).length > lim.max);
    for (const s of long) e.push(`sentence over ${lim.max} words: "${s.slice(0, 60)}..."`);
    const avg = lens.reduce((a, b) => a + b, 0) / (lens.length || 1);
    if (avg > lim.avg) e.push(`average sentence ${avg.toFixed(1)} words (max ${lim.avg} at level ${t.level})`);
  }
  if (t.practice.length < 5) e.push("practice needs at least 5 words");
  const lower = " " + t.text.toLowerCase().replace(/[^a-z' ]+/g, " ") + " ";
  for (const p of t.practice) if (!lower.includes(" " + p.toLowerCase() + " ")) e.push(`practice word not in text: "${p}"`);
  return e;
}

const shingles = s => {
  const w = words(s.toLowerCase().replace(/[^a-z' ]+/g, " "));
  const out = new Set();
  for (let i = 0; i + 2 < w.length; i++) out.add(w.slice(i, i + 3).join(" "));
  return out;
};
export function similarity(a, b) {
  const A = shingles(a), B = shingles(b);
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter || 1);
}

// Checks across all texts: unique ids and titles, series parts, near-duplicates.
export function checkLibrary(texts) {
  const e = [];
  const seen = new Map(), titles = new Map(), parts = new Map();
  for (const t of texts) {
    if (seen.has(t.id)) e.push(`${t.id}: duplicate id`);
    seen.set(t.id, 1);
    const tl = (t.title || "").toLowerCase();
    if (titles.has(tl)) e.push(`${t.id}: same title as ${titles.get(tl)}`);
    titles.set(tl, t.id);
    if (t.series) {
      const key = t.series + "#" + t.part;
      if (parts.has(key)) e.push(`${t.id}: ${t.series} part ${t.part} also in ${parts.get(key)}`);
      parts.set(key, t.id);
    }
  }
  for (let i = 0; i < texts.length; i++)
    for (let j = i + 1; j < texts.length; j++) {
      const s = similarity(texts[i].text, texts[j].text);
      if (s > 0.25) e.push(`${texts[i].id} and ${texts[j].id} are too similar (${s.toFixed(2)})`);
    }
  return e;
}

export function sortTexts(texts) {
  return [...texts].sort((a, b) => a.level - b.level || (a.series ? 0 : 1) - (b.series ? 0 : 1) || (a.series || "").localeCompare(b.series || "") || (a.part || 0) - (b.part || 0) || a.title.localeCompare(b.title));
}
