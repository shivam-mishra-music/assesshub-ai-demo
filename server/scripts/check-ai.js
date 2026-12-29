// Makes one tiny AI call and prints exactly what the provider says.
//   npm run check:ai
import { aiEnabled, config } from "../src/config.js";
import { providerMessage } from "../src/services/llm.js";

const { llm } = config;
if (!aiEnabled()) {
  console.log("No key found. Put it in server/.env as LLM_API_KEY=your_key");
  process.exit(1);
}
console.log(`Provider ${llm.provider}, model ${llm.model}, key length ${llm.apiKey.length}`);
try {
  const res = await fetch(`${llm.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${llm.apiKey}` },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({ model: llm.model, messages: [{ role: "user", content: "Reply with the word OK." }] }),
  });
  if (res.ok) {
    console.log("AI is working.");
  } else {
    console.log(`AI refused the call. Status ${res.status}`);
    console.log(`Reason: ${await providerMessage(res)}`);
    process.exitCode = 1;
  }
} catch (e) {
  console.log(`Could not reach the provider: ${e.message}`);
  process.exitCode = 1;
}
