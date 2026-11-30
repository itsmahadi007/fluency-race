# Fluency Race — text style guide

Every practice text must follow this guide. One wrong sentence breaks the reader's trust in all
of them, so correctness comes first.

## Who reads these texts, and how

- **The reader:** Mahadi, a Bangla native speaker. He's an adult software engineer in Dhaka. His
  English is around B1. He knows what he wants to say, but loses words and rambles.
- **How he reads:** out loud, **one word at a time**, as the words flash on screen at 100–250
  words per minute. Speech recognition follows his voice. The goal is **fluency**: reading and
  speaking smoothly, without stopping.
- **So every text must be easy to say out loud**, natural when spoken, and worth finishing.

## The file format

One file per text: `content/texts/<id>.md`. The `id` is lowercase letters, digits and hyphens,
and it starts with the level, for example `l1-karim-tea-stall-3` or `l2-the-wrong-bus`.

```
---
id: l1-karim-tea-stall-3
title: Karim's tea stall, part three
level: 1
kind: series
series: Karim's tea stall
part: 3
target: he / she + verb with -s
practice: opens, boils, washes, sits, asks, knows
tip: Hit the -s at the end of each verb: opens, boils, washes, sits, asks, knows.
---
The text goes here, as one paragraph (or a few short paragraphs).
```

- `level`: 1, 2 or 3.
- `kind`: one of `series`, `story`, `funny`, `suspense`, `inspiring`, `dialogue`, `real`,
  `calm`, `about`, `thought`, `news`, `email`, `speech`, `howto`, `explainer`, `folktale`,
  `interview`, `review`, `commentary`, `diary`, `twister`, `history` (see "Kinds" below).
- `series` and `part`: only for series texts. Parts are 1 to 5.
- `target`: the one thing this text trains (see Targets below). Short.
- `practice`: at least 5 words **copied exactly from the text** that show the target, separated
  by commas. Each one must appear in the text.
- `tip`: one helpful, **accurate** line, under 200 characters, about how to say the target.

## Hard rules (the checker enforces these)

1. **70 to 100 words** per text.
2. **Allowed characters only:** letters, spaces, line breaks, and `. , ? ! ' ; : "`.
   - **No digits.** Write numbers as words, and keep them small (zero to twenty, or round ones
     like thirty, a hundred). Avoid times like "seven thirty" and long numbers.
   - **No hyphens or dashes.** Write "well known", not "well-known", or reword.
   - Use the straight apostrophe `'`, never a curly one.
3. **Sentence length by level** (counted in words):
   - **Level 1:** most sentences 5–10 words. None over 12. Present simple and simple past.
     Everyday words only.
   - **Level 2:** most sentences 8–14 words. None over 18. More past tenses, linking words
     (because, so, but, then, after that), short dialogue.
   - **Level 3:** long, flowing sentences with commas and rhythm. None over 30. Some less
     common (but still useful) words.
4. **No abbreviations with full stops** (Mr., Dr., a.m., e.g.), because a full stop ends a
   sentence on screen. Write "Doctor Rahman" or reword.
5. **No near-duplicates.** Each text must be clearly different from every other text.

## Soft rules (the reviewer checks these)

- **Natural spoken English.** Use contractions (I'm, it's, don't, we'll). Short, clear
  sentences. It should sound like a real person talking or telling a story, never a textbook.
- **Grammatically perfect.** Watch articles (a, an, the), he/she agreement, verb endings
  (he works), question word order (Where are you going?), and the past tense with "yesterday".
  See the mistakes list in `projects/speaking-coach/toolkit/bangla-speaker-mistakes.md`; the
  texts must model the **right** forms.
- **His world.** Dhaka and Bangladesh: tea stalls, markets, rickshaws, buses, rain, family,
  neighbours, offices, clients, freelancing, websites, phones. Also some scenes from anywhere.
  Respectful of the culture. No alcohol, pork, dating or romance, religion, politics, or gore.
- **Every story has a small turn or ending,** so it's worth reading to the last word. Funny
  ones have a real punchline. Suspense ones build up and then surprise.
