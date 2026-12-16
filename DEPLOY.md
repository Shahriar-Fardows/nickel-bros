# Nickel Bros — deployment

**English** · [বাংলা](DEPLOY.bn.md)

Both halves are live.

| Part | Host | Link |
|---|---|---|
| Admin panel (`nickel_bros/`) | Vercel | **https://nickel-bros.vercel.app** |
| API (`server/`) | Render | **https://nickel-bros-api.onrender.com** |
| API docs | Render | https://nickel-bros-api.onrender.com/api/v1/docs |
| Database | MongoDB Atlas | `cluster0.k9z3ham.mongodb.net/nickelbros` |

Source: **`Shahriar-Fardows/nickel-bros`** — one repo, both halves. Vercel
builds `nickel_bros/`, Render builds `server/`, and a push to `main` deploys
whichever of the two it touched.

The old repos (`Hoski-Media/nickel_bros`, `Shahriar-Fardows/nickel_bros_server`)
are kept for history only and no longer deploy anything.

---

## One-time setup on each host

Both services watch the same repo, so each has to be told which folder is its
root. Without it Vercel looks for a Next.js app at the repo root and fails the
build.

**Vercel** — Project → Settings → Git

1. Repository: `Shahriar-Fardows/nickel-bros`
2. Root Directory: `nickel_bros`
3. Tick **Include files outside the root directory** only if a build ever needs
   something from the repo root. It does not today.

**Render** — Service → Settings

1. Repository: `Shahriar-Fardows/nickel-bros`
2. Root Directory: `server`
3. Build Command `npm install`, Start Command `npm start` (unchanged)

Environment variables on both services are unaffected by the move — they live
on the host, not in the repo.

Sign in with the credentials in `server/.env` (`SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD`). **Change that password** from Users & Roles.

---

## Why the API is not on Vercel

`server/src/utils/storage.js` resizes uploads with `sharp` and writes them to
`UPLOAD_DIR`. Vercel's filesystem is ephemeral, so every uploaded photo would
disappear on the next cold start, taking the media gallery, listing photos and
print sheets with it. Render can mount a real disk, so it hosts the API.

---

## ⚠️ Two live limitations

### 1. Uploaded images do not persist yet

Render's **free** plan cannot mount a disk, so `UPLOAD_DIR` currently points at
`/tmp/uploads`. Everything else works, but any photo uploaded through the admin
panel is lost when the service restarts or redeploys.

To fix, once a card is on file at <https://dashboard.render.com/billing>:

1. Service → **Settings** → change plan to **Starter** (~$7/mo)
2. Service → **Disks** → add a disk, mount path `/var/data/uploads`, 5 GB
3. Service → **Environment** → set `UPLOAD_DIR` to `/var/data/uploads`

The service does not need recreating, and `server/render.yaml` already
describes exactly this shape for a future blueprint deploy.

### 2. The free service sleeps

After 15 minutes idle the API sleeps; the next request takes ~30 seconds while
it wakes. The admin panel will look like it is hanging on that first load. The
Starter plan removes this too.

---

## Notes

- **Cross-domain cookies.** The refresh token is an httpOnly cookie with
  `SameSite=None; Secure`, so it works between `nickel-bros.vercel.app` and
  `nickel-bros-api.onrender.com` — verified with a full page reload in
  Chromium. Safari, and any browser set to block third-party cookies, will drop
  it and log the admin out on refresh. The fix, if it comes up: proxy the API
  through the Vercel domain with a `rewrites` rule so the cookie is first-party.
- **CORS.** `CLIENT_URLS` on Render is `https://nickel-bros.vercel.app`. Adding
  a custom domain later means adding it there too, comma separated.
- **Secrets.** `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` on Render were
  generated fresh for production — the development ones never left this machine.
  `MONGO_URI` was copied from `server/.env`. Nothing secret is in either repo.
- **Redeploying.** A push to `main` is the normal route and covers both. For a
  manual frontend deploy — `NEXT_PUBLIC_*` values are baked in at build time,
  so changing one in Vercel needs a rebuild to take effect:

```bash
cd "F:/Shahriar/hoski/reckel bros/nickel_bros" && npx vercel deploy --prod
```

- **A push that touches only one folder rebuilds only that service.** Editing
  this file rebuilds neither.
