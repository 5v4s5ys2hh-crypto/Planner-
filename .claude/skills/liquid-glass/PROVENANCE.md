# Provenance

This is a hardened copy of the `liquid-glass` skill from the `liquid-glass-main` archive (bilalgursen/liquid-glass, MIT).

## Changes from the upstream skill

- The component files are bundled in `vendor/liquid-glass/`, copied unchanged from the archive's `src/components/liquid-glass/`. Upstream installs them with `npx shadcn add https://liquidglass.onemorethink.dev/r/<item>.json`, which fetches unreviewed, mutable code at install time.
- `vendor/SHA256SUMS` pins those files. The skill checks them before copying.
- Every remote install command, docs URL and `llms-full.txt` pointer is removed from `SKILL.md` and `references/`. New rules forbid fetching them.
- UI SDK is installed with `--save-exact` at `0.1.0-beta.13`, the version in the archive's lockfile.
- Nothing else changed: the usage guidance and the component code are upstream's.

## Audit notes

- No hidden characters, encoded payloads, prompt-injection wording, credential access or exfiltration in the skill or the vendored components. The components make no network calls; the only browser read is `navigator.language`.
- Not audited: the internals of `@ui-sdk/core` and `@ui-sdk/react` (beta, third-party). Review them before you trust them.
- The archive's site code (not bundled here) loads an analytics script from v.akalan.dev and uses `latest`/nightly dependencies. That does not affect this skill.

## Updating

Do not pull new versions automatically. To update: take a new archive, re-audit `src/components/liquid-glass/`, copy it over `vendor/liquid-glass/`, then regenerate the checksums with `cd vendor && find liquid-glass -type f | sort | xargs sha256sum > SHA256SUMS`.
