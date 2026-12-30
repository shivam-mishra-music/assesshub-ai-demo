# AI use and cost

## AI tools used

| Tool | Used for |
|---|---|
| Groq, `openai/gpt-oss-120b`, on the hosted Render demo | Three jobs inside the app: understand the note, write the recommendation, match questions. Configured in `render.yaml` at $0.15 / $0.60 per 1M input / output tokens |
| Google Gemini, `gemini-3.1-flash-lite`, the local default in `server/.env.example` | The same three jobs when run locally |
| `openai/gpt-oss-120b` | Earlier live evaluation. Five runs averaged 1,835 input and 1,825 output tokens, with an estimated cost of $0.00190 per run at the configured rates. See the [report](TEST_REPORT_ai.md). |
| OpenAI Codex | Reviewed the implementation, updated consent and recommendation logic, and added browser and API regression tests |
| Claude, by Anthropic | Helped design and write the code, interface, tests and these documents |

The browser starts in rules mode. Choosing **Start with AI** or checking **Use live AI** enables live requests for the current demo in this tab, including after a refresh. The provider can be changed in `server/.env`. No key is in the code.

## Calls in one run

| Step | AI calls |
|---|---|
| Read a free-text note | 1 |
| Recommend | 1 |
| Each reworded question | 1 |
| Supplied question asked exactly, pricing, guarantees, client names, security | 0 |
| Scoring, report, handover, page refresh | 0 |

A failed call is retried once. A session stops at 40 calls.

## Estimated cost of one complete run

**Hosted demo (Groq, `openai/gpt-oss-120b`):** about $0.0019 per run, measured over five runs (1,835 input and 1,825 output tokens on average).

**Local default (Gemini):**

This assumes one note, one recommendation and three reworded questions, on the paid tier.

| | Tokens | Price per 1M | Cost |
|---|---|---|---|
| Input | about 3,200 | $0.25 | $0.0008 |
| Output, including thinking | 500 to 4,000 | $1.50 | $0.0008 to $0.0060 |
| **Total** | | | **$0.0015 to $0.007** |

- **These are estimates, not measurements.** Input comes from real prompt lengths at four characters a token. Output is a range, because thinking tokens vary.
- Prices are from the [Gemini API pricing page](https://ai.google.dev/gemini-api/docs/pricing), checked on 29 December 2026. Hosting is not included.
- **Run details** in the app shows measured tokens and time for the current run. `npm run evaluate` with a key writes measured averages to `docs/TEST_REPORT_ai.md`.

## Data

Only the visitor's requirement, their questions and approved text are sent to the provider. Assessment answers and scores never are. The Gemini free tier may use inputs to improve Google's products, so use it with fictional data only.
