// Korean morphology for the words a learner actually meets.
//
// Korean writes one eojeol per space, but an eojeol is usually a stem plus
// grammatical material: 학 + 에, 먹 + 었 + 어요. This module splits that
// material, looks the stem up in the 45,900-headword dictionary, and labels
// the result. It is a table-driven analyzer, not a full morphological
// generator: irregulars are handled for common verbs/adjectives, and an
// unrecognized form is reported as unknown instead of being guessed.

import { decomposeSyllable, isSyllable, romanize } from "./hangul.js";
import { commonKo, commonVerbStem } from "./common-words.js";

const GRAMMATICAL_POS = new Set(["어미", "접사", "품사 없음"]);

const PARTICLES = [
  { key: "subject", label: "subject", withBatchim: "이", withVowel: "가", note: "subject marker" },
  { key: "topic", label: "topic", withBatchim: "은", withVowel: "는", note: "topic marker" },
  { key: "object", label: "object", withBatchim: "을", withVowel: "를", note: "object marker" },
  { key: "possessive", label: "possessive", withBatchim: "의", withVowel: "의", note: "possessive" },
  { key: "location", label: "location", withBatchim: "에", withVowel: "에", note: "location or time" },
  { key: "source", label: "source", withBatchim: "에서", withVowel: "에서", note: "location or source of an action" },
  { key: "dative", label: "recipient", withBatchim: "에게", withVowel: "에게", note: "recipient; 한테 is informal" },
  { key: "honorific-subject", label: "honorific subject", withBatchim: "께서", withVowel: "께서", note: "honorific subject" },
  { key: "comitative", label: "and/with", withBatchim: "과", withVowel: "와", note: "and, with" },
  { key: "instrument", label: "instrument/means", withBatchim: "으로", withVowel: "로", note: "by means of, direction" },
  { key: "also", label: "also", withBatchim: "도", withVowel: "도", note: "also" },
  { key: "only", label: "only", withBatchim: "만", withVowel: "만", note: "only" },
  { key: "from", label: "from", withBatchim: "부터", withVowel: "부터", note: "from (time/place)" },
  { key: "until", label: "until", withBatchim: "까지", withVowel: "까지", note: "until" },
  { key: "comparison", label: "than", withBatchim: "보다", withVowel: "보다", note: "comparison" },
  { key: "like", label: "like", withBatchim: "처럼", withVowel: "처럼", note: "like, as" },
  { key: "about", label: "about", withBatchim: "쯤", withVowel: "쯤", note: "approximately" },
  { key: "exclusive", label: "only (with negative)", withBatchim: "밖에", withVowel: "밖에", note: "only, typically with a negative" },
  { key: "or", label: "or", withBatchim: "이나", withVowel: "나", note: "or" },
  { key: "comitative-informal", label: "with", withBatchim: "하고", withVowel: "랑", note: "with, informal" },
  { key: "quote", label: "quoted", withBatchim: "이라고", withVowel: "라는", note: "quotation" },
  { key: "vocative", label: "vocative", withBatchim: "아", withVowel: "야", note: "calling someone" },
].sort((a, b) => Math.max(b.withBatchim.length, b.withVowel.length) - Math.max(a.withBatchim.length, a.withVowel.length));

