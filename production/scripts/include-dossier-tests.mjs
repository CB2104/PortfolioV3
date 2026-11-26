// One-time migration: append the exact Dossier tests to the existing legacy command.
// Run from production/ with node scripts/include-dossier-tests.mjs.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const path = "package.json";
const tests = [
  "src/content/dossier-records.test.mjs",
  "src/features/home/engineering-lab/interface-anatomy.test.mjs",
  "src/features/home/engineering-lab/system-architecture.test.mjs",
  "src/features/home/engineering-lab/connected-systems.test.mjs",
  "src/features/home/engineering-lab/quality-gates.test.mjs",
];
const raw = readFileSync(path, "utf8");
const pkg = JSON.parse(raw);
const legacy = pkg.scripts?.["test:legacy"];
if (typeof legacy !== "string" || !/^node\s+--test(?:\s+src\/[\w./-]+\.test\.mjs)+\s*$/.test(legacy)) {
  throw new Error("Unexpected test:legacy command. Update manually; package.json was not changed.");
}
for (const test of tests) if (!existsSync(test)) throw new Error(`Missing test: ${test}; package.json was not changed.`);
const missing = tests.filter(test => !legacy.trim().split(/\s+/).includes(test));
if (!missing.length) {
  console.log("All Dossier tests already included; no changes.");
} else {
  const indentation = raw.match(/^([ \t]+)"/m)?.[1] ?? "  ";
  pkg.scripts["test:legacy"] = `${legacy.trim()} ${missing.join(" ")}`;
  const newline = raw.includes("\r\n") ? "\r\n" : "\n";
  const next = JSON.stringify(pkg, null, indentation).replace(/\n/g, newline) + newline;
  writeFileSync(path, next);
  console.log(`Added ${missing.length} Dossier test files to test:legacy. Review git diff -- package.json.`);
}
