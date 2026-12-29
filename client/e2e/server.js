import { createApp } from "../../server/src/app.js";
import { startFakeLlm } from "../../server/test/fake-llm.js";

const mock = await startFakeLlm();
mock.reply({ entry_ids: ["FAQ06"], fully_answered: true });
createApp().listen(3199, "127.0.0.1");
