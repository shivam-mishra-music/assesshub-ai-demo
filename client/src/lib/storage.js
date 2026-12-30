// Browser storage can be blocked, so every access is allowed to fail.
export const read = (key, fallback = null) => {
  try { return JSON.parse(localStorage.getItem(`ah-demo:${key}`)) ?? fallback; } catch { return fallback; }
};
export const write = (key, value) => {
  try { localStorage.setItem(`ah-demo:${key}`, JSON.stringify(value)); } catch { /* private mode */ }
};
export const clear = () => {
  for (const key of ["session", "answers"]) {
    try { localStorage.removeItem(`ah-demo:${key}`); } catch { /* private mode */ }
  }
  try { sessionStorage.removeItem(consentKey); } catch { /* private mode */ }
};

// Consent is limited to this tab, demo session and configured provider.
const consentKey = "ah-demo:ai-consent";
const scope = (id, ai) => JSON.stringify([id, ai.provider, ai.model]);
export function hasConsent(id, ai) {
  try { return sessionStorage.getItem(consentKey) === scope(id, ai); }
  catch { return false; }
}
export function saveConsent(id, ai, enabled) {
  try {
    if (enabled) sessionStorage.setItem(consentKey, scope(id, ai));
    else sessionStorage.removeItem(consentKey);
  } catch { /* Retain the in-memory choice only. */ }
}
