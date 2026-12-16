# Big Plans push worker

Optional. Sends an empty push (no personal data) at the cron times so your
Home Screen planner can show a notification. The notification text is chosen
inside the planner's service worker. Setup is in the chat; the files are:

- `push.js` - the Worker code
- Secrets/vars: `VAPID_PRIVATE_JWK`, `VAPID_PUBLIC`, `VAPID_SUBJECT`, `ALLOW_ORIGIN`
- KV namespace binding: `SUBS`
- Cron triggers (UTC): `0 5 * * *`, `0 12 * * *`, `0 18 * * *`
