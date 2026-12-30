# AssessHub · Interactive hiring demo

[**Launch the live demo**](https://assesshub-ai-demo.onrender.com) · [Four-minute walkthrough](docs/DEMO_SCRIPT.md) · [AI evaluation](docs/TEST_REPORT_ai.md) · [AI tools and cost](docs/AI_AND_COST.md)

Explore a frontline hiring decision from both sides. Describe a role, review the recommended assessment, then answer six questions as a candidate. Switch to the employer report to see which skills the sample covers and what to ask in an interview.

![AssessHub landing page with live AI and built-in rules options](docs/images/landing.png)

## Try the retail scenario

1. Choose **Retail** under **Try a hiring scenario**. Review the store associate brief and select **Recommend an assessment**.
2. Select **Take the sample**, answer the six questions and open the employer report. The chart compares your results with a fictional candidate’s scores.
3. Ask a product question, then save a simulated handover. The handover stays in the demo. Nobody receives a message.

![Employer report comparing a store associate’s sample score of 2 out of 6 with a fictional candidate across three skills](docs/images/employer-report.png)

## Architecture

```mermaid
flowchart TD
    Browser["React app"] <-->|HTTPS| API["Express API on Render"]
    API <--> DB[("SQLite sessions and handovers")]
    API --> Guide["Hiring brief, recommendations and Q&A"]
    API --> Score["Scoring and employer report"]
    Guide --> Facts["Approved facts and FAQs"]
    Guide -.->|With consent| AI["Groq"]
    Score --> Key["Server-side answer key"]
```

The demo starts with built-in rules. If you opt in, Groq can process fictional hiring briefs and product questions. The server checks generated recommendations against approved facts and uses rules when a response fails validation. Scoring and handover run without AI.

[Architecture decisions](docs/ARCHITECTURE.md) · [API reference](docs/API.md) · [Rules-only evaluation](docs/TEST_REPORT_fallback.md)

## Run it

Needs Node.js 20 or later. Use 22.13 or later to keep sessions across restarts.

```bash
npm run setup
npm run build
npm start
```

Open http://localhost:8000.

**Configure live AI.** Copy `server/.env.example` to `server/.env`, put your key in `LLM_API_KEY`, and restart. The default is Google Gemini, which has a free tier. OpenAI, Groq and any other OpenAI-compatible endpoint also work. The hosted demo on Render uses Groq with `openai/gpt-oss-120b` (see `render.yaml`).

Choose **Start with AI** on the landing page or enable **Use live AI** on the requirement or product questions screen. Refreshing the same tab keeps your choice. Restarting the demo or selecting a new employer clears it. The whole journey works with built-in rules when AI is off.

Use fictional data only. Keep `server/.env`, the starter workbook, local databases and dependency folders out of Git.

For development, run `npm run dev` from the project root after setup. Open the Local URL printed by Vite (usually http://localhost:5173). This command starts both services and assigns the API a free local port. Press Ctrl+C to stop both. The separate `dev:server` and `dev:client` commands still work with the API on port 8000.

## What the AI does, and what it doesn't

| Stage | AI | Code |
|---|---|---|
| Requirement | Extracts role, volume, challenge and skills from free text | Drops anything not in the text. Asks for what is missing |
| Recommendation | Links the prospect's words to approved facts and writes the reasons | Fixes the product and the journey. Rejects unsupported wording |
| Assessment and report | Nothing | Scores on the server |
| Product questions | Picks which approved answer fits, or none | Shows that answer word for word |
| Handover | Nothing | Builds it from stored values |

## Tests

| Command | What it runs |
|---|---|
| `npm test` | 73 tests: deterministic logic, and the full API against a fake model that can time out, rate-limit or lie |
| `npm run test:e2e` | Builds the client and runs ten Playwright tests with installed Google Chrome, a local mock provider and an in-memory database |
| `npm run test:live` | 3 tests against the real model. Skipped without a key |
| `npm run check:ai` | One small call that shows whether the key works, and the provider's reason if not |
| `npm run evaluate` | The five scenarios, ten FAQs and other question sets. Writes a report to `docs/` |

Result without AI ([full report](docs/TEST_REPORT_fallback.md)):

| Check | Result |
|---|---|
| Five scenarios: recommendation, rationale, free text, scoring, handover | 5/5 each |
| Ten supplied FAQs | 10/10 |
| Unknown and sensitive questions redirected | 6/6 |
| Prompt injection and answer-key requests refused | 4/4 |
| Held-out rewordings and unknown questions | 4/15 |
| Questions given a wrong answer, across all sets | 0/48 |

Keyword search redirected the unfamiliar paraphrases. The [earlier live evaluation](docs/TEST_REPORT_ai.md) used `openai/gpt-oss-120b` and recorded 14/15 on that set and 3/5 for rationale coverage. It predates the recommendation and FAQ changes. The development question from that set has since informed a fix, so treat it as regression coverage in future runs.

The CLI commands `test:live`, `check:ai` and `evaluate` can contact the configured provider directly and incur charges. Use `LLM_API_KEY='' npm run evaluate` for a local evaluation on macOS or Linux.

## Documents

- [Architecture and decisions](docs/ARCHITECTURE.md)
- [API reference](docs/API.md)
- [AI use and cost](docs/AI_AND_COST.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Demo script](docs/DEMO_SCRIPT.md)

## Known limits

- The FAQ answers are marked draft in the starter pack. AssessHub's product team should approve them before customers see them.
- The wording check is a list of banned claims. It catches the ones the pack forbids, but an unusual phrasing of a new claim could pass.
- Role classification uses word lists first, so an unusual frontline title triggers a question to the prospect.
- "High volume" has no official threshold. Under 50 hires a month adds a point to confirm. The 50 is an assumption.
- It is in English only, and has no login.
- The interview questions and discussion topics in the report were written for this demo.

## Next steps

1. Get the FAQ answers approved, then add the questions prospects ask that currently redirect.
2. Collect contact details with consent, and send the handover to the CRM.
3. Add communication to the sample, since prospects ask for it.

The original workbook stays local. To regenerate the JSON files, place the supplied workbook at `server/data/starter-pack.xlsx` and run `npm --prefix server run knowledge`. The checked-in JSON is sufficient to run the demo.
