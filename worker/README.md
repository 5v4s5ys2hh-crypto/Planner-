# Big Plans push worker

Optional. Sends an empty push (no personal data) at the cron times so your
Home Screen planner can show a notification. The notification text is chosen
inside the planner's service worker. Setup is in the chat; the files are:

- `push.js` - the Worker code
- Secrets/vars: `VAPID_PRIVATE_JWK`, `VAPID_PUBLIC`, `VAPID_SUBJECT`, `ALLOW_ORIGIN`
- KV namespace binding: `SUBS`
- One cron trigger: `0 * * * *` (hourly). The worker only sends at Riyadh hours in `SEND_HOURS` (optional text variable, default `1,4,6,8,10,11,13,14,16,18,19,20,21,23`).
