# Korean Translator

An offline-first Korean ↔ English translator: complete Hangul coverage, a 70,000-sense Korean dictionary, morphological analysis of particles and endings, and a Naver Dictionary link on every word.

**Live (after Pages is enabled):** https://alexanderdeus68-sudo.github.io/korean-translator/

## What it does

- **Korean → English.** Translates curated phrases, single words, and simple sentences using the Korean Basic Dictionary plus a small grammar engine. Handles particles (`에/에서/에게`, `을/를`, `이/가`, `은/는`), tense and politeness endings, copulas, adjectives, contractions (`갔어요` → `가`), and common irregular stems (`들어` → `듣다`, `추워` → `춥다`).
- **English → Korean.** Curated phrases, single words, and simple subject–verb–object sentences, with polite present/past conjugation (`I go to school` → `저는 학교에 가요`, `I ate rice` → `제가 밥을 먹었어요`).
- **All modern Hangul.** All 11,172 syllables are decomposable and recomposable by arithmetic (19 initials × 21 vowels × 28 finals). A syllable builder and a verification check are built in; romanization includes liaison (`한국어` → `hangugeo`).
- **Naver Dictionary on every word.** Each word and each result has a deep link to Naver's dictionary. Naver is linked, never scraped: it has no bulk export or documented whole-lexicon API.
- **Optional Papago.** A tiny local proxy lets you use Naver's machine-translation API for full sentences, with the API key staying server-side.

## Honest scope

This is not a claim that every Korean word or sentence is covered, and it is not a replacement for a production NMT system:

- The **script layer is complete** for modern Hangul: all 11,172 syllables, jamo, and romanization.
- The **lexicon is the Korean Basic Dictionary** (70,067 senses, 45,900 headwords) plus a 202-word core list and a 113-phrase book. That is a large open dictionary, not every word in existence.
- The **morphology is table-driven**, not a full morphological analyzer. Common verbs, adjectives, particles, and contractions are covered; uncommon irregulars, compound verbs, or unusually spaced input may be reported as unknown.
- **Unknown forms are surfaced**, not silently invented: the UI/CLI shows the romanization and a Naver link, and the result is marked partial.
- Without Papago, full-sentence English→Korean is limited to simple SVO sentences. Idioms, complex syntax, and figurative language need Papago (or another NMT service).

## Run it

No build step, no runtime dependencies.

```bash
cd korean-translator
npm start
# open http://localhost:8080
```

Or any static file server:

```bash
python3 -m http.server 8080
```

The 10 MB dictionary loads the first time you translate or open the Dictionary tab, not at startup. Serving over HTTP is required (a browser blocks `file://` fetches).

### CLI

```bash
node bin/translator.js "학교에 가요"
# I go to school

node bin/translator.js --words "저는 학생이에요"
# I am a student
# 저는
#   저: I
#   는 (particle: topic)
# ...

node bin/translator.js --json "I ate rice"
cat "감사합니다" | node bin/translator.js
```

### Papago (optional, full sentences)

The API key must not be committed. Create a Papago application in Naver Cloud Platform, then:

```bash
export NAVER_CLIENT_ID="..."
export NAVER_CLIENT_SECRET="..."
npm run papago
# Papago proxy on http://localhost:8787
```

`npm start` proxies `/api/translate` to that port. In the app, tick **Use Papago** to send full sentences there; if the proxy is not running, the app says so and keeps the offline result. The proxy supports `ko ↔ en`, 5,000 characters per call, and uses `POST https://openapi.naver.com/v1/papago/n2mt` with `X-Naver-Client-Id` / `X-Naver-Client-Secret`.

## How it works

- `js/hangul.js` — syllable arithmetic, validation, jamo classification, liaison-aware Revised Romanization, language detection.
- `js/dictionary.js` — loads and indexes the compact dictionary: headwords, verb/adjective stems, English gloss index, search.
- `js/morphology.js` — particle allomorphs by batchim, ending tables, past contraction, irregular/curated stems, `하다` verbs, unknown reporting.
- `js/translate.js` — phrasebook lookup, Korean composition (subject/object/adverb order, tense, copula, adjectives, `want to`), English sentence parsing, and a conjugation table.
- `js/phrases.js` — 113 curated Korean↔English phrases.
- `js/common-words.js` — 202 curated words used for English→Korean and cleaner glosses.
- `js/app.js`, `index.html`, `css/styles.css` — web UI; `bin/translator.js` — CLI sharing the same engine; `server/` — static server and optional Papago proxy.

## Data and licenses

- Dictionary: National Institute of Korean Language, Korean Basic Dictionary (`한국어기초사전`), via the `hac541309/basic_korean_dict` dataset. Data CC BY-SA 3.0; code MIT. Credit the National Institute of Korean Language.
- The compact `data/ko-en.json` keeps headword, pronunciation, part of speech, level, and English gloss (one row per sense). Example sentences were not bundled to keep the file around 10 MB.
- Naver Dictionary is linked per word. No Naver data is stored, scraped, or redistributed.

## Tests

```bash
npm test
```

22 tests include all 11,172 syllables round-tripping, particle batchim forms, past/contraction/irregular parsing, phrasebook directions, Korean→English and English→Korean sentences, CLI behavior, and a check that unknown input is reported rather than guessed.

## Deploy on GitHub Pages

Push `main` to a repository with Pages set to **Deploy from a branch → `main` / `/`**. The site is static; the dictionary is fetched on demand.

## Limitations and notes

- Korean spacing matters: `학교에가요` without spaces is harder to segment than `학교에 가요`.
- English→Korean does not handle progressive/perfect aspect (`is reading`) or complex clauses; use Papago.
- The Papago endpoint/response shape follows Naver's documented NMT API; if Naver changes it, update `PAPAGO_ENDPOINT` or the proxy's response field.
- Progress is not stored (this is a translator, not a study app); nothing is sent anywhere except an optional Papago request when you enable it.

## License

MIT for code. See `LICENSE`. Dictionary data CC BY-SA 3.0; see the attribution above.