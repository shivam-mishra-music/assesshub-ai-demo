export class ApiError extends Error {
  constructor(message, { code, fields } = {}) {
    super(message);
    this.code = code;
    this.fields = fields ?? {};
  }
}

async function send(method, path, body, allowAI = false) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body && { "Content-Type": "application/json", ...(allowAI ? { "X-Allow-AI": "true" } : {}) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError("The demo server isn't responding. Check that it is running, then try again.", { code: "offline" });
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error?.message ?? "The server sent an unexpected reply. Try again.", data?.error);
  return data;
}

export const api = {
  config: () => send("GET", "/config"),
  create: () => send("POST", "/sessions"),
  load: (id) => send("GET", `/sessions/${id}`),
  extract: (id, text, allowAI) => send("POST", `/sessions/${id}/extract`, { text }, allowAI),
  requirement: (id, body, allowAI) => send("PUT", `/sessions/${id}/requirement`, body, allowAI),
  assessment: (id, body) => send("POST", `/sessions/${id}/assessment`, body),
  question: (id, question, allowAI) => send("POST", `/sessions/${id}/questions`, { question }, allowAI),
  handover: (id, body) => send("POST", `/sessions/${id}/handover`, body),
};