const ENDINGS = [
  { surface: "습니다", gloss: "formal polite statement", tense: "present", politeness: "formal" },
  { surface: "합니다", gloss: "formal polite statement (하다)", tense: "present", politeness: "formal" },
  { surface: "됩니다", gloss: "formal polite state/future", tense: "present", politeness: "formal" },
  { surface: "입니까", gloss: "formal polite question", tense: "present", politeness: "formal", question: true },
  { surface: "습니까", gloss: "formal polite question", tense: "present", politeness: "formal", question: true },
  { surface: "이에요", gloss: "copula (polite)", copula: true, politeness: "polite" },
  { surface: "입니다", gloss: "copula (formal)", copula: true, politeness: "formal" },
  { surface: "예요", gloss: "copula (polite, vowel-final)", copula: true, politeness: "polite" },
  { surface: "었어요", gloss: "past, informal polite", tense: "past", politeness: "polite" },
  { surface: "았어요", gloss: "past, informal polite", tense: "past", politeness: "polite" },
  { surface: "였어요", gloss: "past, informal polite", tense: "past", politeness: "polite" },
  { surface: "었어", gloss: "past, plain", tense: "past" },
  { surface: "았어", gloss: "past, plain", tense: "past" },
  { surface: "였어", gloss: "past, plain", tense: "past" },
  { surface: "겠어요", gloss: "future/polite", tense: "future", politeness: "polite" },
  { surface: "겠어", gloss: "future/past, plain", tense: "future" },
  { surface: "겠습니다", gloss: "future, formal polite", tense: "future", politeness: "formal" },
  { surface: "어요", gloss: "present, informal polite", tense: "present", politeness: "polite" },
  { surface: "아요", gloss: "present, informal polite", tense: "present", politeness: "polite" },
  { surface: "했어요", gloss: "past, informal polite (하다)", tense: "past", politeness: "polite" },
  { surface: "해요", gloss: "present, informal polite (하다)", tense: "present", politeness: "polite" },
  { surface: "봐요", gloss: "present, informal polite (보다)", tense: "present", politeness: "polite" },
  { surface: "지요", gloss: "present, confirming (polite)", tense: "present", politeness: "polite" },
  { surface: "네요", gloss: "present, noticing (polite)", tense: "present", politeness: "polite" },
  { surface: "세요", gloss: "polite request or imperative", tense: "present", politeness: "polite", imperative: true },
  { surface: "해", gloss: "present, plain (하다)", tense: "present" },
  { surface: "요", gloss: "present, informal polite", tense: "present", politeness: "polite" },
  { surface: "어", gloss: "present, plain", tense: "present" },
  { surface: "아", gloss: "present, plain", tense: "present" },
  { surface: "았", gloss: "past", tense: "past" },
  { surface: "었", gloss: "past", tense: "past" },
  { surface: "였", gloss: "past", tense: "past" },
  { surface: "겠", gloss: "future or guess", tense: "future" },
  { surface: "을래", gloss: "want to", tense: "future" },
  { surface: "으러", gloss: "to (direction)", tense: "present" },
  { surface: "러", gloss: "to (direction)", tense: "present" },
  { surface: "고", gloss: "and, while", tense: "present" },
  { surface: "서", gloss: "so, because, or in order to", tense: "present" },
  { surface: "면", gloss: "if", tense: "present" },
  { surface: "니", gloss: "because, or a question ending", tense: "present" },
  { surface: "까", gloss: "question", tense: "present", question: true },
  { surface: "자", gloss: "let's", tense: "present", hortative: true },
  { surface: "지", gloss: "plain statement or negative continuation", tense: "present" },
  { surface: "다", gloss: "plain statement", tense: "present" },
  { surface: "는", gloss: "adnominal present", adnominal: true },
  { surface: "은", gloss: "adnominal present", adnominal: true },
  { surface: "던", gloss: "adnominal past", adnominal: true, tense: "past" },
].sort((a, b) => b.surface.length - a.surface.length);

// Surface stems that differ from the dictionary stem because of past-tense
// contraction: 갔어요 is 가 + 았 + 어요, not a verb spelled 갔.
const CONTRACTED_STEMS = {
  갔: "가",
  왔: "오",
  줬: "주",
  봤: "보",
  됐: "되",
  컸: "크",
  뻤: "쁘",
  얏: "야",
  쟀: "자",
  와: "오",
  마셔: "마시",
  배워: "배우",
  봐: "보",
  줘: "주",
  돼: "되",
  써: "쓰",
};

// Regular-irregular stems, common enough to be worth a table.
const IRREGULAR_STEMS = {
  들: "듣",
  물: "묻",
  실: "싣",
  추: "춥",
  쉬: "쉽",
  몰라: "모르",
  골라: "고르",
  눌러: "누르",
  아름다: "아름답",
};

function hasBatchim(text) {
  if (!text) return false;
  const chars = Array.from(text);
  const last = chars[chars.length - 1];
  if (!isSyllable(last.codePointAt(0))) return false;
  return decomposeSyllable(last).jong !== 0;
}

