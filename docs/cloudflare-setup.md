# Cloudflare setup status — 2026-12-02

## Already live (no action needed)
| Service | Resource | Notes |
|---|---|---|
| Pages | `mew-pocket` → `mew-pocket.pages.dev` | direct-upload, `_worker.js` advanced mode |
| Workers | `mewpocket-watchman` | cron every minute, revives dead sessions |
| KV | `WATCHMAN_STATE`, `catbox-supabase-backup` | watchman state + off-site backups |
| Tunnel | `supabase.mew-pocket.de5.net` etc. | 3 connectors on the Supabase runner |
| Zone | `mew-pocket.de5.net` (Free plan) | DNS for api/supabase hosts |

## Done this session
- **Custom domain requested** for Pages: `mew-pocket.de5.net` → project
  `mew-pocket` (status: pending until the DNS record below exists).
- **Backup verification bug fixed** (`Supabase-Actions` @ `b6c9949`): KV
  eventual consistency made every snapshot push fail its 10-second read-back;
  now polls up to 60s, logs HTTP/byte diagnostics, and cleans up failed
  generations instead of orphaning ~11 MB chunks each.
- **64 orphaned chunks (~730 MB) purged** from `catbox-supabase-backup` KV.
- **`deploy-pages.yml`** added to `catbox-bot`: auto-deploys `public/` to
  Pages on every push once a token secret exists (see below).

## Needs you (2 minutes each — cannot be done via the current API tokens)
The wrangler OAuth token and the backup token are scope-limited
(pages/workers/KV only). These need one of: a dashboard click, or an API
token with the listed permission shared with me via the usual `.env` route.

1. **Finish the custom domain** — DNS → Records → add:
   `CNAME  mew-pocket  →  mew-pocket.pages.dev`  (Proxied: ON)
   (Or create an API token with **Zone → DNS → Edit** and I'll add it.)
2. **Connect Pages to GitHub natively** — the Pages project is direct-upload;
   Cloudflare rejects attaching a Git source to it. Two options:
   - *Native*: install the **Cloudflare GitHub App**
     (Dash → Workers & Pages → mew-pocket → Settings → Git integration... or
     Create new project → Connect to Git), then connect repo
     `iamoxyg3nnn-cloud/catbox-bot`, root dir `public`, no build command.
     After that, `deploy-pages.yml` can be deleted.
   - *Via Actions (already wired)*: create an API token with
     **Account → Cloudflare Pages → Edit**, add it as the repo secret
     `CLOUDFLARE_API_TOKEN` in `catbox-bot`. Deploys then happen on every
     push touching `public/**`.
3. **Optional free-tier extras** (one "Edit zone" token unlocks all, or click
   them in the dashboard):
   - **Always Use HTTPS** + **Automatic HTTPS Rewrites** (SSL/TLS → Edge
     Certificates)
   - **Bot Fight Mode** (Security → Bots)
   - **Email Routing** (Email → enable; free forwarding to Gmail)
   - **Web Analytics** (Analytics → Web Analytics; free, needs a JS snippet —
     I can wire it into the frontend once a token exists)

## Why not R2 for backups?
R2 requires a payment card on file even on the free tier; KV does not — that
is why the backup system targets KV (see `cloudflare-backup.sh` header).
