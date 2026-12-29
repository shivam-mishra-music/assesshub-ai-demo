# Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["React app<br/>six stages"]
  end
  subgraph Server["Express server"]
    MW["Middleware<br/>rate limit, validation"]
    DIS["Discovery"]
    REC["Recommendation"]
    QA["Assistant"]
    SCO["Assessment scoring"]
    HAN["Handover"]
    GUA["Guardrails"]
    LLM["LLM client<br/>timeout, retry, schema check"]
  end
  KB[("Approved facts<br/>and FAQs")]
  KEY[("Questions and<br/>answer key")]
  DB[("Sessions<br/>SQLite")]
  EXT["LLM provider"]

  UI -->|"JSON over HTTP"| MW
  MW --> DIS & REC & QA & SCO & HAN
  DIS & REC & QA --> LLM --> EXT
  DIS & REC --> GUA
  REC & QA --> KB
  SCO --> KEY
  MW --> DB
```

The workbook is the source of truth. `server/scripts/build-knowledge.js` converts it to JSON, so changing an approved answer means editing the workbook and running `npm --prefix server run knowledge`.

## Where things are

| Path | Job |
|---|---|
| `server/src/routes` | Endpoints and the shape each one accepts |
| `server/src/controllers` | One function per endpoint: call services, save, reply |
| `server/src/services` | All the logic |
| `server/src/middleware` | Session loading, validation, one error format |
| `client/src/stages` | One file per stage |
| `client/src/components` | Shared pieces, such as the bubble and the progress rail |

## Decisions

**The model chooses, code speaks.** For questions, the model returns entry IDs and nothing else, so it can pick the wrong answer but cannot invent one. For recommendations it does write sentences, because the rationale must fit the prospect. Each sentence must link to an approved fact, quote a need the prospect stated, and contain no banned claim or unfamiliar number.

**Retrieval without a vector database.** There are 12 short approved entries. Keyword search ranks them, and the model sees all 12, so retrieval can't hide the right one. With a few hundred entries I would embed them, store the vectors in SQLite or Postgres, and send the top ten. Only `retrieve()` in `knowledge.js` would change.

**Rules before AI for sensitive topics.** Pricing, guarantees, integrations, client names, security, answer keys and injection attempts are matched before any model call. That is cheaper, and it means a persuasive prompt can't change the outcome.

**Scoring is arithmetic.** The same answers must always give the same score, and a recruiter must be able to check it by hand.

**A fallback at every AI step.** The client gives up after a timeout and one retry. The rules then produce the same data shape, labelled as rules on screen.

**One session document.** Each session is one JSON document in SQLite, and every reply returns all of it. The browser holds only the session ID and unsent answers, so refresh and back both work.

**A fixed workflow, not an agent.** The stages are known in advance. An agent would add cost and unpredictability for no gain.

## Security

- The API key stays on the server. It is never sent to the browser or written to a log.
- The answer key is read by one file. Tests check that no response contains it before submission.
- Every request body is validated with Zod. Unknown sessions, bad JSON and oversized bodies get a clear error.
- Limits are 120 requests a minute for each address, and 40 AI calls for each session.
- Visitor text goes to the model as data, separate from instructions. The output schema allows only known IDs or checked sentences.

## Growing it

- Move sessions to Postgres. The server then holds no state and can run as several copies.
- Add embeddings when the knowledge base outgrows one prompt.
- Move knowledge editing to an admin screen with an approval step.
- Log redirected questions. They show which FAQ to write next.
