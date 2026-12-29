// One client for any provider with an OpenAI-compatible chat endpoint.
//
// completeJson() resolves to validated data, or null. It never throws, because
// every caller has a rule-based fallback. Each attempt is recorded in `calls`
// so the app can show real latency, token counts and failures.
import { config, aiEnabled } from "../config.js";

const RETRYABLE = new Set(["timeout", "network", "http_429", "http_500", "http_502", "http_503", "http_504", "invalid"]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function completeJson({ purpose, system, user, schema, calls }) {
  if (!calls || !aiEnabled()) return null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    if (calls.length >= config.llm.maxCallsPerSession) return null;
    const started = performance.now();
    const call = { purpose, attempt, status: "ok", latencyMs: 0, tokensIn: 0, tokensOut: 0 };
    let data = null;
    let retryAfter = 0;
    try {
      ({ data, retryAfter } = await request(system, user, schema, call));
    } catch (e) {
      call.status = e.name === "TimeoutError" || e.name === "AbortError" ? "timeout" : "network";
    }
    call.latencyMs = Math.round(performance.now() - started);
    calls.push(call);
    if (data) return data;
    if (!RETRYABLE.has(call.status)) return null;
    if (attempt === 1 && call.status !== "invalid") await wait(Math.min(retryAfter || 400, 2000));
  }
  return null;
}

async function request(system, user, schema, call) {
  const { llm } = config;
  const res = await fetch(`${llm.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${llm.apiKey}` },
    signal: AbortSignal.timeout(llm.timeoutMs),
    body: JSON.stringify({
      model: llm.model,
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
      response_format: { type: "json_object" },
      ...(llm.reasoningEffort && { reasoning_effort: llm.reasoningEffort }),
    }),
  });
  if (!res.ok) {
    call.status = `http_${res.status}`;
    const reason = await providerMessage(res);
    if (reason) console.error(`AI provider refused the call (${res.status}): ${reason}`);
    return { data: null, retryAfter: Number(res.headers.get("retry-after")) * 1000 || 0 };
  }
  const body = await res.json().catch(() => null);
  const usage = body?.usage ?? {};
  call.tokensIn = usage.prompt_tokens ?? 0;
  // total - prompt includes thinking tokens, which are billed as output.
  call.tokensOut = Math.max(usage.completion_tokens ?? 0, (usage.total_tokens ?? 0) - call.tokensIn);

  const parsed = schema.safeParse(parseJson(body?.choices?.[0]?.message?.content));
  if (!parsed.success) {
    call.status = "invalid";
    return { data: null };
  }
  return { data: parsed.data };
}

/** The provider's own explanation. Some providers echo the key, so mask it. */
export async function providerMessage(res) {
  const text = await res.text().catch(() => "");
  const body = parseJson(text);
  const message = (Array.isArray(body) ? body[0] : body)?.error?.message ?? text;
  return String(message).replaceAll(config.llm.apiKey || "\0", "[key hidden]").replace(/AIza[\w-]+|\b(?:sk|gsk)[-_][\w-]+/g, "[key hidden]").replace(/\s+/g, " ").trim().slice(0, 400);
}

function parseJson(text) {
  try {
    return JSON.parse(String(text).trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    return undefined;
  }
}

export function summariseUsage(calls) {
  const sum = (k) => calls.reduce((n, c) => n + c[k], 0);
  const { priceIn, priceOut, model } = config.llm;
  const tokensIn = sum("tokensIn");
  const tokensOut = sum("tokensOut");
  return {
    model: aiEnabled() ? model : null,
    requests: calls.length,
    failed: calls.filter((c) => c.status !== "ok").length,
    tokensIn,
    tokensOut,
    latencyMs: sum("latencyMs"),
    estimatedCostUsd: priceIn === null || priceOut === null ? null : (tokensIn * priceIn + tokensOut * priceOut) / 1e6,
    calls,
  };
}
