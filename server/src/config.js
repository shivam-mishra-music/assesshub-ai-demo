import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });

const PRESETS = {
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-3.1-flash-lite",
    // USD per 1M tokens, Gemini API pricing page, checked 29 Dec 2026.
    priceIn: 0.25, priceOut: 1.5,
    reasoningEffort: "low",
  },
  openai: { baseUrl: "https://api.openai.com/v1" },
  groq: { baseUrl: "https://api.groq.com/openai/v1" },
  custom: {},
};

const env = process.env;
const provider = env.LLM_PROVIDER || "gemini";
const preset = PRESETS[provider];
if (!preset) throw new Error(`Unknown LLM_PROVIDER "${provider}". Use one of: ${Object.keys(PRESETS).join(", ")}`);
// The preset price belongs to the preset model only.
const ownModel = env.LLM_MODEL && env.LLM_MODEL !== preset.model;
const price = (value, fallback) => (value ? Number(value) : ownModel ? null : fallback ?? null);

export const config = {
  port: Number(env.PORT || 8000),
  dbPath: env.DB_PATH || fileURLToPath(new URL("../demo.db", import.meta.url)),
  llm: {
    provider,
    apiKey: env.LLM_API_KEY || "",
    baseUrl: (env.LLM_BASE_URL || preset.baseUrl || "").replace(/\/$/, ""),
    model: env.LLM_MODEL || preset.model || "",
    priceIn: price(env.LLM_PRICE_IN, preset.priceIn),
    priceOut: price(env.LLM_PRICE_OUT, preset.priceOut),
    reasoningEffort: preset.reasoningEffort,
    timeoutMs: Number(env.LLM_TIMEOUT_MS || 15000),
    maxCallsPerSession: 40,
  },
};

export const aiEnabled = () => Boolean(config.llm.apiKey && config.llm.baseUrl && config.llm.model);
