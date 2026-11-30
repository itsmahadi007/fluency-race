"""Turn Standard Ebooks EPUBs (public domain) into reading passages for the app.

python3 tools/books.py <epub folder>  ->  books/index.json and books/<id>.json
Each passage is about 80-130 words and ends at a sentence. Passages are read in order.
"""
import html, json, re, sys, zipfile
from pathlib import Path

BOOKS = [  # id, epub file, title, author, level, mode
    ("aesop", "aesop.epub", "Aesop's Fables", "Aesop, translated by V. S. Vernon Jones", 2, "fables"),
    ("oz", "oz.epub", "The Wonderful Wizard of Oz", "L. Frank Baum", 2, "book"),
    ("black-beauty", "blackbeauty.epub", "Black Beauty", "Anna Sewell", 2, "book"),
    ("eighty-days", "eighty.epub", "Around the World in Eighty Days", "Jules Verne", 3, "book"),
    ("sherlock", "holmes.epub", "The Adventures of Sherlock Holmes", "Arthur Conan Doyle", 3, "book"),
    ("anne", "anne.epub", "Anne of Green Gables", "L. M. Montgomery", 3, "book"),
]
SKIP = re.compile(r"(titlepage|imprint|colophon|uncopyright|toc|halftitle|dedication|endnotes|loi|epigraph|preface|introduction|foreword|translator)", re.I)
ABBR = {"Mr.": "Mr", "Mrs.": "Mrs", "Dr.": "Dr", "St.": "St", "Messrs.": "Messrs", "Co.": "Co"}


def clean(t):
    t = html.unescape(re.sub(r"<[^>]+>", "", t))
    t = t.replace("⁠", "").replace(" ", "").replace(" ", " ").replace("…", "...")
    t = re.sub(r"\s*—\s*", " — ", t)
    for a, b in ABBR.items():
        t = t.replace(a, b)
    return re.sub(r"\s+", " ", t).strip()


def spine(z):
    opf_path = next(n for n in z.namelist() if n.endswith(".opf"))
    opf = z.read(opf_path).decode("utf8")
    items = dict(re.findall(r'<item[^>]*id="([^"]+)"[^>]*href="([^"]+)"', opf))
    items.update({i: h for h, i in re.findall(r'<item[^>]*href="([^"]+)"[^>]*id="([^"]+)"', opf)})
    base = opf_path.rsplit("/", 1)[0] + "/" if "/" in opf_path else ""
    return [base + items[i] for i in re.findall(r'<itemref[^>]*idref="([^"]+)"', opf) if i in items]


def sections(z):
    """Yield (heading, [paragraph texts]) for each chapter file."""
    for name in spine(z):
        if SKIP.search(name.rsplit("/", 1)[-1]):
            continue
        x = z.read(name).decode("utf8")
        x = re.sub(r'<a[^>]*epub:type="noteref"[^>]*>.*?</a>', "", x, flags=re.S)
        # Split files that hold several stories (fables, Holmes stories) at each <article>/<section> heading.
        parts = re.split(r"(?=<(?:section|article)[^>]*>)", x)
        for part in parts:
            hm = re.search(r"<h[1-6][^>]*>(.*?)</h[1-6]>", part, re.S)
            paras = [clean(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", part, re.S)]
            paras = [p for p in paras if len(p.split()) >= 3]
            if paras:
                yield (clean(hm.group(1)) if hm else ""), paras


SENT = re.compile(r"(?:(?<=[.!?])|(?<=[.!?][\"”’)]))\s+(?=[\"“‘(]?[A-Z])")


def chunk(paras, lo=80, hi=130, cap=150):
    """Group sentences into passages of about lo-hi words, never over cap if it can be helped."""
    out, cur, n = [], [], 0
    for p in paras:
        for s in SENT.split(p):
            w = len(s.split())
            if cur and n + w > cap and n >= 40:
                out.append(" ".join(cur)); cur, n = [], 0
            cur.append(s); n += w
            if n >= hi:
                out.append(" ".join(cur)); cur, n = [], 0
        if n >= lo:
            out.append(" ".join(cur)); cur, n = [], 0
    if cur:
        if out and n < 40 and len(out[-1].split()) + n <= cap + 20:
            out[-1] += " " + " ".join(cur)
        else:
            out.append(" ".join(cur))
    return out


def build(src, dst):
    dst.mkdir(exist_ok=True)
    index = []
    for bid, fn, title, author, level, mode in BOOKS:
        z = zipfile.ZipFile(src / fn)
        passages = []
        for head, paras in sections(z):
            if mode == "fables":
                text = " ".join(paras)
                if len(text.split()) > 150:
                    for c in chunk(paras):
                        passages.append({"c": head, "t": c})
                else:
                    passages.append({"c": head, "t": text})
            else:
                for c in chunk(paras):
                    passages.append({"c": head, "t": c})
        passages = [p for p in passages if len(p["t"].split()) >= 25]
        (dst / f"{bid}.json").write_text(json.dumps({"id": bid, "title": title, "author": author, "level": level, "passages": passages}, ensure_ascii=False))
        words = sum(len(p["t"].split()) for p in passages)
        index.append({"id": bid, "title": title, "author": author, "level": level, "count": len(passages)})
        print(f"{bid}: {len(passages)} passages, {words} words")
    (dst / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    build(Path(sys.argv[1]), Path(__file__).resolve().parent.parent / "books")
