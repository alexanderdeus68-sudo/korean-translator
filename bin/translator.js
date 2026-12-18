#!/usr/bin/env node
// Command-line translator using the same engine as the web app.
//
//   node bin/translator.js "학교에 가요"
//   node bin/translator.js --words "저는 학생이에요"
//   node bin/translator.js --json "I go to school"
//   echo "감사합니다" | node bin/translator.js

import { readFileSync } from "node:fs";
import { createDictionary } from "../js/dictionary.js";
import { createAnalyzer } from "../js/morphology.js";
import { createTranslator } from "../js/translate.js";

const args = process.argv.slice(2);
const options = new Set(args.filter((arg) => arg.startsWith("--")));
const text = args.filter((arg) => !arg.startsWith("--")).join(" ");

if (options.has("--help") || options.has("-h") || (!text && process.stdin.isTTY)) {
  console.log(`Usage: node bin/translator.js [options] "<text>"

Options:
  --words   Print the word-by-word breakdown
  --json    Print the full result as JSON
  -h, --help Show this message

Reads stdin when no text is argument.`);
  process.exit(0);
}

const input = text || (process.stdin.isTTY ? "" : readFileSync(0, "utf8").trim());
if (!input) {
  console.error("No input. Pass text as an argument or pipe it in.");
  process.exit(1);
}

const rows = JSON.parse(readFileSync(new URL("../data/ko-en.json", import.meta.url), "utf8"));
const dictionary = createDictionary(rows);
const analyzer = createAnalyzer(dictionary);
const translator = createTranslator(dictionary, analyzer);
const result = translator.translate(input);

if (options.has("--json")) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(result.translation || "(no translation)");

  if (options.has("--words")) {
    if (result.words?.length) {
      for (const token of result.words) {
        console.log(`\n${token.korean}`);
        for (const segment of token.segments) {
          if (segment.kind === "word") {
            console.log(`  ${segment.text}: ${segment.gloss || segment.roman}`);
          } else if (segment.kind === "particle") {
            console.log(`  ${segment.text} (particle: ${segment.gloss})`);
          } else if (segment.kind === "ending") {
            const tense = segment.tense ? `, ${segment.tense}` : "";
            console.log(`  ${segment.text} (ending: ${segment.gloss}${tense})`);
          } else {
            console.log(`  ${segment.text}: ${segment.gloss} (romanized: ${segment.roman})`);
          }
        }
      }
    } else {
      console.log("\n(No word breakdown: curated phrase or single-word lookup.)");
    }
  }

  for (const note of result.notes || []) console.log(`note: ${note}`);
}