function particleSurface(particle, base) {
  const batchim = hasBatchim(base);
  return batchim ? particle.withBatchim : particle.withVowel;
}

function isVerbLike(pos) {
  return pos === "동사" || pos === "형용사" || pos === "verb" || pos === "adj";
}

function makeWord({ entry, common, stem = false, contracted = false, irregular = false }) {
  const gloss = common?.en || entry?.en || "";
  const pos = common?.pos || entry?.pos || "";
  return {
    kind: "word",
    text: entry?.w || common?.ko || "",
    pos,
    gloss,
    roman: romanize(entry?.w || common?.ko || ""),
    source: common ? "common" : "dictionary",
    stem,
    contracted,
    irregular,
  };
}

function verbEntry(dict, form) {
  const fromStem = dict.byStem.get(form)?.find((entry) => isVerbLike(entry.pos));
  if (fromStem) return fromStem;
  const hit = dict.lookupKo(form);
  return hit && isVerbLike(hit.entry.pos) ? hit.entry : null;
}

const POS_ALIASES = {
  noun: ["명사"],
  verb: ["동사"],
  adj: ["형용사"],
  pronoun: ["대명사"],
};

function samePos(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  return (POS_ALIASES[a] || []).includes(b) || (POS_ALIASES[b] || []).includes(a);
}

function resolveWord(token, dict) {
  const common = commonKo(token);
  const stemVerb = commonVerbStem(token);
  const hit = dict.lookupKo(token);
  const entry = hit?.entry || null;

  // A curated verb stem should beat an obscure homonym noun (가 = go, not
  // "the perimeter of a place").
  if (stemVerb && (!entry || !isVerbLike(entry.pos))) {
    return {
      entry: dict.lookupKo(stemVerb.ko)?.entry || null,
      common: stemVerb,
      gloss: stemVerb.en,
      pos: "verb",
      source: "common",
    };
  }

  if (common && (!entry || samePos(common.pos, entry.pos))) {
    return { entry: null, common, gloss: common.en, pos: common.pos, source: "common" };
  }
  if (entry) return { entry, common: null, gloss: entry.en, pos: entry.pos, source: "dictionary" };
  if (common) return { entry: null, common, gloss: common.en, pos: common.pos, source: "common" };
  return null;
}

function withCommon(entry, flags = {}) {
  return { entry, common: commonKo(entry.w), ...flags };
}

function resolveStem(stem, dict) {
  const curated = commonVerbStem(stem);
  if (curated) {
    const found = dict.lookupKo(curated.ko)?.entry;
    const entry = found && isVerbLike(found.pos) ? found : { w: curated.ko, pos: curated.pos, en: curated.en };
    if (isVerbLike(entry.pos) || curated.pos === "adj") {
      return withCommon(entry, { stem: true, common: curated });
    }
  }

  const direct = verbEntry(dict, stem);
  if (direct) return withCommon(direct, { stem: true });

  // 하다 verbs are filed under the full lemma (공부하다), but a sentence
  // gives us 공부하, 공부, or 좋아.
  if (!Object.hasOwn(CONTRACTED_STEMS, stem) && !Object.hasOwn(IRREGULAR_STEMS, stem)) {
    for (const suffix of ["하", "하다"]) {
      const hit = verbEntry(dict, `${stem}${suffix}`);
      if (hit) return withCommon(hit, { stem: true });
    }
  }

  if (Object.hasOwn(CONTRACTED_STEMS, stem)) {
    const hit = verbEntry(dict, CONTRACTED_STEMS[stem]);
    if (hit) return withCommon(hit, { stem: true, contracted: true });
  }
  if (Object.hasOwn(IRREGULAR_STEMS, stem)) {
    const hit = verbEntry(dict, IRREGULAR_STEMS[stem]);
    if (hit) return withCommon(hit, { stem: true, irregular: true });
  }
  return null;
}

function stripPunctuation(token) {
  const match = token.match(/^(.*?)([.!?…]+)?$/u);
  return { text: match[1] || "", punct: match[2] || "" };
}

