// Unit and mocked tests must never touch a real key or the real database.
process.env.DB_PATH = ":memory:";
if (!process.env.RUN_LIVE) process.env.LLM_API_KEY = "";
