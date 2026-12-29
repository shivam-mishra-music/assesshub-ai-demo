import { aiEnabled, config } from "./config.js";
import { createApp } from "./app.js";
import { storageKind } from "./services/sessions.js";

createApp().listen(config.port, (err) => {
  if (err) throw err;
  console.log(`Demo running at http://localhost:${config.port}`);
  console.log(aiEnabled() ? `AI on: ${config.llm.provider}, ${config.llm.model}` : "AI off: no LLM_API_KEY set, using the rule-based fallback");
  console.log(`Sessions stored in ${storageKind}`);
});
