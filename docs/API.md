# API

Live AI requires the request header `X-Allow-AI: true` on each extraction, requirement or question request. Omit the header to use rules. The server only includes a previous question as model context when that question also had permission. The health and config responses describe provider availability.

Base path `/api`. Requests and replies are JSON. Errors always look like this, with `fields` on validation errors:

```json
{ "error": { "code": "invalid_input", "message": "Check the highlighted answers.", "fields": { "volume": "Enter 1 or more." } } }
```

| Method and path | Body | Notes |
|---|---|---|
| `GET /health` | | AI on or off, and storage type |
| `GET /config` | | Scenarios, questions without the key, approved facts |
| `POST /sessions` | | Returns a new session with its `id` |
| `GET /sessions/:id` | | The whole session. Used after a refresh |
| `POST /sessions/:id/extract` | `{ "text" }` | Free text to a requirement. Not saved until confirmed |
| `PUT /sessions/:id/requirement` | Requirement, below | Saves it and recommends |
| `POST /sessions/:id/assessment` | `{ "answers": { "Q01": "B" } }` or `{ "useSample": true }` | All six answers needed |
| `POST /sessions/:id/questions` | `{ "question" }` | Adds an answer to `questions` |
| `POST /sessions/:id/handover` | `{ "nextStep": "trial", "note" }` | `trial`, `team` or `finish` |

The last four return the whole session.

**Requirement.** Only `role` is required. `null` means not provided.

```json
{
  "industry": "Retail", "role": "Store associate",
  "volume": 500, "volumeUnit": "hires", "volumePeriod": "month", "volumeIsEstimate": true,
  "challenge": "Interview consistency varies", "skills": ["Customer focus"],
  "confirmedFrontline": false
}
```

**Values worth knowing**

- `recommendation.status`: `ok`, `out_of_scope`, or `clarify`, which asks if the role is frontline. Send `confirmedFrontline: true` to continue.
- `recommendation.provenance`: `ai` or `rules` for each written part.
- `questions[].status`: `answered`, `partial` or `redirect`.
- `questions[].method`: `policy`, `exact`, `ai` or `retrieval`.
- `usage`: requests, failures, tokens, latency, estimated cost, and each call.

| Status | Codes |
|---|---|
| 400 | `bad_json` |
| 404 | `not_found`, `session_not_found` |
| 409 | `requirement_missing` |
| 413 | `too_large` |
| 422 | `invalid_input`, `incomplete_assessment` |
| 429 | `rate_limited` |
| 500 | `server_error` |
