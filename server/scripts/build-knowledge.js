// Converts the supplied workbook into the JSON the server reads.
// Run after editing the workbook:  npm run knowledge
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readSheet } from "read-excel-file/node";

const dir = new URL("../data/", import.meta.url);
const book = fileURLToPath(new URL("starter-pack.xlsx", dir));

async function rows(sheet, idPattern) {
  const all = await readSheet(book, sheet);
  return all
    .map((r) => r.slice(r.findIndex((c) => c !== null)))
    .filter((r) => r.length && idPattern.test(String(r[0])));
}
const save = (name, data) => writeFileSync(new URL(name, dir), JSON.stringify(data, null, 2) + "\n");
const splitNeeds = (s) =>
  s.replace(/\.$/, "").split(/[,;]/).map((x) => x.trim().replace(/\s+as a separate requirement$/, "")).filter(Boolean);

// F11 (client testimonial) needs permission, so it never enters the knowledge base.
const facts = (await rows("Product Facts", /^F\d+$/))
  .filter((r) => r[0] !== "F11")
  .map(([id, offering, text, source, boundary]) => ({ id, offering, text, source, boundary }));
const faqs = (await rows("FAQ", /^FAQ\d+$/))
  .map(([id, question, answer, source, boundary]) => ({ id, question, answer, source, boundary }));
const cases = (await rows("Discovery Cases", /^D\d+$/))
  .map(([id, employer, role, volume, challenge, needs, expected, expectedRationale]) =>
    ({ id, employer, role, volume, challenge, skills: splitNeeds(needs), expected, expectedRationale }));
const items = (await rows("Assessment", /^Q\d+$/))
  .map(([id, area, question, A, B, C, D, key, explanation]) =>
    ({ id, area, question, options: { A: optionText(A), B: optionText(B), C: optionText(C), D: optionText(D) }, key, explanation }));
const sampleAnswers = Object.fromEntries((await rows("Sample Responses", /^Q\d+$/)).map((r) => [r[0], r[2]]));
const expectedReport = Object.fromEntries(
  (await rows("Sample Report", /^(Numerical ability|Customer focus|Process judgement|Overall)$/))
    .map(([name, earned, possible, ratio, note]) => [name, { earned, possible, ratio, note }]));

// Excel may store "10%" as the number 0.1.
function optionText(v) {
  return typeof v === "number" && v > 0 && v < 1 ? `${Math.round(v * 100)}%` : String(v);
}

save("knowledge.json", { facts, faqs });
save("scenarios.json", cases);
save("assessment.private.json", { items, sampleAnswers, expectedReport });
console.log(`${facts.length} facts, ${faqs.length} FAQs, ${cases.length} scenarios, ${items.length} questions`);
