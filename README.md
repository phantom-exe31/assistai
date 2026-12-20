# AssistAI

AI customer-support platform by Phantom.exe: a chatbot that answers from a company knowledge base, keeps conversation history, offers human escalation, and includes an admin dashboard.

```
assistai/
  web/      React + Tailwind front end (chat + admin), deployed to GitHub Pages
  server/   Node + Express API that holds the AI key and talks to the AI service
```

## Why there is a server
Anything in a front end can be read by visitors, so an AI API key can never live there. The browser only talks to your server; the server keeps the key in environment variables and calls the AI service.

## Three modes (set in `server/.env`)
| `AI_PROVIDER` | What it does |
| --- | --- |
| `mock` (default) | No key needed. Replies with the best-matching knowledge-base entry. Good for demos and testing. |
| `openai` | Any OpenAI-compatible service: set `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`. Several providers offer free tiers; check current limits and terms yourself. |
| `anthropic` | Anthropic API: set `AI_API_KEY` and `AI_MODEL` (leave `AI_BASE_URL` empty). |

If a provider is selected without its settings, the server falls back to mock mode and says so in the log.

## How answers are produced
1. The question (plus the previous one) is matched against knowledge-base entries by keyword.
2. The best matches are placed in the system prompt with strict instructions: answer only from them, never invent policies, prices or contacts, and add a marker when a human is needed.
3. The server strips the marker and tells the front end to offer escalation. A customer asking for a human also triggers escalation.
Keyword matching is simple and English-friendly; vector search is a possible upgrade.

## Run locally
```bash
cd server && cp .env.example .env     # set ADMIN_TOKEN to 16+ random characters
npm install && npm run dev            # API on http://localhost:3001

cd ../web && cp .env.example .env
npm install && npm run dev            # site on http://localhost:5173
```
The admin dashboard is at `/#admin` and asks for your `ADMIN_TOKEN`.

## Storage
- Default: a local JSON file `server/data/db.json` (git-ignored). Fine on your laptop.
- Supabase: run `server/supabase/schema.sql`, then set `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`. Tables have Row Level Security with no policies, so only the server (service-role key) can access them. The service-role key must only ever live in the server's environment.

## Deploy
**Front end (GitHub Pages):** push to `main`, set Settings → Pages → Source to GitHub Actions, and add a repository Variable `VITE_API_URL` with your API's public URL.

**API (e.g. Render free web service):** root directory `server`, build `npm install`, start `npm start`. Add environment variables in the dashboard (never in the repo): `ADMIN_TOKEN`, `FRONTEND_ORIGIN=https://<username>.github.io`, the AI settings, and Supabase settings. Notes for free hosting: the server sleeps when idle so the first request can take about a minute, and its disk is temporary, so use Supabase to keep data.

## Security notes
- Secrets are only in server environment variables; `.env` is git-ignored; `.env.example` holds no real values.
- CORS only allows `FRONTEND_ORIGIN`. Chat is rate-limited (20/min per IP), message length is capped, history sent to the model is capped.
- The admin API stays disabled unless `ADMIN_TOKEN` is 16+ characters. It is a single shared token, suitable for a personal demo; a business product should use real admin accounts.
- Conversation IDs are random and act as the customer's access key to their own history. Do not collect sensitive personal data in the chat, and tell customers the conversation is stored.
- Costs: each chat message calls a paid or limited API. Keep rate limits on and watch your usage.
