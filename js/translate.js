// Sentence translation for the directions the dictionary and phrasebook cover.
//
// Korean -> English is compositional: the analyzer splits particles and
// endings, then a small grammar builder orders subject-verb-object and turns
// tense/politeness into English. English -> Korean handles the phrasebook,
// single words, and simple subject-verb-object sentences. Anything else
// returns a partial result with a note instead of inventing a translation.

import { decomposeSyllable, isSyllable, detectLanguage } from "./hangul.js";
import { commonEn } from "./common-words.js";
import { lookupPhrase } from "./phrases.js";

const EN_PAST = {
  went: "go", ate: "eat", saw: "see", came: "come", got: "get", took: "take",
  gave: "give", made: "make", said: "say", knew: "know", thought: "think",
  bought: "buy", sold: "sell", received: "receive", listened: "listen",
  spoke: "speak", learned: "learn", taught: "teach", traveled: "travel",
  walked: "walk", ran: "run", rode: "ride", lived: "live", started: "start",
  ended: "end", found: "find", lost: "lose", helped: "help", rested: "rest",
  waited: "wait", laughed: "laugh", cried: "cry", wrote: "write", had: "have",
  did: "do", was: "be", were: "be", is: "be", are: "be", am: "be",
};

const EN_ING = {
  reading: "read", eating: "eat", going: "go", drinking: "drink", learning: "learn",
  loving: "love", studying: "study", working: "work", playing: "play", seeing: "see",
  meeting: "meet", making: "make", saying: "say", thinking: "think", buying: "buy",
  waiting: "wait", looking: "look", listening: "listen", speaking: "speak",
};

const KO_CONJUGATION = {
  "가다": ["가요", "갔어요"],
  "오다": ["와요", "왔어요"],
  "먹다": ["먹어요", "먹었어요"],
  "마시다": ["마셔요", "마셨어요"],
  "자다": ["자요", "잤어요"],
  "보다": ["봐요", "봤어요"],
  "만나다": ["만나요", "만났어요"],
  "하다": ["해요", "했어요"],
  "공부하다": ["공부해요", "공부했어요"],
  "일하다": ["일해요", "일했어요"],
  "사다": ["사요", "샀어요"],
  "팔다": ["팔아요", "팔았어요"],
  "주다": ["줘요", "줬어요"],
  "받다": ["받아요", "받았어요"],
  "만들다": ["만들어요", "만들었어요"],
  "듣다": ["들어요", "들었어요"],
  "말하다": ["말해요", "말했어요"],
  "생각하다": ["생각해요", "생각했어요"],
  "원하다": ["원해요", "원했어요"],
  "좋아하다": ["좋아해요", "좋아했어요"],
  "싫어하다": ["싫어해요", "싫어했어요"],
  "배우다": ["배워요", "배웠어요"],
  "가르치다": ["가르쳐요", "가르쳤어요"],
  "여행하다": ["여행해요", "여행했어요"],
  "걷다": ["걸어요", "걸었어요"],
  "뛰다": ["뛰어요", "뛰었어요"],
  "타다": ["타요", "탔어요"],
  "내리다": ["내려요", "내렸어요"],
  "열다": ["열어요", "열었어요"],
  "닫다": ["닫아요", "닫았어요"],
  "씻다": ["씻어요", "씻었어요"],
  "입다": ["입어요", "입었어요"],
  "벗다": ["벗어요", "벗었어요"],
  "살다": ["살아요", "살았어요"],
  "시작하다": ["시작해요", "시작했어요"],
  "끝나다": ["끝나요", "끝났어요"],
  "찾다": ["찾아요", "찾았어요"],
  "잃다": ["잃어요", "잃었어요"],
  "돕다": ["도와요", "도왔어요"],
  "기다리다": ["기다려요", "기다렸어요"],
  "웃다": ["웃어요", "웃었어요"],
  "울다": ["울어요", "울었어요"],
  "쓰다": ["써요", "썼어요"],
  "읽다": ["읽어요", "읽었어요"],
  "알다": ["알아", "알았어요"],
  "있다": ["있어요", "있었어요"],
  "없다": ["없어요", "없었어요"],
  "좋다": ["좋아요", "좋았어요"],
  "나쁘다": ["나빠요", "나빴어요"],
  "크다": ["커요", "컸어요"],
  "작다": ["작아요", "작았어요"],
  "많다": ["많아요", "많았어요"],
  "적다": ["적어요", "적었어요"],
  "쉽다": ["쉬워요", "쉬웠어요"],
  "어렵다": ["어려워요", "어려웠어요"],
  "맛있다": ["맛있어요", "맛있었어요"],
  "예쁘다": ["예뻐요", "예뻤어요"],
  "춥다": ["추워요", "추웠어요"],
  "덥다": ["더워요", "더웠어요"],
  "피곤하다": ["피곤해요", "피곤했어요"],
  "바쁘다": ["바빠요", "바빴어요"],
  "조용하다": ["조용해요", "조용했어요"],
  "빠르다": ["빨라요", "빨랐어요"],
  "느리다": ["느려요", "느렸어요"],
  "무섭다": ["무서워요", "무서웠어요"],
  "즐겁다": ["즐거워요", "즐거웠어요"],
  "싶다": ["싶어요", "싶었어요"],
  "비싸다": ["비싸요", "비쌌어요"],
};

