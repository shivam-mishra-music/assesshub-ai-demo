# Deployment

One Node process serves the API and the built client, so any Node or Docker host works.

## Node host, such as Render or Railway

| Setting | Value |
|---|---|
| Build command | `npm run setup && npm run build` |
| Start command | `npm start` |
| Node version | 22.13 or later |
| Environment | `LLM_API_KEY`, set in the host's dashboard. The host usually sets `PORT` |
| Health check | `/api/health` |

## Docker

```bash
docker build -t assesshub-ai-demo .
docker run -p 8000:8000 --env-file server/.env assesshub-ai-demo
```

## Before sharing a link

- Keep the repository private. The starter pack names clients for internal use only.
- Set a spending cap with the AI provider.
- Sessions are lost on redeploy unless `DB_PATH` points to a persistent disk. That is fine for a demo.
- The rate limiter trusts one proxy in front of the app. Change `trust proxy` in `server/src/app.js` if your host uses more.
