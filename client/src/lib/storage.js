// Browser storage can be blocked, so every access is allowed to fail.
export const read = (key, fallback = null) => {
  try { return JSON.parse(localStorage.getItem(`ah-demo:${key}`)) ?? fallback; } catch { return fallback; }
};
export const write = (key, value) => {
  try { localStorage.setItem(`ah-demo:${key}`, JSON.stringify(value)); } catch { /* private mode */ }
};
export const clear = () => ["session", "answers"].forEach((k) => {
  try { localStorage.removeItem(`ah-demo:${k}`); } catch { /* private mode */ }
});
