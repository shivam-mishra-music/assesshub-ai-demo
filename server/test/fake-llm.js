// A local HTTP server that speaks the chat-completions format, so the real
// client code runs, including timeouts, retries and bad replies.
import { createServer } from "node:http";
import { config } from "../src/config.js";

export async function startFakeLlm() {
  const fake = { queue: [], requests: [] };
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      fake.requests.push(JSON.parse(raw));
      const next = fake.queue.length > 1 ? fake.queue.shift() : fake.queue[0];
      if (next === "hang") return;
      if (typeof next === "number") return res.writeHead(next).end("{}");
      const content = typeof next === "string" ? next : JSON.stringify(next);
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({
        choices: [{ message: { content } }], usage: { prompt_tokens: 1000, completion_tokens: 200, total_tokens: 1250 },
      }));
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  Object.assign(config.llm, { apiKey: "test-secret-key", baseUrl: `http://127.0.0.1:${server.address().port}`, timeoutMs: 150, priceIn: 0.25, priceOut: 1.5 });
  fake.reply = (...replies) => { fake.queue = replies; fake.requests = []; };
  fake.stop = () => { server.closeAllConnections(); server.close(); config.llm.apiKey = ""; };
  return fake;
}
