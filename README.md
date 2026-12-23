# Big Plans

A personal planner and journal: a Home Screen web app in plain HTML, CSS and JavaScript, hosted on GitHub Pages.
Live at https://5v4s5ys2hh-crypto.github.io/Planner-/

Help for the owner (update the Worker, new phone, AI problems): https://5v4s5ys2hh-crypto.github.io/Planner-/worker/

## Rules it follows
- Works without Claude or any paid plan. Everything runs on accounts the owner has (GitHub, Cloudflare, free AI keys).
- Free tiers only. No keys in this public code; keys live in Cloudflare, Variables and Secrets.
- The owner's data is never lost: phone, cloud save (own Worker), 31 end-of-day copies, backup file, merge, undo.
- Reminders never land at prayer times (Riyadh). Separate from City Boi and Culture Club.

## How to change it
Edit the files directly; there is no build step. `index.html` is the page and most screens, `js/` holds the rest,
`sw.js` is the offline part and the notification texts.
For every release change the version in two places: `V` in `sw.js` and "App version" in `index.html`.
Phones only fetch the new version when `V` changes. Then commit and push to `main`.

`worker/push.js` is the Cloudflare Worker (AI, cloud save, notifications). See `worker/README.md`.

The year pages (word, vision, about me, goals) belong to `S.bookY`. From 1 January of a later year the Planner tab
offers a fresh book and keeps the old one in `S.years`.
