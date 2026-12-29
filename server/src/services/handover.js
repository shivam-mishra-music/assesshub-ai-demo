// Builds the requirement summary from stored values. No model rewrites it, so
// it always matches what the prospect confirmed.
import { LABELS, describeVolume, missingFields } from "./requirement.js";

export const NEXT_STEPS = { trial: "Explore a trial", team: "Speak to the AssessHub team", finish: "Finish the demo" };

export function buildHandover(sessionId, state, nextStep, note) {
  const { requirement: r, recommendation: rec, report } = state;
  const ok = rec.status === "ok";
  return {
    demoId: `DEMO-${sessionId.slice(0, 6).toUpperCase()}`,
    capturedAt: new Date().toISOString(),
    industry: r.industry,
    role: r.role,
    volume: describeVolume(r),
    challenge: r.challenge,
    skills: r.skills,
    notProvided: missingFields(r).map((f) => LABELS[f]),
    recommendation: ok ? rec.title : "None. Outside this demo's scope, needs human follow-up",
    rationale: ok ? rec.summary : rec.message,
    factIds: ok ? rec.matches.map((m) => m.factId) : [],
    toConfirm: rec.toConfirm,
    openQuestions: state.questions.filter((q) => q.openQuestion).map((q) => q.question),
    answeredQuestions: state.questions.filter((q) => !q.openQuestion).map((q) => q.question),
    sampleResult: report ? `${report.overall.earned} of ${report.overall.possible} by ${report.candidate} (simulated)` : null,
    nextStep: NEXT_STEPS[nextStep],
    note: note || null,
    delivery: "Simulated. Saved in this demo only and not sent to anyone.",
  };
}
