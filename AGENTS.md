# URL Shortener

Next.js App Router, React, Tailwind and shadcn. The home page lists the five newest links. Anyone with access can create links and view recent ones.

## Run locally

Use Node 24 and npm 11. From the repository root, copy .env.example to .env if missing, run npm ci, then npm run dev. Use npm run lint and npm run build before npm start. For a busy port use npm run dev -- -p 3100 and adjust the base URL.

- DATABASE_PATH defaults to ./data/url.db. Relative paths use the working directory.
- NEXT_PUBLIC_BASE_URL is the public origin without a trailing slash. Set it before building.
- BACKUP_DIR defaults to ./backups.

## Storage and rules

Never commit .env, data/, SQLite files or backups. Keep the database on persistent local disk. The first request opens better-sqlite3, enables WAL and creates the Url table and index. Schema changes to existing databases need explicit migrations. Visits increment atomically during redirect.

Run npm run db:backup against an existing database. SQLite online backup works while the app runs. UTC filenames are url-YYYY-MM-DD-HHmm.db. Repeating within one minute updates that snapshot. Only the newest 14 matching files are retained. Schedule daily and copy backups off-host at deployment.

## Deploy

Live at **https://url-shortner.abdokarchaoui.com** (public, no password). Deployed 2026-12-14.

| What | Value |
|---|---|
| Server | Oracle `side-projects`, 51.170.138.158, SSH alias `side` (ARM, Ubuntu, Node 24) |
| DNS | Cloudflare A record `url-shortner` → 51.170.138.158, grey cloud |
| App folder | `/home/deploy/url-shortner` (user `deploy`) |
| pm2 | `url-shortner` = `npm start -- -H 127.0.0.1 -p 3220` (cwd = app folder) |
| pm2 backup job | `url-shortner-backup` = `npm run db:backup`, `--cron-restart "0 3 * * *"` (daily 03:00 server time; shows "stopped" between runs, that is normal). The server has no `cron`. |
| Port | 3220 (localhost only) |
| Server `.env` | `/home/deploy/url-shortner/.env` (chmod 600): `DATABASE_PATH=/home/deploy/data/url-shortner/url.db`, `BACKUP_DIR=/home/deploy/backups/url-shortner`, `NEXT_PUBLIC_BASE_URL=https://url-shortner.abdokarchaoui.com` |
| Database | `/home/deploy/data/url-shortner/url.db` (outside the app folder, survives deploys) |
| Backups | `/home/deploy/backups/url-shortner/` (newest 14 kept). Not copied off the server yet. |
| Caddy | block `url-shortner.abdokarchaoui.com { reverse_proxy 127.0.0.1:3220 }`; backup before the change: `/etc/caddy/Caddyfile.bak-url-shortner-20261214-194303` |
| Build tools | `build-essential` was installed on the server (for native modules) |

### Auto-deploy (GitHub Actions)

- Repo `https://github.com/abdok10/URL-Shortner` (public), branch `master`.
- A push to `master` that changes code (`app/`, `components/`, `lib/`, `actions/`, `scripts/`, configs, `package*.json`, the workflow) runs `.github/workflows/deploy.yml`. Docs-only pushes don't deploy. "Run workflow" button in the Actions tab for a manual run.
- The workflow: lint + build check on GitHub → upload the source (`git archive`) → on the server, unpack into `~/url-shortner-new`, copy the live `.env`, `npm ci`, `npm run build` (better-sqlite3 is native, so the real build runs on the ARM server) → swap folders (old one kept as `~/url-shortner-prev`) → `pm2 restart url-shortner` → health check on 127.0.0.1:3220; if it fails, the previous folder is put back (failed one kept as `~/url-shortner-failed`) → check the public URL and one CSS file.
- Secrets: `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`. Key comment `github-actions-url-shortner`, line in `/home/deploy/.ssh/authorized_keys` (with `restrict`); backup before: `authorized_keys.bak-before-gha-url-shortner`.
- Revoke: delete that key line on the server + delete the two GitHub secrets.

### Manual redeploy (fallback)

From the repo on Windows (Git Bash):

```bash
git archive --format=tar.gz HEAD | ssh side 'sudo -u deploy bash -c "cd ~ && rm -rf url-shortner-new && mkdir url-shortner-new && tar -xzf - -C url-shortner-new && cp url-shortner/.env url-shortner-new/ && cd url-shortner-new && npm ci && npm run build && cd ~ && rm -rf url-shortner-prev && mv url-shortner url-shortner-prev && mv url-shortner-new url-shortner && pm2 restart url-shortner"'
```

## Current state

Deployed and working (see Deploy). Tested 2026-12-14 in a browser on the live site: create a link, open it (307 to the original URL), visit counter +1; prefetch does not count as a visit. Server backup ran once by hand.
An old untracked test database (11 links from 2024) is kept at data/legacy-url.db on Abdo's PC only. Not imported.

Not done yet: copying backups off the server.

## Decisions

2026-12-14: Supabase project was gone. Switched to a SQLite file on our own server, dropped Prisma for better-sqlite3 and upgraded Next to 16.5.1.
2026-12-14: Deployed on side-projects as url-shortner.abdokarchaoui.com (name chosen by Abdo), fully public (Abdo's choice; a password on the home page was offered against spam/phishing abuse). Build runs on the server because better-sqlite3 is native. Daily backup via pm2 cron because the server has no cron.