const MASS_NOUNS = new Set(["time", "money", "water", "weather", "news", "information", "rice", "coffee", "music", "math"]);

function lastChar(text) {
  return Array.from(text).at(-1) || "";
}

function hasBatchim(text) {
  const char = lastChar(text);
  if (!char || !isSyllable(char.codePointAt(0))) return false;
  return decomposeSyllable(char).jong !== 0;
}

function particle(ko, type) {
  if (!ko) return "";
  const batchim = hasBatchim(ko);
  if (type === "subject") return batchim ? "이" : "가";
  if (type === "object") return batchim ? "을" : "를";
  if (type === "location") return "에";
  if (type === "source") return "에서";
  if (type === "recipient") return "에게";
  return "";
}

function englishNoun(word) {
  return word?.gloss || word?.roman || "";
}

function isPlural(word) {
  const gloss = word?.gloss || "";
  return gloss === "we" || gloss === "they" || ["우리", "그들"].includes(word?.text || "");
}

function englishVerb(gloss, tense) {
  let verb = String(gloss || "").replace(/^to\s+/i, "").trim();
  if (!verb) return "";
  if (verb.startsWith("not ")) {
    const rest = verb.slice(4);
    return tense === "past" ? `didn't ${rest}` : `don't ${rest}`;
  }
  if (verb.includes(" ")) return tense === "past" ? `${verb} (past)` : verb;
  if (tense === "past") {
    return EN_PAST_INVERT[verb] || regularizePast(verb);
  }
  return verb;
}

const EN_PAST_INVERT = {
  went: "go", ate: "eat", saw: "see", came: "come", got: "get", took: "take",
  gave: "give", made: "make", said: "say", knew: "know", thought: "think",
  bought: "buy", sold: "sell", received: "receive", listened: "listen",
  spoke: "speak", learned: "learn", taught: "teach", traveled: "travel",
  walked: "walk", ran: "run", rode: "ride", lived: "live", started: "start",
  ended: "end", found: "find", lost: "lose", helped: "help", rested: "rest",
  waited: "wait", laughed: "laugh", cried: "cry", wrote: "write", had: "have",
  did: "do", was: "be", were: "be", read: "read",
};

function regularizePast(verb) {
  if (verb.endsWith("e")) return `${verb}d`;
  if (/[^aeiou]y$/.test(verb)) return `${verb.slice(0, -1)}ied`;
  return `${verb}ed`;
}

function adverbText(chunk) {
  const noun = englishNoun(chunk.word);
  if (!noun) return null;
  switch (chunk.particle?.particleKey) {
    case "location":
      return `to ${noun}`;
    case "source":
      return `at ${noun}`;
    case "recipient":
      return `to ${noun}`;
    case "possessive":
      return `${noun}'s`;
    case "also":
      return "also";
    case "only":
      return "only";
    case "comparison":
      return `than ${noun}`;
    case "like":
      return `like ${noun}`;
    case "from":
      return `from ${noun}`;
    case "until":
      return `until ${noun}`;
    case "or":
      return `or ${noun}`;
    case "comitative":
    case "comitative-informal":
      return `with ${noun}`;
    case "instrument":
      return `using ${noun}`;
    default:
      return null;
  }
}

