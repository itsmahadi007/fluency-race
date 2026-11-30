# Fluency Race

Read English aloud, one word at a time, while the speed climbs. Chrome listens and follows you.
It stops when you fall behind, or you tap the word box when you break. Built to train
speaking fluency.

**Use it:** open https://itsmahadi007.github.io/fluency-race/ in Chrome (Android or desktop).
On Android, Chrome menu → "Add to Home screen" makes it an app icon.

- No account and no subscription. Listening uses Chrome's built-in speech recognition
  (it needs the internet). Everything you do is saved on your device only.
- 101 checked practice texts at three levels, plus "Add your own text" in the Library.
- Progress → "Copy a summary for feedback" gives a text you can paste into any AI chat.

## For editors

- Texts: `content/texts/<id>.md`, written to `content/STYLE.md`. Facts about Mahadi:
  `content/facts.md` (the only facts allowed in "about" texts).
- `node tools/build.mjs` checks every text and writes `texts.js`. `--check` only checks.
- `node --test test/logic.test.mjs` runs the logic tests.
- `race-test.html` (not deployed) runs the app with a fake microphone for browser testing.
