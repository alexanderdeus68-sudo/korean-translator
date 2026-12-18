import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../bin/translator.js", import.meta.url));

test("CLI translates a Korean sentence", () => {
  const result = spawnSync(process.execPath, [cli, "학교에 가요"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /I go to school/);
});

test("CLI prints a word breakdown", () => {
  const result = spawnSync(process.execPath, [cli, "--words", "저는 학생이에요"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /I am a student/);
  assert.match(result.stdout, /학생/);
});

test("CLI reads stdin and prints JSON", () => {
  const result = spawnSync(process.execPath, [cli, "--json"], { input: "감사합니다", encoding: "utf8" });
  assert.equal(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.translation, "Thank you");
  assert.equal(parsed.from, "ko");
});

test("CLI refuses empty input", () => {
  const result = spawnSync(process.execPath, [cli], { input: "   ", encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /No input/);
});