function chunkFromToken(token) {
  return {
    raw: token.raw,
    word: token.segments.find((segment) => segment.kind === "word") || null,
    particle: token.segments.find((segment) => segment.kind === "particle") || null,
    ending: token.segments.find((segment) => segment.kind === "ending") || null,
    unknown: token.segments.find((segment) => segment.kind === "unknown") || null,
  };
}

function glossOnly(chunks) {
  return chunks
    .map((chunk) => {
      if (chunk.unknown) return chunk.raw;
      if (!chunk.word) return chunk.raw;
      let text = chunk.word.gloss || chunk.word.roman;
      if (chunk.particle) text += ` (${chunk.particle.gloss})`;
      if (chunk.ending) text += ` (${chunk.ending.gloss})`;
      return text;
    })
    .join(" ");
}

function buildKoreanSentence(chunks) {
  const predicate = [...chunks]
    .reverse()
    .find(
      (chunk) =>
        (chunk.word && ["동사", "형용사", "verb", "adj"].includes(chunk.word.pos)) ||
        chunk.ending?.copula,
    );

  if (!predicate) return { text: glossOnly(chunks), method: "gloss", notes: [] };

  const subject =
    [...chunks].reverse().find(
      (chunk) => chunk.particle?.particleKey === "subject" || chunk.particle?.particleKey === "topic",
    ) ||
    chunks.find((chunk) => chunk.word?.pos === "대명사" && !chunk.particle);

  const object = chunks.find((chunk) => chunk.particle?.particleKey === "object");
  const adverbs = chunks.filter((chunk) => chunk !== predicate && chunk !== subject && chunk !== object && chunk.word);
  const notes = [];

  if (predicate.ending?.copula) {
    const subjectEn = subject ? englishNoun(subject.word) : null;
    const predicateEn = englishNoun(predicate.word);
    const verb = subjectEn ? (isPlural(subject.word) ? "are" : "is") : "";
    return {
      text: subjectEn ? `${subjectEn} ${verb} ${predicateEn}` : `It is ${predicateEn}`,
      method: "copula",
      notes,
    };
  }

  if (predicate.word.pos === "형용사" || predicate.word.pos === "adj") {
    const adjective = predicate.word.gloss;
    if (adjective === "want") {
      const index = chunks.indexOf(predicate);
      const previous = chunks[index - 1];
      if (previous?.word && ["동사", "verb"].includes(previous.word.pos) && previous.ending?.gloss?.includes("and")) {
        return {
          text: `want to ${englishVerb(previous.word.gloss, previous.ending.tense || "present")}`,
          method: "sentence",
          notes: [],
        };
      }
    }
    const subjectEn = subject ? englishNoun(subject.word) : null;
    if (adjective === "many") {
      return {
        text: subjectEn ? (MASS_NOUNS.has(subjectEn) ? `There is a lot of ${subjectEn}` : `There are many ${subjectEn}`) : "There are many",
        method: "adjective",
        notes,
      };
    }
    if (adjective === "few") {
      return {
        text: subjectEn ? (MASS_NOUNS.has(subjectEn) ? `There is a little of ${subjectEn}` : `There are few ${subjectEn}`) : "There are few",
        method: "adjective",
        notes,
      };
    }
    return {
      text: subjectEn ? `${subjectEn} is ${adjective}` : `It is ${adjective}`,
      method: "adjective",
      notes,
    };
  }

  const tense = predicate.ending?.tense || "present";
  const verbEn = englishVerb(predicate.word.gloss, tense);
  const objectEn = object ? englishNoun(object.word) : null;
  const adverbEn = adverbs.map(adverbText).filter(Boolean);
  const subjectEn = subject ? englishNoun(subject.word) : null;

  if (!subjectEn) notes.push("Korean left the subject out; add I/you if it matters.");

  const pieces = [subjectEn, verbEn, objectEn, ...adverbEn].filter(Boolean);
  return { text: pieces.join(" "), method: subjectEn ? "sentence" : "sentence (no subject)", notes };
}

