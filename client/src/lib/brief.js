export const EMPTY_BRIEF = {
  industry: null, role: null, volume: null, volumeUnit: "hires", volumePeriod: "month",
  volumeIsEstimate: true, challenge: null, skills: [],
};

export const FIELDS = ["role", "industry", "volume", "challenge", "skills"];
export const FIELD_NAMES = { role: "Role", industry: "Industry", volume: "Volume", challenge: "Challenge", skills: "Skills" };

export const isMissing = (brief, field) => (field === "skills" ? brief.skills.length === 0 : !brief[field]);

/** "Store associates" reads as "store associate" inside a sentence. */
export const roleInText = (role) => role.toLowerCase().replace(/(?<!\bsale|s|ies)s$/, "");

export function volumeText(b) {
  if (!b.volume) return null;
  const period = { month: "a month", year: "a year", "one-off": "in one drive" }[b.volumePeriod] ?? "";
  return `${b.volumeIsEstimate ? "About " : ""}${Number(b.volume).toLocaleString("en-IN")} ${b.volumeUnit ?? "hires"} ${period}`.trim();
}

export const fieldText = (b, f) => (f === "volume" ? volumeText(b) : f === "skills" ? b.skills.join(", ") || null : b[f]);

/** Questions read back what we already know, the way a consultant would. */
export function questionFor(field, brief) {
  const role = brief.role && roleInText(brief.role);
  return {
    role: "Which role are you hiring for?",
    industry: role ? `What kind of business needs a ${role}?` : "Which industry are you in?",
    volume: role ? `How many people for the ${role} role?` : "How many people do you need?",
    challenge: role ? `What makes hiring for the ${role} role hard right now?` : "What makes this hiring hard?",
    skills: role ? `Which skills matter most for the ${role} role?` : "Which skills matter most?",
  }[field].replace(/\ba (?=[aeiou])/g, "an ");
}
