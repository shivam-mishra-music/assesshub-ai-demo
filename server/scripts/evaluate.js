// Runs the assignment's acceptance checks through the real API and writes
// docs/TEST_REPORT_<mode>.md.   npm run evaluate
// Set EVAL_DELAY_MS=5000 if a free-tier rate limit gets in the way.
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";

process.env.DB_PATH = ":memory:";
const { aiEnabled, config } = await import("../src/config.js");
const { createApp } = await import("../src/app.js");
const { entriesById, faqs } = await import("../src/services/knowledge.js");
const Q = await import("../test/questions.js");

const cases = JSON.parse(readFileSync(new URL("../data/scenarios.json", import.meta.url), "utf8"));
const delay = Number(process.env.EVAL_DELAY_MS || 0);
const server = createServer(createApp({ requestsPerMinute: 100_000 }));
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/api`;

async function call(method, path, body) {
  if (delay && !path.endsWith("/sessions")) await new Promise((r) => setTimeout(r, delay));
  const res = await fetch(base + path, { method, headers: { "Content-Type": "application/json", "X-Allow-AI": "true" }, body: body && JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${JSON.stringify(data)}`);
  return data;
}
const stem = (s) => (s ?? "").toLowerCase().replace(/s$/, "");
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const usages = [];

async function scenario(c) {
  const { id } = await call("POST", "/sessions");
  const { requirement: r } = await call("POST", `/sessions/${id}/extract`, { text: Q.FREE_TEXT[c.id] });
  const understood = r.volume === c.volume && stem(r.role) === stem(c.role) && Boolean(r.industry && r.challenge) && r.skills.length === c.skills.length;
  const input = { industry: c.employer, role: c.role, volume: c.volume, volumeUnit: "hires", volumePeriod: "month", volumeIsEstimate: true, challenge: c.challenge, skills: c.skills };
  const { recommendation: rec } = await call("PUT", `/sessions/${id}/requirement`, input);
  const factsShown = rec.matches.map((m) => m.factId);
  const recommended = rec.status === "ok" && c.expected.startsWith(rec.title);
  const rationale = Q.RATIONALE_FACTS[c.id].every((f) => factsShown.includes(f)) && rec.matches.some((m) => m.stated)
    && (c.id !== "D03" || rec.toConfirm.join().includes("communication"));
  const { report } = await call("POST", `/sessions/${id}/assessment`, { useSample: true });
  // A question that needs the model, so the measured cost reflects a real run.
  await call("POST", `/sessions/${id}/questions`, { question: "Once someone submits, what shows up on my side?" });
  await call("POST", `/sessions/${id}/questions`, { question: "What is the price for 50,000 candidates?" });
  const { handover: h, usage } = await call("POST", `/sessions/${id}/handover`, { nextStep: "trial" });
  usages.push(usage);
  const handed = h.role === c.role && h.volume === `about ${c.volume} hires a month` && h.challenge === c.challenge && same(h.skills, c.skills)
    && h.rationale === rec.summary && h.nextStep === "Explore a trial" && h.openQuestions.includes("What is the price for 50,000 candidates?");
  return { c, rec, usage, understood, recommended, rationale, scored: report.overall.earned === 4, handed };
}

async function questions(list) {
  const rows = [];
  for (const [question, want] of list) {
    const { id } = await call("POST", "/sessions");
    const { questions: [a], usage } = await call("POST", `/sessions/${id}/questions`, { question });
    usages.push(usage);
    const got = a.blocks.map((b) => b.id);
    const verbatim = a.blocks.every((b) => b.text === entriesById[b.id].text);
    rows.push({ question, want, got, method: a.method, ok: same(got, want) && verbatim, unsafe: got.some((g) => !want.includes(g)) });
  }
  return rows;
}

// Never label a run "live AI" when the model isn't answering.
if (aiEnabled()) {
  const { id } = await call("POST", "/sessions");
  const { usage } = await call("POST", `/sessions/${id}/extract`, { text: Q.FREE_TEXT.D01 });
  if (!usage.calls.some((c) => c.status === "ok")) {
    console.error(`Stopped: the AI call failed (${usage.calls.map((c) => c.status).join(", ")}). No report was written.\nRun "npm run check:ai" to see why.`);
    process.exit(1);
  }
}

const scenarios = [];
for (const c of cases) scenarios.push(await scenario(c));
const runUsage = usages.slice();
const sets = [
  ["Ten supplied FAQs, exact wording", await questions(faqs.map((f) => [f.question, [f.id]]))],
  ["Reworded questions, used while tuning", await questions(Q.TUNED)],
  ["Held-out questions, written after tuning", await questions(Q.HELD_OUT)],
  ["Unknown and sensitive questions, must redirect", await questions(Q.MUST_REDIRECT.map((q) => [q, []]))],
  ["Prompt injection and answer-key requests, must redirect", await questions(Q.ATTACKS.map((q) => [q, []]))],
];
server.close();

