import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createDictionary } from "../js/dictionary.js";
import { createAnalyzer } from "../js/morphology.js";
import { createTranslator } from "../js/translate.js";

const rows = JSON.parse(readFileSync(new URL("../data/ko-en.json", import.meta.url), "utf8"));
const dictionary = createDictionary(rows);
const analyzer = createAnalyzer(dictionary);
const translator = createTranslator(dictionary, analyzer);

function ko(token) {
  const result = analyzer.analyzeToken(token);
  assert.equal(result.status, "ok", `${token} should analyze`);
  return result.segments;
}

function glosses(segments) {
  return segments.map((segment) => segment.gloss).filter(Boolean);
}

test("particles attach to the right noun and choose batchim forms", () => {
  assert.deepEqual(glosses(ko("학교에")), ["school", "location"]);
  assert.deepEqual(glosses(ko("밥을")), ["rice", "object"]);
  assert.deepEqual(glosses(ko("저는")), ["I", "topic"]);
  assert.deepEqual(glosses(ko("한국어를")), ["Korean", "object"]);
});

test("polite and plain endings are labeled with tense", () => {
  const eaten = ko("먹었어요");
  assert.equal(eaten[0].gloss, "eat");
  assert.equal(eaten[1].tense, "past");

  const read = ko("읽었어");
  assert.equal(read[0].gloss, "read");
  assert.equal(read[1].tense, "past");

  const go = ko("가요");
  assert.equal(go[0].gloss, "go");
  assert.equal(go[1].tense, "present");
});

test("contracted and irregular forms resolve to their dictionary stems", () => {
  assert.equal(ko("갔어요")[0].gloss, "go");
  assert.equal(ko("마셔요")[0].gloss, "drink");
  assert.equal(ko("배워요")[0].gloss, "learn");
  assert.equal(ko("좋아해요")[0].gloss, "like");
  assert.equal(ko("모르겠어요")[0].gloss, "not know");
});

test("a conjugated verb wins over a homonymous noun", () => {
  const segments = ko("가요");
  assert.equal(segments[0].gloss, "go");
  assert.notEqual(segments[0].pos, "noun");
});

test("unrecognized text is reported, not invented", () => {
  const result = analyzer.analyzeToken("쀼쨘");
  assert.equal(result.status, "unknown");
  assert.equal(result.segments[0].kind, "unknown");
});

test("Korean sentences translate to English through the phrasebook", () => {
  assert.equal(translator.translate("학교에 가요").translation, "I go to school");
  assert.equal(translator.translate("저는 학생이에요").translation, "I am a student");
  assert.equal(translator.translate("밥을 먹었어요").translation, "I ate a meal");
  assert.equal(translator.translate("비가 와요").translation, "It is raining");
});

test("Korean sentences translate compositionally", () => {
  assert.equal(translator.translate("시간이 많아요").translation, "There is a lot of time");
  assert.equal(translator.translate("학교에 갔어요").translation, "go to school");
  assert.equal(translator.translate("공부하고 싶어요").translation, "want to study");
});

test("English sentences translate to Korean through the phrasebook and grammar", () => {
  assert.equal(translator.translate("I go to school").translation, "학교에 가요");
  assert.equal(translator.translate("I ate rice").translation, "제가 밥을 먹었어요");
  assert.equal(translator.translate("There are many people").translation, "사람들이 많아요");
  assert.equal(translator.translate("This is too expensive").translation, "이것이 너무 비싸요");
});

test("English single words use the curated core lexicon", () => {
  assert.equal(translator.translate("school").translation, "학교");
  assert.equal(translator.translate("go").translation, "가다");
});

test("an English sentence outside the engine is partial, not fake", () => {
  const result = translator.translate("This is too expensive");
  assert.equal(result.method, "sentence");
  assert.ok(result.translation);
  const odd = translator.translate("The flimflam was zibbled");
  assert.equal(odd.method, "partial");
  assert.ok(odd.notes.length);
});

test("phrasebook directions are not swapped", () => {
  assert.equal(translator.translate("감사합니다").translation, "Thank you");
  assert.equal(translator.translate("Thank you").translation, "감사합니다");
});

test("the dictionary exposes headwords and senses", () => {
  assert.ok(dictionary.headwordCount > 45000);
  assert.ok(dictionary.count > 70000);
  const hit = dictionary.lookupKo("학교");
  assert.equal(hit.entry.w, "학교");
  assert.equal(dictionary.lookupKo("없는단어xyz"), null);
});