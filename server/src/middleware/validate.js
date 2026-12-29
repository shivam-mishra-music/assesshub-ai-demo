import { HttpError } from "./errors.js";
import { loadSession } from "../services/sessions.js";

export const body = (schema) => (req, res, next) => {
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    const fields = Object.fromEntries(parsed.error.issues.map((i) => [i.path.join("."), i.message]));
    throw new HttpError(422, "invalid_input", "Check the highlighted answers.", fields);
  }
  req.input = parsed.data;
  next();
};

export function session(req, res, next) {
  req.state = loadSession(req.params.id);
  if (!req.state) throw new HttpError(404, "session_not_found", "This demo session no longer exists. Start a new one.");
  next();
}
