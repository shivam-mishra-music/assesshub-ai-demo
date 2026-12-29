import { z } from "zod";

const text = (max) =>
  z.string().trim().max(max, `Keep this under ${max} characters.`).nullish().transform((v) => v || null);

// null always means "the prospect did not say". It is never filled in for them.
export const requirementSchema = z.object({
  industry: text(120),
  role: text(120),
  volume: z.number("Enter a number.").int("Enter a whole number.").min(1, "Enter 1 or more.").max(1_000_000, "Enter 1,000,000 or less.").nullish().transform((v) => v ?? null),
  volumeUnit: z.enum(["hires", "applicants"]).nullish().transform((v) => v ?? null),
  volumePeriod: z.enum(["month", "year", "one-off"]).nullish().transform((v) => v ?? null),
  volumeIsEstimate: z.boolean().nullish().transform((v) => v ?? null),
  challenge: text(400),
  skills: z.array(z.string().trim().min(1).max(80)).max(10, "List up to 10 skills.").default([])
    .transform((list) => [...new Map(list.map((s) => [s.toLowerCase(), s])).values()]),
});

export const LABELS = { industry: "Industry", role: "Role", volume: "Hiring volume", challenge: "Hiring challenge", skills: "Skills" };

export const missingFields = (r) =>
  Object.keys(LABELS).filter((k) => (Array.isArray(r[k]) ? r[k].length === 0 : r[k] === null));

export function describeVolume(r) {
  if (!r.volume) return null;
  const period = { month: " a month", year: " a year", "one-off": " in one drive" }[r.volumePeriod] ?? "";
  return `${r.volumeIsEstimate ? "about " : ""}${r.volume.toLocaleString("en-IN")} ${r.volumeUnit ?? "hires"}${period}`;
}

/** "Store associates" reads as "store associate" inside a sentence. */
export const roleInText = (role) => role.toLowerCase().replace(/(?<!\bsale|s|ies)s$/, "");

const FRONTLINE = /\bsales\b|store|retail|support|service|customer|delivery|field|relationship|teller|cashier|agent|associate|rider|driver|warehouse|picker|packer|front.?(?:line|desk)|counter|promoter|branch|collections|call cent|contact cent|operations executive|waiter|barista|crew|telecaller/i;
const NOT_FRONTLINE = /engineer|developer|scientist|architect|analyst|\bc[feti]o\b|director|vice president|\bvp\b|\bhead of|(?:senior|middle|general|product|finance) manager|leadership|succession|promotion|lawyer|accountant|doctor|surgeon|designer|research/i;

/** "frontline" | "not_frontline" | "unclear" */
export function classifyRole(role) {
  if (!role) return "unclear";
  if (NOT_FRONTLINE.test(role)) return "not_frontline";
  return FRONTLINE.test(role) ? "frontline" : "unclear";
}

export const AREAS = ["Numerical ability", "Customer focus", "Process judgement"];
const AREA_PATTERNS = [
  [/numer|arithmetic|\bmaths?\b|calculat|cash handling|percentages/i, "Numerical ability"],
  [/customer|complaint|empath|\bservice\b/i, "Customer focus"],
  [/judge?ment|process|procedur|complian|priorit|decision|discipline|attention to detail/i, "Process judgement"],
];
// The six sample questions do not test these, whatever a model says.
export const NEVER_MAPPED = /communicat|language|english|spoken|written/i;

export function areaForSkill(skill) {
  if (NEVER_MAPPED.test(skill)) return null;
  return AREA_PATTERNS.find(([re]) => re.test(skill))?.[1] ?? null;
}