function translateKorean(text, context) {
  const phrase = lookupPhrase(text, "ko");
  const { tokens, unknown } = context.analyzer.analyzeSentence(text);
  const words = tokens.map((token) => ({
    korean: token.raw,
    status: token.status,
    segments: token.segments.map((segment) => ({ ...segment })),
  }));

  if (phrase) {
    return { translation: phrase, method: "phrase", words, notes: [] };
  }

  if (unknown.length) {
    return {
      translation: null,
      method: "partial",
      words,
      notes: [`Not in the offline dictionary: ${unknown.map((item) => item.raw).join(", ")}`],
    };
  }

  const chunks = tokens.map(chunkFromToken);
  const built = buildKoreanSentence(chunks);
  return { translation: built.text, method: built.method, words, notes: built.notes };
}

function conjugateKo(lemma, tense) {
  const row = KO_CONJUGATION[lemma];
  if (row) return { text: row[tense === "past" ? 1 : 0], rough: false };
  const stem = String(lemma || "").replace(/다$/, "");
  return { text: `${stem}${tense === "past" ? "었어요" : "어요"}`, rough: true };
}

function buildEnglishSentence(words, context) {
  const subjectMap = { i: "저", me: "저", you: "너", we: "우리", they: "그들", he: "그", she: "그녀" };

  let index = 0;
  let subject = null;
  if (subjectMap[words[0]]) {
    subject = subjectMap[words[0]];
    index = 1;
  } else if (words[0] === "my" && words[1]) {
    const owner = commonEn(words[1]);
    if (owner && owner.pos === "noun") {
      subject = owner.ko;
      index = 2;
    }
  } else if (["this", "that", "it"].includes(words[0])) {
    subject = words[0] === "this" ? "이것" : "그것";
    index = 1;
  }

  // Existential: "There are many people" -> 사람이 많아요.
  if (words[0] === "there" && (words[1] === "are" || words[1] === "is")) {
    let cursor = 2;
    const maybeAdjective = commonEn(words[cursor]);
    if (maybeAdjective && (maybeAdjective.pos === "adj" || maybeAdjective.pos === "adjective")) {
      const noun = commonEn(words[cursor + 1]);
      const row = KO_CONJUGATION[maybeAdjective.ko];
      if (noun && (noun.pos === "noun" || noun.pos === "pronoun") && row) {
        return {
          translation: `${noun.ko}${particle(noun.ko, "subject")} ${row[0]}`,
          method: "sentence",
          words: englishWordRows(words),
          notes: [],
        };
      }
    }
  }

  let verbIndex = -1;
  let verbLemma = null;
  let tense = "present";
  let verbIsAdjective = false;

  for (let i = index; i < words.length; i += 1) {
    const word = words[i];
    if (["is", "are", "was", "were", "am"].includes(word)) continue;
    const direct = commonEn(word);
    if (direct && (direct.pos === "verb" || direct.pos === "adj")) {
      verbIndex = i;
      verbLemma = direct.ko;
      verbIsAdjective = direct.pos === "adj";
      break;
    }
    if (EN_PAST[word]) {
      const base = commonEn(EN_PAST[word]);
      if (base && (base.pos === "verb" || base.pos === "adj")) {
        verbIndex = i;
        verbLemma = base.ko;
        verbIsAdjective = base.pos === "adj";
        tense = "past";
        break;
      }
    }
    if (EN_ING[word]) {
      const base = commonEn(EN_ING[word]);
      if (base && (base.pos === "verb" || base.pos === "adj")) {
        verbIndex = i;
        verbLemma = base.ko;
        verbIsAdjective = base.pos === "adj";
        break;
      }
    }
  }

  if (verbIndex === -1) return null;

  let object = null;
  let destination = null;
  let origin = null;
  let recipient = null;

  for (let i = verbIndex + 1; i < words.length; i += 1) {
    const word = words[i];
    if (["a", "an", "the"].includes(word)) continue;
    if (word === "to" || word === "into") {
      destination = commonEn(words[i + 1])?.ko || null;
      i += 1;
      continue;
    }
    if (word === "from") {
      origin = commonEn(words[i + 1])?.ko || null;
      i += 1;
      continue;
    }
    if (word === "for") {
      recipient = commonEn(words[i + 1])?.ko || null;
      i += 1;
      continue;
    }
    const entry = commonEn(word);
    if (entry && (entry.pos === "noun" || entry.pos === "pronoun")) object = object ? `${object} ${entry.ko}` : entry.ko;
  }

  const conjugated = conjugateKo(verbLemma, tense);
  const parts = [];
  const subjectForm = subject === "저" ? "제" : subject;
  if (subject) parts.push(subjectForm + particle(subjectForm, "subject"));
  if (destination) parts.push(destination + particle(destination, "location"));
  if (origin) parts.push(origin + particle(origin, "source"));
  if (recipient) parts.push(recipient + particle(recipient, "recipient"));
  if (object) parts.push(object + particle(object, "object"));
  parts.push(verbIsAdjective && words.includes("too") ? `너무 ${conjugated.text}` : conjugated.text);

  return {
    translation: parts.join(" "),
    method: conjugated.rough ? "sentence (rough)" : "sentence",
    words: englishWordRows(words),
    notes: conjugated.rough ? ["No conjugation rule for this verb yet; the form is a placeholder."] : [],
  };
}

