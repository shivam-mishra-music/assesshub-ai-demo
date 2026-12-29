import { config, aiEnabled } from "../config.js";
import { HttpError } from "../middleware/errors.js";
import { readFileSync } from "node:fs";
import { answerQuestion, suggestedQuestions } from "../services/assistant.js";
import { buildReport, expectedReport, publicItems, sampleAnswers, unanswered } from "../services/assessment.js";
import { extractRequirement } from "../services/discovery.js";
import { buildHandover } from "../services/handover.js";
import { facts } from "../services/knowledge.js";
import { summariseUsage } from "../services/llm.js";
import { recommend } from "../services/recommendation.js";
import { createSession, saveSession, storageKind } from "../services/sessions.js";

const scenarios = JSON.parse(readFileSync(new URL("../../data/scenarios.json", import.meta.url), "utf8"))
  // The expected recommendation is a test answer key, so it stays here.
  .map(({ id, employer, role, volume, challenge, skills }) => ({ id, employer, role, volume, challenge, skills }));

const view = ({ calls, ...state }) => ({ ...state, usage: summariseUsage(calls) });
// Only opted-in requests may use the provider. Never forward an earlier offline question.
const aiCalls = (req) => req.get("X-Allow-AI") === "true" ? req.state.calls : null;
const save = (req) => saveSession(req.params.id, req.state);

export const health = (req, res) => res.json({ ok: true, ai: aiEnabled(), storage: storageKind });

export const getConfig = (req, res) => res.json({
  ai: { enabled: aiEnabled(), provider: config.llm.provider, model: aiEnabled() ? config.llm.model : null },
  scenarios, items: publicItems, facts, suggestedQuestions,
  // Aggregate scores only. Keep item answers and explanations private.
  sampleScores: Object.entries(expectedReport).map(([area, { earned, possible }]) => ({ area, earned, possible })),
});

export function postSession(req, res) {
  const { id, state } = createSession();
  res.status(201).json({ id, ...view(state) });
}

export const getSession = (req, res) => res.json({ id: req.params.id, ...view(req.state) });

export async function postExtract(req, res) {
  const out = await extractRequirement(req.input.text, aiCalls(req));
  save(req);
  res.json({ ...out, usage: summariseUsage(req.state.calls) });
}

export async function putRequirement(req, res) {
  const { confirmedFrontline, ...requirement } = req.input;
  if (!requirement.role) throw new HttpError(422, "invalid_input", "Tell us which role you are hiring for.", { role: "A role is needed to recommend anything." });
  const recommendation = await recommend(requirement, aiCalls(req), { confirmedFrontline });
  // A changed requirement makes any earlier handover out of date.
  Object.assign(req.state, { requirement, recommendation, handover: null });
  save(req);
  res.json(view(req.state));
}

export function postAssessment(req, res) {
  const answers = req.input.useSample ? sampleAnswers : req.input.answers;
  const missing = unanswered(answers);
  if (missing.length) {
    throw new HttpError(422, "incomplete_assessment", `Answer every question before submitting. ${missing.length} left.`,
      Object.fromEntries(missing.map((id) => [id, "Not answered"])));
  }
  Object.assign(req.state, { report: buildReport(answers, req.input.useSample ? "DEMO-C01" : "DEMO-YOU"), handover: null });
  save(req);
  res.json(view(req.state));
}

export async function postQuestion(req, res) {
  const { question } = req.input;
  const previous = req.state.questions.at(-1);
  const answer = await answerQuestion(question, aiCalls(req), previous?.allowAI ? previous.question : null);
  req.state.questions = [...req.state.questions.filter((q) => q.question !== question), { question, allowAI: Boolean(aiCalls(req)), ...answer }].slice(-30);
  req.state.handover = null;
  save(req);
  res.json(view(req.state));
}

export function postHandover(req, res) {
  if (!req.state.recommendation || req.state.recommendation.status === "clarify") {
    throw new HttpError(409, "requirement_missing", "Finish the requirement before saving a handover.");
  }
  req.state.handover = buildHandover(req.params.id, req.state, req.input.nextStep, req.input.note);
  save(req);
  res.json(view(req.state));
}
