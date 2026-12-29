// Demo sessions, stored as one JSON document each in SQLite (built into
// Node 22.13+). Older Node versions fall back to memory.
import { randomUUID } from "node:crypto";
import { config } from "../config.js";

const store = await openStore();
export const storageKind = store.kind;

async function openStore() {
  // The built-in driver prints an "experimental" warning on import.
  const warn = process.emitWarning;
  try {
    process.emitWarning = () => {};
    const { DatabaseSync } = await import("node:sqlite");
    const db = new DatabaseSync(config.dbPath);
    db.exec("CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, created_at TEXT DEFAULT CURRENT_TIMESTAMP, state TEXT NOT NULL)");
    const read = db.prepare("SELECT state FROM sessions WHERE id = ?");
    const write = db.prepare("INSERT INTO sessions (id, state) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET state = excluded.state");
    return { kind: "sqlite", get: (id) => read.get(id)?.state, set: (id, s) => write.run(id, s) };
  } catch {
    const map = new Map();
    return { kind: "memory", get: (id) => map.get(id), set: (id, s) => map.set(id, s) };
  } finally {
    process.emitWarning = warn;
  }
}

export function createSession() {
  const id = randomUUID().replaceAll("-", "");
  const state = { requirement: null, recommendation: null, report: null, questions: [], handover: null, calls: [] };
  saveSession(id, state);
  return { id, state };
}
export function loadSession(id) {
  const raw = store.get(id);
  return raw ? JSON.parse(raw) : null;
}
export const saveSession = (id, state) => void store.set(id, JSON.stringify(state));
