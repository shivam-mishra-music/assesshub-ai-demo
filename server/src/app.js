import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { errorHandler, notFound } from "./middleware/errors.js";
import { api } from "./routes/index.js";

export function createApp({ requestsPerMinute = 120 } = {}) {
  const app = express();
  app.set("trust proxy", 1); // One hosting proxy, so rate limits see the real client.
  // Without upgradeInsecureRequests: null the app breaks over plain http on a LAN.
  app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
  app.use(express.json({ limit: "20kb" }));
  app.use("/api", rateLimit({
    windowMs: 60_000, limit: requestsPerMinute, standardHeaders: true, legacyHeaders: false,
    message: { error: { code: "rate_limited", message: "Too many requests. Wait a minute and try again." } },
  }), api, notFound);

  const dist = fileURLToPath(new URL("../../client/dist", import.meta.url));
  if (existsSync(dist)) app.use(express.static(dist));
  app.use(notFound, errorHandler);
  return app;
}
