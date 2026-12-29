// Checks on model-written text before a prospect can see it.

// Claims the data pack forbids, or that AssessHub must confirm first.
const FORBIDDEN = new RegExp(
  [
    "guarantee", "predict", "accura", "proven", "validated", "scientific", "certif", "\\bbest\\b", "leading",
    "%", "per ?cent", "₹", "\\$", "\\b(?:rs|inr|usd)\\b", "\\bpric", "\\bcost", "discount", "\\bfree\\b",
    "integrat", "\\bhrms\\b", "\\bats\\b", "\\bapi\\b", "\\bsla\\b", "whatsapp", "unlimited", "instant",
    "improv", "reduc", "increas", "faster", "quickly", "rapid screening", "streamlin", "efficiently", "confirming candidates are", "speed up", "\\bsav(?:e|es|ing)\\b", "eliminat", "ensur", "optimi[sz]",
    "\\b(?:hindi|tamil|marathi|telugu|bengali|kannada|gujarati)\\b",
    "auto(?:matic(?:ally)?)?[- ]?(?:select|reject|shortlist|scor)", "cut-?offs?",
    "hdfc", "\\bcsb\\b", "p&g", "procter", "reliance", "icici",
  ].join("|"), "i");

export function isSafeText(text, { maxWords, allowedNumbers = [] }) {
  if (typeof text !== "string") return false;
  const words = text.trim().split(/\s+/).length;
  if (words < 5 || words > maxWords || FORBIDDEN.test(text)) return false;
  const allowed = new Set(allowedNumbers.map(String));
  return (text.match(/\d[\d,]*/g) ?? []).every((n) => allowed.has(n.replace(/,/g, "")));
}

/** True when a value shares at least one meaningful word with the source text. */
export function isGrounded(value, source) {
  const words = String(value).toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const text = source.toLowerCase();
  return words.some((w) => text.includes(w.slice(0, 5)));
}
