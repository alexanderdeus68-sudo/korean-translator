// Hangul analysis: every modern Hangul syllable, jamo, and romanization.
//
// Modern Hangul syllables are 11,172 combinations of 19 initials, 21 vowels,
// and 28 finals. This module can decompose any of them, recompose them, and
// reject anything that is not a valid Hangul character. Nothing is stored:
// the composition is arithmetic, so coverage is total by construction.

export const L_COUNT = 19;
export const V_COUNT = 21;
export const T_COUNT = 28;
export const SYLLABLE_BASE = 0xac00;
export const SYLLABLE_COUNT = L_COUNT * V_COUNT * T_COUNT; // 11172

const CHO = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
const JUNG = ["ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅘ", "ㅙ", "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅞ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ"];
const JONG = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

export const INITIALS = CHO;
export const VOWELS = JUNG;
export const FINALS = JONG;

// Revised Romanization (국어의 로마자 표기법). Initial ㅇ is silent; finals
// use their morphophonemic value, so 한국 -> hanguk, not hangug.
const CHO_ROM = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const JUNG_ROM = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
const JONG_ROM = ["", "k", "kk", "k", "n", "n", "n", "t", "l", "l", "l", "l", "l", "l", "l", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];

// When a final consonant is followed by a vowel-initial syllable, Korean
// resounds it as the next syllable's initial. RR writes that allophone with
// a voiced letter (ㄱ -> g, ㄷ -> d, ㅂ -> b), so 한국어 is "hangugeo".
const LIAISON_CHO = { 1: 0, 4: 2, 7: 3, 8: 5, 16: 6, 17: 7, 21: 11 };

export function isSyllable(codePoint) {
  return Number.isInteger(codePoint) && codePoint >= SYLLABLE_BASE && codePoint < SYLLABLE_BASE + SYLLABLE_COUNT;
}

export function decomposeSyllable(char) {
  const code = char.codePointAt(0);
  if (!isSyllable(code)) return null;
  const offset = code - SYLLABLE_BASE;
  const jong = offset % T_COUNT;
  const jung = Math.floor(offset / T_COUNT) % V_COUNT;
  const cho = Math.floor(offset / (T_COUNT * V_COUNT));
  return { cho, jung, jong, char };
}

export function composeSyllable(cho, jung, jong = 0) {
  if (!(cho >= 0 && cho < L_COUNT && jung >= 0 && jung < V_COUNT && jong >= 0 && jong < T_COUNT)) {
    throw new RangeError("invalid Hangul jamo index");
  }
  return String.fromCodePoint(SYLLABLE_BASE + (cho * V_COUNT + jung) * T_COUNT + jong);
}

export function decomposeText(text) {
  const out = [];
  for (const char of String(text)) {
    const code = char.codePointAt(0);
    if (isSyllable(code)) {
      const parts = decomposeSyllable(char);
      out.push({ type: "syllable", char, cho: parts.cho, jung: parts.jung, jong: parts.jong });
    } else if (isJamo(char)) {
      out.push({ type: "jamo", char });
    } else {
      out.push({ type: "other", char });
    }
  }
  return out;
}

export function isJamo(char) {
  const code = char.codePointAt(0);
  // Conjoining jamo (U+1100..U+11FF) and compatibility jamo (U+3131..U+318E).
  return (code >= 0x1100 && code <= 0x11ff) || (code >= 0x3131 && code <= 0x318e);
}

export function isHangulChar(char) {
  return isSyllable(char.codePointAt(0)) || isJamo(char);
}

export function countHangul(text) {
  let syllables = 0;
  let jamo = 0;
  for (const char of String(text)) {
    if (isSyllable(char.codePointAt(0))) syllables += 1;
    else if (isJamo(char)) jamo += 1;
  }
  return { syllables, jamo };
}

export function romanizeSyllable(char) {
  const parts = decomposeSyllable(char);
  if (!parts) return "";
  return CHO_ROM[parts.cho] + JUNG_ROM[parts.jung] + JONG_ROM[parts.jong];
}

// Word-by-word romanization with Korean liaison applied across syllable
// boundaries. Spacing and non-Hangul characters are preserved.
export function romanize(text) {
  const tokens = Array.from(String(text), (char) => {
    const code = char.codePointAt(0);
    if (isSyllable(code)) {
      const parts = decomposeSyllable(char);
      return { type: "syllable", ...parts };
    }
    return { type: "other", char };
  });

  for (let i = 0; i < tokens.length - 1; i += 1) {
    const current = tokens[i];
    const next = tokens[i + 1];
    if (current.type !== "syllable" || next.type !== "syllable") continue;
    if (current.jong === 0 || next.cho !== 11) continue;
    const cho = LIAISON_CHO[current.jong];
    if (cho === undefined) continue;
    current.jong = 0;
    next.cho = cho;
  }

  return tokens
    .map((token) => (token.type === "other" ? token.char : CHO_ROM[token.cho] + JUNG_ROM[token.jung] + JONG_ROM[token.jong]))
    .join("");
}

export function hasHangul(text) {
  return countHangul(text).syllables > 0;
}

export function hangulRatio(text) {
  const value = String(text);
  const letters = Array.from(value).filter((char) => /[A-Za-z0-9\s]/.test(char) || isHangulChar(char)).length;
  if (!letters) return 0;
  return countHangul(value).syllables / letters;
}

export function detectLanguage(text) {
  const value = String(text || "").trim();
  if (!value) return "empty";
  const { syllables } = countHangul(value);
  const latin = (value.match(/[A-Za-z]/g) || []).length;
  if (syllables === 0 && latin === 0) return "other";
  if (syllables > latin) return "ko";
  if (latin > syllables) return "en";
  return "mixed";
}

// Round-trip every syllable. Used by the test suite and by the in-app
// "Hangul lab" to show that the encoder/decoder agree.
export function roundTripAll() {
  const failures = [];
  for (let code = SYLLABLE_BASE; code < SYLLABLE_BASE + SYLLABLE_COUNT; code += 1) {
    const char = String.fromCodePoint(code);
    const parts = decomposeSyllable(char);
    if (!parts || composeSyllable(parts.cho, parts.jung, parts.jong) !== char) {
      failures.push(char);
      if (failures.length > 5) break;
    }
  }
  return { total: SYLLABLE_COUNT, failures };
}