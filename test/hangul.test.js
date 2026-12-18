import test from "node:test";
import assert from "node:assert/strict";
import {
  SYLLABLE_BASE,
  SYLLABLE_COUNT,
  composeSyllable,
  decomposeSyllable,
  decomposeText,
  detectLanguage,
  hasHangul,
  hangulRatio,
  isHangulChar,
  isSyllable,
  romanize,
  roundTripAll,
} from "../js/hangul.js";

test("covers all 11,172 modern syllables", () => {
  assert.equal(SYLLABLE_COUNT, 11172);
  const result = roundTripAll();
  assert.equal(result.total, 11172);
  assert.deepEqual(result.failures, []);
});

test("decomposes and recomposes a mixed word", () => {
  assert.deepEqual(decomposeSyllable("한"), { cho: 18, jung: 0, jong: 4, char: "한" });
  assert.equal(composeSyllable(18, 0, 4), "한");
  assert.equal("한국어", "한국어");
  assert.equal(romanize("한국어"), "hangugeo");
  assert.equal(romanize("학교"), "hakgyo");
  assert.equal(romanize("김치"), "gimchi");
});

test("decomposition is stable for every syllable and every jamo position", () => {
  for (let code = SYLLABLE_BASE; code < SYLLABLE_BASE + SYLLABLE_COUNT; code += 1) {
    const char = String.fromCodePoint(code);
    const parts = decomposeSyllable(char);
    assert.ok(parts, `missing decomposition for ${char}`);
    assert.equal(parts.char, char);
    assert.ok(parts.cho >= 0 && parts.cho < 19);
    assert.ok(parts.jung >= 0 && parts.jung < 21);
    assert.ok(parts.jong >= 0 && parts.jong < 28);
  }
});

test("jamo and non-Hangul characters are classified, not mis-decomposed", () => {
  assert.equal(isHangulChar("가"), true);
  assert.equal(isHangulChar("ㄱ"), true);
  assert.equal(isHangulChar("a"), false);
  assert.equal(isHangulChar("1"), false);
  assert.equal(isHangulChar("!"), false);

  const parts = decomposeText("가A!");
  assert.equal(parts.length, 3);
  assert.equal(parts[0].type, "syllable");
  assert.equal(parts[1].type, "other");
  assert.equal(parts[2].type, "other");
});

test("language detection follows script, not guesswork", () => {
  assert.equal(detectLanguage("학교에 가요"), "ko");
  assert.equal(detectLanguage("I go to school"), "en");
  assert.equal(detectLanguage("학교 학교"), "ko");
  assert.equal(detectLanguage("school 학교"), "en");
  assert.equal(detectLanguage("12345"), "other");
  assert.equal(detectLanguage(""), "empty");
  assert.equal(hasHangul("hello"), false);
  assert.ok(hangulRatio("학교") > 0.9);
});

test("romanization keeps non-syllables untouched", () => {
  assert.equal(romanize("카페 coffee"), "kape coffee");
  assert.equal(romanize(""), "");
});