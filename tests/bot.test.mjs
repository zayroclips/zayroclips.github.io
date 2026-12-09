/* The assistant must answer every supported language and route each question
   to the right topic. Questions live in tests/bot-questions.json. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

await import("../bot/kb.js");
await import("../bot/engine.js");

const KB = globalThis.ZAYRO_BOT_KB;
const ENG = globalThis.ZAYRO_BOT_ENGINE;
const QUESTIONS = JSON.parse(readFileSync(new URL("./bot-questions.json", import.meta.url), "utf8"));

test("every language has UI strings and every answer", () => {
  assert.equal(ENG.LANGS.length, 11);
  for (const lang of ENG.LANGS) {
    assert.ok(KB.UI[lang], `UI strings missing for ${lang}`);
    assert.ok(KB.UI[lang].chips.length >= 3, `chips missing for ${lang}`);
    for (const entry of KB.KB) {
      assert.ok(entry.a[lang] && entry.a[lang].length > 30, `answer ${entry.id} missing for ${lang}`);
    }
    assert.ok(KB.UNKNOWN[lang], `fallback missing for ${lang}`);
  }
});

test("every question routes to its topic", () => {
  let checked = 0;
  for (const lang of ENG.LANGS) {
    assert.ok(QUESTIONS[lang], `no questions for ${lang}`);
    for (const [question, expected] of QUESTIONS[lang]) {
      const got = ENG.answer(question, lang);
      assert.equal(got.id, expected, `${lang}: "${question}" went to ${got.id}, expected ${expected}`);
      assert.ok(got.text && got.text.length > 20, `${lang}: "${question}" gave a short answer`);
      assert.ok(!/undefined/i.test(got.text), `${lang}: "${question}" answer has undefined in it`);
      checked++;
    }
  }
  assert.ok(checked >= 110, `only ${checked} questions checked`);
});

test("guide numbers point at the real video", () => {
  assert.match(ENG.answer("GTA guide 13", "en").text, /3NB72BExaoQ/);
  assert.match(ENG.answer("fortnite guide 2", "en").text, /Le6mEr5aZBE/);
  assert.match(ENG.answer("دليل GTA 6 رقم 7", "ar").text, /gpMgOVJZsqo/);
});

test("off-topic questions are refused politely in every language", () => {
  for (const lang of ENG.LANGS) {
    const res = ENG.answer("best pizza recipe with cheese and tomato", lang);
    assert.equal(res.id, "offtopic", `${lang} answered an off-topic question`);
  }
});
