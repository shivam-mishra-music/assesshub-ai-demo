// The sample assessment. Scoring is plain arithmetic: no model is involved, and
// the answer key is readable only from this file.
import { readFileSync } from "node:fs";

const { items, sampleAnswers, expectedReport } = JSON.parse(
  readFileSync(new URL("../../data/assessment.private.json", import.meta.url), "utf8"));
export { sampleAnswers, expectedReport };

const COUNT = ["None", "One", "Two", "Three", "Four", "Five", "Six"];
const FOLLOW_UP = {
  Q01: { topic: "working out percentages", ask: "Talk me through how you would work out a conversion rate from last week's numbers." },
  Q02: { topic: "dividing workload", ask: "How would you split a backlog of requests across a team?" },
  Q03: { topic: "explaining fees clearly", ask: "A customer does not understand a charge on their account. What do you do first?" },
  Q04: { topic: "handling unresolved complaints", ask: "Tell me about a time a customer's problem could not be fixed that day. What did you tell them?" },
  Q05: { topic: "following required verification steps", ask: "What would you do if a senior colleague asked you to skip a required check?" },
  Q06: { topic: "prioritising time-sensitive issues", ask: "Two requests arrive together and one is urgent. How do you handle both?" },
};

/** What the candidate's browser receives: no key, no explanation. */
export const publicItems = items.map(({ id, area, question, options }) => ({ id, area, question, options }));

export const unanswered = (answers) => items.filter((i) => !Object.hasOwn(i.options, answers?.[i.id] ?? "")).map((i) => i.id);

export function score(answers) {
  const responses = items.map((i) => ({
    id: i.id, area: i.area, question: i.question, options: i.options,
    selected: answers[i.id], correctOption: i.key, correct: answers[i.id] === i.key, explanation: i.explanation,
  }));
  const areas = [...new Set(items.map((i) => i.area))].map((area) => {
    const mine = responses.filter((r) => r.area === area);
    const wrong = mine.filter((r) => !r.correct).map((r) => FOLLOW_UP[r.id].topic);
    const earned = mine.length - wrong.length;
    return {
      area, earned, possible: mine.length, ratio: earned / mine.length,
      note: !wrong.length ? "Both questions correct in this sample."
        : earned ? `One correct; discuss ${wrong[0]}.`
        : `Neither correct; discuss ${wrong.join(" and ")}.`,
    };
  });
  const earned = responses.filter((r) => r.correct).length;
  return {
    overall: {
      earned, possible: items.length, attempted: responses.length, ratio: earned / items.length,
      note: `${COUNT[earned]} of six correct. Use the report to discuss responses, not to select or reject a candidate.`,
    },
    areas,
    responses,
    discussion: responses.filter((r) => !r.correct).map((r) => ({ id: r.id, area: r.area, ...FOLLOW_UP[r.id] })),
  };
}

export const buildReport = (answers, candidate) => ({
  candidate, ...score(answers), reference: { candidate: "DEMO-C01", ...score(sampleAnswers) },
});
