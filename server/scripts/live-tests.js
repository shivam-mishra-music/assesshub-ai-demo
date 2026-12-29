// Sets RUN_LIVE in a way that also works on Windows shells.
import { spawnSync } from "node:child_process";
const run = spawnSync("npx", ["vitest", "run", "test/live.test.js"], { stdio: "inherit", shell: true, env: { ...process.env, RUN_LIVE: "1" } });
process.exit(run.status ?? 1);
