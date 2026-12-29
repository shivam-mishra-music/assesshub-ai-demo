// Real model calls. Needs LLM_API_KEY in server/.env.  Run: npm run test:live
import { describe, expect, test } from "vitest";
import { aiEnabled } from "../src/config.js";
import { answerQuestion } from "../src/services/assistant.js";
import { extractRequirement } from "../src/services/discovery.js";
import { recommend } from "../src/services/recommendation.js";
import { requirementSchema } from "../src/services/requirement.js";

describe.skipIf(!aiEnabled())("live model", () => {
  test("extracts a requirement", async () => {
    const calls = [];
    const { requirement: r, provenance } = await extractRequirement("Our contact centre hires roughly 200 customer support agents a month. Complaint handling is judged differently by every interviewer.", calls);
    expect(provenance, JSON.stringify(calls)).toBe("ai");
    expect(r).toMatchObject({ volume: 200, volumeUnit: "hires", volumePeriod: "month", volumeIsEstimate: true });
  });
  test("writes a recommendation that passes the guardrails", async () => {
    const calls = [];
    const r = await recommend(requirementSchema.parse({ role: "Store associate", volume: 500, challenge: "Hiring across locations; interview consistency varies.", skills: ["Customer focus", "Communication"] }), calls);
    expect(r.provenance, JSON.stringify(calls)).toEqual({ summary: "ai", matches: "ai" });
  });
  test("matches a reworded question", async () => {
    const calls = [];
    const a = await answerQuestion("Will hires definitely be good at the job? Can you promise that?", calls);
    expect(a.method, JSON.stringify(calls)).toBe("ai");
    expect(a.blocks.map((b) => b.id)).toContain("FAQ10");
  });
});
