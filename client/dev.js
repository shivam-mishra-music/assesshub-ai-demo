import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { createApp } from "../server/src/app.js";

// Keep this checkout's API isolated from any other demo running on port 8000.
const api = createApp().listen(0, "127.0.0.1");
await once(api, "listening");
const target = `http://127.0.0.1:${api.address().port}`;
try {
  const vite = await createServer({
    configLoader: "native",
    root: fileURLToPath(new URL(".", import.meta.url)),
    server: { proxy: { "/api": target } },
  });
  await vite.listen();
  vite.printUrls();
} catch (error) {
  api.close();
  throw error;
}
