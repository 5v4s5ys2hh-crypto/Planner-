# Glass islands

The planner itself is plain HTML. This folder builds the few parts drawn with Liquid Glass UI
(bilalgursen/liquid-glass, MIT; see `src/components/liquid-glass.LICENSE`) into one script and
one stylesheet, `dist/glass.js` and `dist/glass.css`, which `index.html` loads. `dist/` is
committed because the planner is served as static files.

- **Bottom tab bar**: `GlassTabs`. Each section is its icon; the selected one adds its word.
- **Drive backup messages**: `GlassToaster` toasts for outcomes (backed up, nothing found, errors).
  Progress lines ending in "…" stay in the Settings status line.
- **Restoring from Drive**: a `GlassDialog` alert asks before replacing this device's data.

The page talks to it through `window.PlannerGlass` (`nav`, `toast`, `confirm`). Until the script
has loaded, or without it, the planner keeps its own tab bar and the browser's confirm.

`src/components/liquid-glass/` is copied unchanged from the reviewed copy in the
`liquid-glass` skill and must not be edited. To rebuild after changing `src/main.tsx` or
`src/glass.css`:

```bash
cd glass && npm ci && npm run build
```