- **One target per text,** appearing at least 5 times, with an accurate tip.
- **Names:** short, common Bangladeshi or English names (Karim, Rafi, Nadia, Jamal, Tania,
  Sumon, Mitu, Sara, Ali). Avoid long or rare names and rare place names (speech recognition
  struggles with them). Dhaka, Chittagong, Sylhet and Cox's Bazar are fine.
- **British or American spelling**, but be consistent within a text.

## Kinds

- `series`: one story in five parts, read on different days. `story`: any short story.
- `funny`, `suspense`, `inspiring`, `calm`: stories or scenes with that feeling.
- `dialogue`: two people talking. `real`: real-life situations (scripts or stories).
- `about`: Mahadi himself (facts.md only). `thought`: a short reflection.
- `news`: a short local news report about an invented, small, everyday event (a new bridge, a
  school prize, a lost cow found). Never real people, disasters with deaths, or politics.
- `email`: an email or message (to a landlord, a client, a teacher, a team). Start and end
  like a real email ("Hi Karim," ... "Thanks, Nadia"). Write the greeting and sign off as
  sentences, with no line that has only a name.
- `speech`: a short speech or talk (a toast, a team update, a welcome, a product demo).
- `howto`: step-by-step instructions (make tea, change a password, plant a seed).
- `explainer`: a simple, **accurate** explanation (how rain forms, what an API is).
- `folktale`: a fable or folk tale retold in modern, simple English, with its lesson.
- `interview`: questions and answers (a radio interview, a job interview).
- `review`: a review of an invented restaurant, phone, book or place.
- `commentary`: live sports commentary (cricket, football, a boat race): fast and exciting.
- `diary`: a named character's diary entry. Name the character in the title, for example
  "Nadia's diary: the first day". This is the only story kind written with "I".
- `twister`: a playful text packed with one sound, like a long tongue twister that still makes
  sense.
- `history`: a short true story from history. Only well known facts you are sure about. No
  exact dates or numbers written as digits.

## First person and real facts (very important)

Mahadi does **not** want made-up facts about his own life.

- **Stories (series, story, funny, suspense, inspiring, calm) use characters**, told in the
  third person (he, she, they, or a name). Never "I" as if it happened to him.
- **`about` texts** (about Mahadi himself) use **only the facts in `content/facts.md`**. No
  invented memories, feelings, events, family details or hobbies. Write them as things he
  would actually say to someone: introducing himself, explaining his work, answering "Tell me
  about yourself" in an interview.
- **`real` texts** may be first-person **scripts** for situations he will face (a client call,
  ordering food, a stand-up update at work, asking for directions). They are practice lines he
  can use, not claims about his past. Real situations told as a story use a character.
- **`thought` texts** are reflections, using "you" or "we" or general statements, not personal
  claims.
- **`dialogue` texts** are two people talking. He reads both parts. Make it clear who is
  speaking from the words alone (a question, then an answer). Quotation marks are allowed but
  not needed.

## Targets (pick one per text)

Grammar targets (from the Bangla-speaker mistakes list):
- he / she + verb with -s (he works, she doesn't)
- he and she (not mixing them up)
- questions: helper verb first (Where are you going? What do you want?)
- past tense endings (worked, started, finished)
- irregular past verbs (went, saw, told, bought)
- a, an and the
- present perfect with for and since
- this morning, last night (time phrases)
- linking words (because, so, but, then, after that)
- polite phrases (could you, would you mind, I'd like)

Sound targets:
- v and w (very, voice, wait, water)
- th (think, three, this, they)
- s at the start (school, speak, start)
- s and sh (see, she, sit, ship)
- z (zero, busy, easy, reason)
- f (phone, coffee, office, life)
- short and long vowels (ship / sheep, live / leave, full / fool)

Rhythm targets (mostly Level 3):
- long, flowing sentences
- pausing at commas, not inside phrases
- short sentences with energy (suspense)

## Check your work

Run `node tools/build.mjs --check` from the project folder. Fix every error it reports.