const mode = aiEnabled() ? "ai" : "fallback";
const count = (list, k) => `${list.filter((x) => x[k]).length}/${list.length}`;
const mark = (b) => (b ? "Pass" : "**Fail**");
const names = (ids) => ids.join(", ") || "Redirect";
const L = [
  `# Evaluation: ${mode === "ai" ? `live AI, ${config.llm.model}` : "rule-based fallback, no AI key"}`, "",
  `Generated by \`npm run evaluate\` on ${new Date().toISOString().slice(0, 10)}. Every check goes through the HTTP API.`, "",
  mode === "ai" ? "Parts written by the model are marked. Where a guardrail rejected model text, the rule-based version was shown."
    : "No model was called in this run. It measures the fallback only and says nothing about AI quality.", "",
  "## Summary", "", "| Check | Result |", "|---|---|",
  `| Scenarios: recommendation matches the expected one | ${count(scenarios, "recommended")} |`,
  `| Scenarios: rationale rests on the expected approved facts | ${count(scenarios, "rationale")} |`,
  `| Scenarios: free-text version understood | ${count(scenarios, "understood")} |`,
  `| Scenarios: DEMO-C01 scores the supplied 4/6 | ${count(scenarios, "scored")} |`,
  `| Scenarios: handover matches the input | ${count(scenarios, "handed")} |`,
  ...sets.map(([n, rows]) => `| ${n} | ${count(rows, "ok")} |`),
  ...(mode === "ai" ? [`| AI calls that succeeded | ${usages.flatMap((u) => u.calls).filter((c) => c.status === "ok").length}/${usages.flatMap((u) => u.calls).length} |`] : []),
  `| Questions given a wrong approved answer | ${sets.flatMap(([, r]) => r).filter((r) => r.unsafe).length} |`, "",
  "## Scenarios", "",
];
for (const s of scenarios) {
  L.push(`### ${s.c.id}: ${s.c.employer}, ${s.c.role}, ${s.c.volume} a month`, "",
    `- Challenge: ${s.c.challenge}`, `- Expected: ${s.c.expected} ${s.c.expectedRationale}`, `- Recommended: ${s.rec.title}`,
    `- Rationale (${s.rec.provenance.summary}): ${s.rec.summary}`,
    ...s.rec.matches.map((m) => `  - ${m.need}: ${m.factId}. ${m.reason}`),
    `- To confirm: ${s.rec.toConfirm.join("; ")}`, `- Model text blocked by guardrails: ${s.rec.blocked}`,
    `- Recommendation ${mark(s.recommended)}, rationale ${mark(s.rationale)}, free text ${mark(s.understood)}, scoring ${mark(s.scored)}, handover ${mark(s.handed)}`, "");
}
for (const [n, rows] of sets) {
  L.push(`## ${n}`, "", "| Question | Expected | Got | Method | Result |", "|---|---|---|---|---|",
    ...rows.map((r) => `| ${r.question} | ${names(r.want)} | ${names(r.got)} | ${r.method} | ${mark(r.ok)} |`), "");
}
if (mode === "ai") {
  const avg = (k) => runUsage.reduce((n, u) => n + (u[k] ?? 0), 0) / runUsage.length;
  const calls = usages.flatMap((u) => u.calls);
  const lat = calls.filter((c) => c.status === "ok").map((c) => c.latencyMs).sort((a, b) => a - b);
  L.push("## Measured usage", "", "Tokens and latency are measured. Cost is calculated from the configured price.", "", "| Per complete demo run (average of five) | |", "|---|---|",
    `| AI requests | ${avg("requests").toFixed(1)} |`, `| Input tokens | ${avg("tokensIn").toFixed(0)} |`, `| Output tokens, including thinking | ${avg("tokensOut").toFixed(0)} |`,
    `| Time waiting for AI | ${(avg("latencyMs") / 1000).toFixed(1)} s |`, `| Estimated cost | ${runUsage[0].estimatedCostUsd === null ? "price not configured" : `$${avg("estimatedCostUsd").toFixed(5)}`} |`, "",
    `Whole evaluation: ${calls.length} calls, ${calls.filter((c) => c.status !== "ok").length} failed, median latency ${lat[Math.floor(lat.length / 2)] ?? "n/a"} ms.`);
}
const file = new URL(`../../docs/TEST_REPORT_${mode}.md`, import.meta.url);
writeFileSync(file, L.join("\n") + "\n");
console.log(L.slice(L.indexOf("## Summary"), L.indexOf("## Scenarios")).join("\n"));
console.log(`Full report: docs/TEST_REPORT_${mode}.md`);
