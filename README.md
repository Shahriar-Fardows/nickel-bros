# nickel-bros

**English** · [বাংলা](README.bn.md)

The Nickel Bros admin panel and its API — one repo, two folders.

```
nickel_bros/   Next.js 16 admin panel + page editor   → Vercel
server/        Express + MongoDB API                   → Render
```

These were two separate repos once, so the frontend and the API had to be
pushed apart and the two halves of one change lived in two places. Now **one
push deploys both** — Vercel only watches `nickel_bros/`, Render only watches
`server/`.

---

## Running it

One command:

```bash
npm run nbros
```

Both come up, in one terminal, each line tagged with which of them wrote it.

`nbros` is in all three `package.json` files, and the script works out the repo
root from its own location rather than the working directory — so the root,
`nickel_bros/` and `server/` all do the same thing. `npm run dev` at the root
is the same command.

| | |
|---|---|
| `npm run nbros` | API + site |
| `npm run nbros api` | the API only (5000) |
| `npm run nbros site` | the site only (3000) |

On a first run with no `node_modules`, it installs them.

Two things it deliberately will **not** do:

- **It never kills what is already on a port.** If something answers on 3000 or
  5000 it leaves it alone, says so, and starts only the other one. A dev server
  you have had running all afternoon is not this script's to end.
- **It never writes a `.env`.** If one is missing it names it and stops — the
  API will not start without a database URL, and dying quietly three seconds in
  is a worse way to learn that.

| URL | What |
|---|---|
| `http://localhost:3000` | public site |
| `http://admin.localhost:3000` | admin panel |
| `http://localhost:5000/api/v1` | API |

The other root commands: `npm run build` · `npm run lint` · `npm run typecheck`
· `npm test` · `npm run check` (all four in order) · `npm run seed`.

---

## How deployment works

| Part | Host | Root directory | Deploy trigger |
|---|---|---|---|
| Admin panel | Vercel | `nickel_bros` | push to `main` |
| API | Render | `server` | push to `main` |

Both services watch **this same repo**. Each ignores changes outside its own
folder, so editing the README alone rebuilds nothing.

> **One-time setup:** Root Directory has to be set in each dashboard, or Vercel
> will look for a Next.js app at the repo root and not find one. The steps are
> in [DEPLOY.md](DEPLOY.md).

---

## Running the two halves separately

Two terminals — the API first, since the panel depends on it.

```powershell
cd server; npm install; npm run dev
```

```powershell
cd nickel_bros; npm install; npm run dev
```

| | URL |
|---|---|
| Admin panel | http://localhost:3000 |
| API | http://localhost:5000/api/v1 |
| API docs | http://localhost:5000/api/v1/docs |

`server/.env` and `nickel_bros/.env.local` are not in git and never will be. On
a new machine the two have to be written by hand.

---

## Inside the repo

| Folder | What is in it |
|---|---|
| `nickel_bros/app/dashboard/` | every admin screen |
| `nickel_bros/app/dashboard/website-pages/[id]/` | the page editor — tree, live preview, settings panel |
| `nickel_bros/lib/sections.ts` | the section library. A new layout means one entry here and one renderer |
| `nickel_bros/components/site/SectionRenderer.tsx` | how the public site draws each section |
| `server/src/models/` | Mongoose schemas |
| `server/src/routes/` | API routes |

The section schema, the renderer and the settings panel all run off
`lib/sections.ts`, so a new section needs no form written for it.

---

## The map (Map Points screen)

`nickel_bros/app/dashboard/map-points/` — an admin picks a listing and clicks
the map to drop a pin. The pin is the House's `currentLocation.lat/lng`, and
the website reads it from `GET /houses/map`.

The map runs on either of two engines with the same pin, cluster and popup
design (`components/map/mapShared.ts`):

| Env (`nickel_bros/.env.local` + Vercel) | Result |
|---|---|
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` empty | OpenStreetMap (Leaflet) — free, no key |
| Key set, `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` empty | Google Maps, Google's ordinary look |
| Key + Map ID | Google Maps, styled for Nickel Bros |

**Google Maps setup, once:**

1. A project in Google Cloud → billing → enable **Maps JavaScript API**
2. Create an API key → *Application restrictions* = Websites:
   `localhost:3000/*`, `nickel-bros.vercel.app/*`, and later the live domain
3. **Map Styles** → Create style → *Import JSON* → paste
   `nickel_bros/lib/map-style.json` → save
4. **Map Management** → Create Map ID (JavaScript, Vector) → attach that style
5. Put both values in `.env.local`, add them in Vercel, then **redeploy**
   (`NEXT_PUBLIC_*` is baked in at build time)

Changing the map's colours later needs no code: editing the style in the Cloud
Console changes both the admin panel and the website.

---

## Before you start work

- Run `npm test` in `server/` whenever the API changes.
- `.env`, `uploads/`, `admin-credentials.txt`, `node_modules`, `.vercel` —
  never commit these. The root `.gitignore` catches them, but a glance at
  `git status` before `git add -A` is the safer habit.
- The editor is desktop-only. The rest of the dashboard is responsive.

---

## The old repos

The history is kept, as an archive:

- `Hoski-Media/nickel_bros` — the frontend, up to the merge
- `Shahriar-Fardows/nickel_bros_server` — the API, up to the merge

Nothing is pushed to those any more. New work all happens here.