function englishWordRows(words) {
  return words.map((word) => {
    const direct =
      commonEn(word) ||
      (EN_PAST[word] && commonEn(EN_PAST[word])) ||
      (EN_ING[word] && commonEn(EN_ING[word]));
    if (!direct) {
      return {
        korean: word,
        status: "unknown",
        segments: [{ kind: "unknown", text: word, roman: "", gloss: "not in the offline word list" }],
      };
    }
    return {
      korean: word,
      status: "ok",
      segments: [{ kind: "word", text: word, gloss: direct.ko, roman: "", pos: direct.pos }],
    };
  });
}

function translateEnglish(text, context) {
  const phrase = lookupPhrase(text, "en");
  if (phrase) {
    return { translation: phrase, method: "phrase", words: [], notes: [] };
  }

  const cleaned = text
    .trim()
    .replace(/[?.,!]/g, "")
    .toLowerCase();
  const words = cleaned.split(/\s+/).filter(Boolean);

  if (words.length === 1) {
    const found = commonEn(words[0]);
    if (found) return { translation: found.ko, method: "word", words: [], notes: [] };
    return {
      translation: null,
      method: "unknown",
      words: [],
      notes: [`"${words[0]}" is not in the offline English word list. Connect Papago for full sentences.`],
    };
  }

  const built = buildEnglishSentence(words, context);
  if (built) return built;

  const mapped = words.map((word) => {
    const direct = commonEn(word);
    if (direct) return direct.ko;
    if (EN_PAST[word]) return commonEn(EN_PAST[word])?.ko || null;
    if (EN_ING[word]) return commonEn(EN_ING[word])?.ko || null;
    return null;
  });
  const missing = words.filter((word, index) => !mapped[index]);

  return {
    translation: null,
    method: "partial",
    words: [],
    notes: [
      missing.length
        ? `Not enough offline vocabulary for a full sentence: ${missing.join(", ")}. Connect Papago for full sentences.`
        : "This sentence needs more grammar than the offline engine handles; connect Papago for full sentences.",
    ],
  };
}

export function createTranslator(dictionary, analyzer) {
  function translate(input) {
    const text = String(input || "").trim();
    if (!text) {
      return {
        text,
        translation: "",
        from: "empty",
        to: "empty",
        method: "empty",
        words: [],
        notes: ["Enter Korean or English to translate."],
      };
    }

    const language = detectLanguage(text);
    if (language === "ko") {
      const result = translateKorean(text, { analyzer, dictionary });
      return { text, from: "ko", to: "en", ...result };
    }
    if (language === "en") {
      const result = translateEnglish(text, { analyzer, dictionary });
      return { text, from: "en", to: "ko", ...result };
    }
    return {
      text,
      translation: "",
      from: "other",
      to: "other",
      method: "unsupported",
      words: [],
      notes: ["Write Korean or English, one language at a time."],
    };
  }

  return { translate };
}