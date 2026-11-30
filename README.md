# Fluency Race

Read English aloud, one word at a time, while the speed climbs. Chrome listens and follows you.
It stops when you fall behind, or you tap the word box when you break. Built to train
speaking fluency.

**Use it:** open https://itsmahadi007.github.io/fluency-race/ in Chrome (Android or desktop).
On Android, Chrome menu → "Add to Home screen" makes it an app icon.

- No account and no subscription. Listening uses Chrome's built-in speech recognition
  (it needs the internet). Everything you do is saved on your device only.
- About 300 checked practice texts at three levels, in 22 kinds: series, stories, funny,
  suspense, dialogue, real-life scripts, news, emails, speeches, how-tos, explainers, folk
  tales, interviews, reviews, sports commentary, diaries, tongue twisters, history and more.
- Six classic books (public domain, from Standard Ebooks), cut into about 3,700 short
  passages read in order: a new passage every time.
- "Add your own text" in the Library for anything else.
- Progress → "Copy a summary for feedback" gives a text you can paste into any AI chat.

## For editors

- Texts: `content/texts/<id>.md`, written to `content/STYLE.md`. Facts about Mahadi:
  `content/facts.md` (the only facts allowed in "about" texts).
- `node tools/build.mjs` checks every text and writes `texts.js`. `--check` only checks.
- `node --test test/logic.test.mjs` runs the logic tests.
- `python3 tools/books.py <folder of Standard Ebooks .epub files>` rebuilds `books/`.
- `race-test.html` (not deployed) runs the app with a fake microphone for browser testing.
