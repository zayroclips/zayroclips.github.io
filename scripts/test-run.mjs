#!/usr/bin/env node
/* Runs the whole suite and fails when nothing ran.
   The tests used to be found by npm's glob from the repo root. package.json now
   lives in _data/ so Cloudflare Pages never starts a build of its own, which
   means the glob has to point at ../tests explicitly and a zero-test run must
   be a failure, not a green line. */
import { run } from "node:test";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const testsDir = join(here, "..", "tests");
const files = readdirSync(testsDir)
  .filter((f) => f.endsWith(".test.mjs"))
  .sort()
  .map((f) => join(testsDir, f));

if (files.length === 0) {
  console.error(`No *.test.mjs files in ${testsDir} — refusing to pass with zero tests.`);
  process.exit(1);
}

let ran = 0;
let failed = 0;
for await (const event of run({ files, concurrency: 1 })) {
  const d = event.data || {};
  const isTest = d.details && d.details.type === "test";
  if (!isTest) continue;
  if (event.type === "test:pass") ran++;
  if (event.type === "test:fail") { ran++; failed++; console.error(`FAIL ${d.name}`); }
}

console.log(`ran ${ran} tests, ${failed} failed`);
if (ran === 0) {
  console.error("Zero tests ran — failing.");
  process.exit(1);
}
process.exit(failed ? 1 : 0);