export function createAnalyzer(dictionary) {
  function findVerbEnding(text, dict) {
    for (const ending of ENDINGS) {
      if (ending.copula || ending.adnominal) continue;
      if (!text.endsWith(ending.surface) || text.length <= ending.surface.length) continue;
      const stem = text.slice(0, -ending.surface.length);
      const resolved = resolveStem(stem, dict);
      if (!resolved) continue;
      return [
        makeWord(resolved),
        {
          kind: "ending",
          text: ending.surface,
          gloss: ending.gloss,
          tense: ending.tense || "present",
          politeness: ending.politeness || "plain",
          question: Boolean(ending.question),
          imperative: Boolean(ending.imperative),
          hortative: Boolean(ending.hortative),
        },
      ];
    }
    return null;
  }

  function analyzeToken(rawToken, dict = dictionary) {
    const { text, punct } = stripPunctuation(rawToken);
    if (!text) {
      return { text: rawToken, punct, segments: [], status: "empty" };
    }

    const direct = resolveWord(text, dict);
    const verbal = findVerbEnding(text, dict);

    // A conjugated verb wins over a homonymous noun (가요 = go, not the
    // noun "singing").
    if (verbal && (!direct || !isVerbLike(direct.pos))) {
      return { text: rawToken, punct, status: "ok", segments: verbal };
    }
    if (direct) {
      return {
        text: rawToken,
        punct,
        status: "ok",
        segments: [{ ...makeWord(direct), text }],
      };
    }
    if (verbal) {
      return { text: rawToken, punct, status: "ok", segments: verbal };
    }

    // Copulas attach to nouns.
    for (const ending of ENDINGS) {
      if (!ending.copula) continue;
      if (!text.endsWith(ending.surface) || text.length <= ending.surface.length) continue;
      let stem = text.slice(0, -ending.surface.length);
      // 책이예요 = 책 + 이 + 예요.
      if (ending.surface === "예요" && stem.endsWith("이")) {
        const withoutIi = stem.slice(0, -1);
        if (dict.lookupKo(withoutIi)) stem = withoutIi;
      }
      const base = resolveWord(stem, dict);
      if (!base || isVerbLike(base.pos)) continue;
      return {
        text: rawToken,
        punct,
        status: "ok",
        segments: [
          makeWord(base),
          {
            kind: "ending",
            text: ending.surface,
            gloss: ending.gloss,
            tense: "present",
            politeness: ending.politeness || "polite",
            copula: true,
          },
        ],
      };
    }

    // Then particles.
    for (const particle of PARTICLES) {
      const surfaces = particle.withBatchim === particle.withVowel
        ? [particle.withBatchim]
        : [particle.withBatchim, particle.withVowel];
      for (const surface of surfaces) {
        if (text.length <= surface.length || !text.endsWith(surface)) continue;
        const base = text.slice(0, -surface.length);
        const wantsBatchim = particle.withBatchim === particle.withVowel ? null : surface === particle.withBatchim;
        if (wantsBatchim !== null && hasBatchim(base) !== wantsBatchim) continue;
        const resolved = resolveWord(base, dict);
        if (!resolved) continue;
        return {
          text: rawToken,
          punct,
          status: "ok",
          segments: [
            makeWord(resolved),
            {
              kind: "particle",
              text: surface,
              gloss: particle.label,
              note: particle.note,
              particleKey: particle.key,
            },
          ],
        };
      }
    }

    return {
      text: rawToken,
      punct,
      status: "unknown",
      segments: [
        {
          kind: "unknown",
          text,
          roman: romanize(text),
          gloss: "not found in the offline dictionary",
        },
      ],
    };
  }

  function analyzeSentence(sentence, dict = dictionary) {
    const tokens = String(sentence || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((raw, index) => ({ index, raw, ...analyzeToken(raw, dict) }));
    const unknown = tokens.filter((token) => token.status === "unknown");
    return { tokens, unknown, text: sentence };
  }

  return { analyzeToken, analyzeSentence, particles: PARTICLES, endings: ENDINGS };
}