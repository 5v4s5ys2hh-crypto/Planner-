# Big Plans push worker

Optional. Sends an empty push (no personal data) at the cron times so your
Home Screen planner can show a notification. The notification text is chosen
inside the planner's service worker. The parts are:

- `push.js` - the Worker code
- Secrets/vars: `VAPID_PRIVATE_JWK`, `VAPID_PUBLIC`, `VAPID_SUBJECT`, `ALLOW_ORIGIN`
- KV namespace binding: `SUBS`
- One cron trigger: `*/5 * * * *` (every 5 minutes, needed for the reminder times; `0 * * * *` gives the hourly ones only). The worker only sends at Riyadh hours in `SEND_HOURS` (optional text variable, default `1,4,6,8,10,11,13,14,16,18,19,20,21,23`).

## AI (tarot, coach, weekly challenge, welcome line)

- Secrets (Settings → Variables and Secrets, type **Secret**): `GEMINI_KEY` (Google AI Studio, free), `GROQ_KEY` (console.groq.com, free) and `OPENROUTER_KEY` (openrouter.ai, free models only). Big Plans uses its own keys, separate from City Boi's.
- Optional binding `AI` (Workers AI) is the last backup.
- Order: the app's pick for that part (Settings → Which AI answers), then Gemini → Groq → OpenRouter → Cloudflare.
- Optional text variables: `GEMINI_MODEL`, `GROQ_MODEL`, `AI_DAILY` (default 80 per day per device code).
- `GET /ai/<code>` answers `{ready:[...]}` so the app can show which keys are set. It never returns a key.

## Free AI models change
Companies retire free models every few months. Version 3 of this Worker copes by itself: it tries the usual names, and when they
are gone it asks each company which models exist today and uses a free one (OpenRouter: only ids ending in `:free`).
To force a model, add a Text variable: `GEMINI_MODEL`, `GROQ_MODELS`, `OR_MODELS` or `CF_MODEL` (comma lists).
To update the code later, open the help page (`worker/` in the app's address), which has a copy button.
