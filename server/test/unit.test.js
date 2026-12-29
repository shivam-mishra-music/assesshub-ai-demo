// Deterministic logic only. No model, real or fake.
import { describe, expect, test } from "vitest";
import { answerQuestion } from "../src/services/assistant.js";
import { buildReport, expectedReport, publicItems, sampleAnswers, score, unanswered } from "../src/services/assessment.js";
import { extractWithRules } from "../src/services/discovery.js";
import { isGrounded, isSafeText } from "../src/services/guardrails.js";
import { facts, faqs } from "../src/services/knowledge.js";
import { recommend } from "../src/services/recommendation.js";
import { areaForSkill, classifyRole, describeVolume, missingFields, requirementSchema } from "../src/services/requirement.js";

const req = (o) => requirementSchema.parse(o);

describe("scoring", () => {
  test("the supplied candidate matches the supplied report exactly", () => {
    const { overall, areas } = score(sampleAnswers);
    for (const [name, exp] of Object.entries(expectedReport)) {
      const got = name === "Overall" ? overall : areas.find((a) => a.area === name);
      expect([got.earned, got.possible, got.note]).toEqual([exp.earned, exp.possible, exp.note]);
      expect(got.ratio).toBeCloseTo(exp.ratio);
    }
  });
  test("all correct is 6/6 with nothing to discuss, all wrong is 0/6", () => {
    const key = Object.fromEntries(score(sampleAnswers).responses.map((r) => [r.id, r.correctOption]));
    expect(score(key).overall.earned).toBe(6);
    expect(score(key).discussion).toEqual([]);
    const wrong = Object.fromEntries(Object.entries(key).map(([id, k]) => [id, k === "A" ? "B" : "A"]));
    expect(score(wrong).overall.earned).toBe(0);
    expect(score(wrong).discussion).toHaveLength(6);
  });
  test("missing and invalid options count as unanswered", () => {
    expect(unanswered({ Q01: "B", Q02: "Z" })).toEqual(["Q02", "Q03", "Q04", "Q05", "Q06"]);
    expect(unanswered({ ...sampleAnswers, Q01: "constructor" })).toEqual(["Q01"]);
  });
  test("candidate items carry no key or explanation", () => {
    for (const i of publicItems) expect(Object.keys(i).sort()).toEqual(["area", "id", "options", "question"]);
  });
  test("reports never recommend hiring or rejecting", () => {
    expect(JSON.stringify(buildReport(sampleAnswers, "X"))).not.toMatch(/\b(?:hire|shortlist|recommended|pass(?:ed)?|fail(?:ed)?)\b/i);
  });
});

describe("discovery rules", () => {
  test("nothing is invented", () => {
    const r = extractWithRules("I want help with hiring");
    expect(missingFields(r)).toEqual(["industry", "role", "volume", "challenge", "skills"]);
  });
  test("branch counts are not read as hiring volume", () => {
    expect(extractWithRules("We have 12 stores and need cashiers. 1.5k applications a month"))
      .toMatchObject({ role: "Cashiers", volume: 1500, volumeUnit: "applicants", volumePeriod: "month" });
  });
  test("estimates are marked", () => {
    expect(extractWithRules("Hiring about 300 tellers a month").volumeIsEstimate).toBe(true);
    expect(extractWithRules("Hiring 300 tellers a month").volumeIsEstimate).toBe(false);
  });
  test("volume reads naturally", () => {
    expect(describeVolume(req({ volume: 300, volumeUnit: "hires", volumePeriod: "month", volumeIsEstimate: true }))).toBe("about 300 hires a month");
    expect(describeVolume(req({}))).toBeNull();
  });
});

describe("scope and skills", () => {
  test.each([["Store associate", "frontline"], ["Delivery rider", "frontline"], ["Software engineer", "not_frontline"], ["Head of sales", "not_frontline"], ["Coordinator", "unclear"], [null, "unclear"]])("%s is %s", (role, want) => {
    expect(classifyRole(role)).toBe(want);
  });
  test("communication is never mapped to a sample area", () => {
    expect(areaForSkill("customer communication")).toBeNull();
    expect(areaForSkill("Customer handling")).toBe("Customer focus");
  });
});

describe("guardrails", () => {
  test.each([
    "We guarantee better hires for your stores.", "This has 75% predictive accuracy for retail.", "It integrates with your HRMS directly.",
    "HDFC Bank uses this for the same role.", "It will reduce your screening workload a lot.", "Candidates can answer in Hindi or Tamil.",
    "Pricing starts low for large retail drives.", "It handles 9000 applicants at once for you.",
  ])("blocks: %s", (t) => expect(isSafeText(t, { maxWords: 35 })).toBe(false));
  test("allows a sourced sentence and the prospect's own number", () => {
    expect(isSafeText("Bulk assignment supports a drive of 500 store associates.", { maxWords: 35, allowedNumbers: [500] })).toBe(true);
  });
  test("grounding needs a shared word", () => {
    expect(isGrounded("Aerospace", "We run a retail chain")).toBe(false);
    expect(isGrounded("Retailer", "We run a retail chain")).toBe(true);
  });
});

describe("knowledge base", () => {
  test("client references never enter it", () => {
    expect(JSON.stringify({ facts, faqs })).not.toMatch(/CSB|HDFC|P&G|Reliance|ICICI/i);
  });
  test("compound commercial questions return both approved answers", async () => {
    const a = await answerQuestion("How much is it and do you integrate with SAP?", []);
    expect(a.blocks.map((b) => b.id)).toEqual(["FAQ09", "FAQ10"]);
  });
});

test("the fallback is labelled as rules, not AI", async () => {
  const r = await recommend(req({ role: "Store associate", challenge: "Interview consistency varies" }), []);
  expect(r.provenance).toEqual({ summary: "rules", matches: "rules" });
});
