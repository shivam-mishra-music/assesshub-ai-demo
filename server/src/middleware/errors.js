export class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    Object.assign(this, { status, code, fields });
  }
}

export const notFound = (req, res, next) => next(new HttpError(404, "not_found", "There is nothing at this address."));

// Every error leaves the API in the same shape: { error: { code, message, fields? } }
export function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message, fields: err.fields } });
  }
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: { code: "bad_json", message: "The request body is not valid JSON." } });
  if (err.type === "entity.too.large") return res.status(413).json({ error: { code: "too_large", message: "That is too much text. Shorten it and try again." } });
  console.error(err);
  res.status(500).json({ error: { code: "server_error", message: "Something went wrong on the server. Try again." } });
}
