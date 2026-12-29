// The approved knowledge base, and keyword retrieval over it.
import { readFileSync } from "node:fs";

const { facts, faqs } = JSON.parse(readFileSync(new URL("../../data/knowledge.json", import.meta.url), "utf8"));
export { facts, faqs };
export const factsById = Object.fromEntries(facts.map((f) => [f.id, f]));

// What the assistant may answer with: every FAQ, plus the facts no FAQ covers.
export const entries = [
  ...faqs.map((f) => ({ id: f.id, title: f.question, text: f.answer, source: f.source })),
  ...["F07", "F08"].map((id) => ({ id, title: factsById[id].offering, text: factsById[id].text, source: factsById[id].source })),
];
export const entriesById = Object.fromEntries(entries.map((e) => [e.id, e]));

// Search terms for retrieval only. They are never shown or sent to the model.
const HINTS = {
  FAQ01: "about company platform overview product service offer business tell explain",
  FAQ02: "mass hire campus drive number people quarter season cope handle",
  FAQ03: "role specific skill practical scenario relevant measure work actually question evaluate",
  FAQ04: "custom own role change build adapt edit modify",
  FAQ05: "language english translate speaker speak",
  FAQ06: "recruiter report see dashboard output receive after finish complete end score",
  FAQ07: "superbot coordination automat follow message communication chase nudge invite",
  FAQ08: "sample experience before sales salesperson call preview play explore hands",
  F07: "development competency leadership promotion existing staff centre grow internal",
  F08: "skill gap development discussion weakness",
};
const STOP = new Set("a an the is are do does did can could we you your our us it its i to of for in on and or with be this that what how will would have has any my me there from at by as if they them their assesshub give get want first version available also who when which where some someone something without talking please need".split(" "));
const SYNONYMS = Object.fromEntries(Object.entries({
  assess: "test tests assessment assessments exam exams quiz",
  hire: "recruitment recruiting hiring recruit hires hired",
  mass: "bulk volume large scale thousands hundreds huge big",
  custom: "customize customise tailor tailored customised customized customisation customization personalise",
  language: "languages hindi tamil marathi telugu bengali kannada multilingual regional vernacular",
  report: "reports results result scores score analytics",
  automat: "automate automation automatically automated",
  superbot: "bot chatbot",
  coordination: "reminders reminder schedule scheduling coordinate chases chasing remind",
  role: "roles jobs job position positions",
  candidate: "candidates applicants applicant",
  sample: "try trial demo samples",
  skill: "skills ability abilities",
  recruiter: "recruiters manager managers employer hr",
  development: "develop training upskilling employees learning",
  relevant: "relevance related",
  finish: "finishes finished completes completed",
  speaker: "speakers",
  own: "ourselves",
}).flatMap(([root, words]) => words.split(" ").map((w) => [w, root])));

const tokenise = (text) =>
  new Set((text.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !STOP.has(w)).map((w) => SYNONYMS[w] ?? w));

const index = entries.map((e) => ({ id: e.id, terms: tokenise(`${e.title} ${HINTS[e.id] ?? ""}`) }));
const documentCount = {};
for (const { terms } of index) for (const t of terms) documentCount[t] = (documentCount[t] ?? 0) + 1;
const weight = (t) => Math.log(1 + index.length / (documentCount[t] ?? 0.4));

/** Entries ranked by how much of the question they cover, 0 to 1. */
export function retrieve(question, k = entries.length) {
  const terms = [...tokenise(question)];
  const total = terms.reduce((n, t) => n + weight(t), 0) || 1;
  return index
    .map((d) => ({ id: d.id, score: Number((terms.filter((t) => d.terms.has(t)).reduce((n, t) => n + weight(t), 0) / total).toFixed(3)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
