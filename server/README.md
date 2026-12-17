# Nickel Bros — Server (API)

**English** · [বাংলা](README.bn.md)

The backend of the MERN stack. Node + Express + MongoDB (Mongoose), ESM syntax.
This one API serves both the **public website** and the **admin panel**.

Base URL: `http://localhost:5000/api/v1`
**API docs: `http://localhost:5000/api/v1/docs`** (interactive, with try-it-out)

---

## Quick start

```bash
npm install
cp .env.example .env
npm run seed
npm run dev
```

| Script | What it does |
| --- | --- |
| `npm run dev` | start the server in watch mode |
| `npm start` | production mode |
| `npm run seed` | creates only the super admin + global settings (safe to re-run, no demo content) |
| `npm test` | doc drift check + a full API smoke test against an in-memory MongoDB (57 checks) |
| `npm run docs:check` | the doc drift check alone — whether every live route is documented |

The seed admin credentials come from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`
in `.env`. After the first login, change the password from the panel and delete
the `admin-credentials.txt` file.

### MongoDB Atlas + DNS

With a `mongodb+srv://` URI the driver does an SRV lookup, and Node sends that
through c-ares straight to the network adapter's DNS server rather than the OS
resolver. This machine's adapter DNS is set to `127.0.0.1` — a local DNS proxy —
and that is not running, which is where `querySrv ECONNREFUSED` was coming from.
`src/config/db.js` now does one SRV probe at boot and, if it fails, switches to
`DNS_SERVERS` (8.8.8.8 and 1.1.1.1 by default). The permanent fix is to correct
the adapter DNS in Windows.

---

## Folder structure

```
server/
├── src/
│   ├── config/        env, db, constants
│   ├── docs/          OpenAPI spec (derived from the schema models)
│   ├── models/        18 Mongoose models
│   ├── controllers/   factory.js (generic CRUD) + per-resource controllers
│   ├── routes/        crudRouter.js + per-resource routes, mounted in index.js
│   ├── middlewares/   auth, validate (zod), error, upload (multer)
│   ├── utils/         ApiError, response, asyncHandler, apiFeatures, token, slug, storage, seed
│   ├── validators/    zod schemas
│   ├── app.js         express app (middleware chain)
│   └── server.js      DB connect + listen + graceful shutdown
├── uploads/           hosted media (gitignored)
└── tests/             docs.test.mjs (drift guard) + smoke.test.mjs
```

**Request flow:** `route → auth → validate → controller → model → response`.
No magic — plain Express layering.

---

## API documentation

With the server running, **`/api/v1/docs`** is a Swagger UI covering every
endpoint's parameters, request body, response shape and error codes. You can
call them from the browser with "Try it out"; put a login access token into
**Authorize** at the top and the protected endpoints work too.

The raw spec is at **`/api/v1/docs/openapi.json`** — importable into Postman or
Insomnia, or usable to generate a frontend API client directly.

| File | What is in it |
| --- | --- |
| `src/docs/schemaFromModel.js` | Mongoose schema → OpenAPI schema converter |
| `src/docs/components.js` | every model's schema + shared parameters and error responses |
| `src/docs/paths.js` | every endpoint; the ten plain-CRUD resources come from one generator |
| `src/docs/openapi.js` | assembles the spec and writes the overview at the top |

### Two things keep the docs from going stale

1. **Model schemas are derived.** Add a field to `House` and it appears in the
   docs by itself. There is no hand-written response schema, so there is
   nothing to drift.
2. **`npm run docs:check`** compares the live Express router against the
   OpenAPI spec. It fails on an undocumented route, and on a documented route
   that no longer exists. It is the first step of `npm test`.

```
live routes: 128
documented operations: 128
OK: every route is documented and every documented route exists.
```

A new endpoint has to be written into `src/docs/paths.js` or the test will not
pass. A new model needs an entry in `MODELS` in `src/docs/components.js` as
well; a new field on a model needs nothing, because the schema is derived.

---

## Response format

Every endpoint returns the same shape, so the frontend needs one handler.

```jsonc
// success
{ "success": true, "message": "Success", "data": {}, "meta": { "total": 42, "page": 1, "limit": 20, "totalPages": 3 } }

// error
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "..." }] }
```

### List query params (these work on every list endpoint)

| Param | Example | What it does |
| --- | --- | --- |
| `page`, `limit` | `?page=2&limit=12` | pagination (limit maxes at 100) |
| `sort` | `?sort=-createdAt,price` | multi-field sort |
| `fields` | `?fields=title,slug,price` | projection |
| `search` | `?search=craftsman` | regex across the model's search fields |
| operator | `?price[gte]=50000&price[lte]=120000` | `gte gt lte lt in ne` |
| filter | `?region=bc-lower-mainland&status=draft` | direct field match |

---

## Auth

The access token (15m) comes back in JSON — keep it in frontend memory and send
it as `Authorization: Bearer <token>`. The refresh token (30d) goes into an
httpOnly cookie; `POST /auth/refresh` renews the access token with it. There is
no public signup — admin users are created from the admin panel only.

| Role | Can |
| --- | --- |
| `super_admin` | everything, user management included |
| `admin` | all content + delete + user management |
| `editor` | create and update content; cannot delete, cannot list users |

---

## API map

### Auth & admin

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/auth/login` | public (rate limited 10/15min) |
| POST | `/auth/refresh` | cookie |
| POST | `/auth/logout` | public |
| GET · PATCH | `/auth/me` | any logged-in |
| PATCH | `/auth/change-password` | any logged-in |
| GET · POST | `/users` | admin+ |
| GET · PATCH · DELETE | `/users/:id` | admin+ |
| PATCH | `/users/:id/password` | admin+ |
| GET | `/dashboard/stats` | any logged-in |
| GET · PATCH | `/settings` | GET public · PATCH admin+ |

### Media library

| Method | Endpoint | Note |
| --- | --- | --- |
| GET | `/media` | `?type=image&folder=projects` |
| POST | `/media` | multipart `files[]` + `folder` + `alt` (20 files max) |
| GET | `/media/folders` | folder list + counts (the library sidebar) |
| PATCH · DELETE | `/media/:id` | edit alt/folder/tags · delete with file and thumbnail |

**Image hosting** — every file lives on this server. There is no external CDN.

```
uploads/<folder>/<YYYY>/<MM>/mars-bomber-a1b2c3d4e5f6.jpg      original
uploads/<folder>/<YYYY>/<MM>/thumb/mars-bomber-a1b2c3d4e5f6.webp  640px webp
```

| Thing | How |
| --- | --- |
| Filename | sanitised + random suffix — no collisions, no overwrites |
| Folder | by the `folder` field (`projects`, `houses`, `team`…), then year/month, so no one folder collects thousands of files |
| Thumbnail | 640px webp via sharp, raster images only (no SVG, video or PDF) |
| Dimensions | `width`/`height` from sharp are saved to the DB, so the frontend can render without layout shift |
| Serving | `GET /uploads/...`, with a one-year immutable cache in production |
| Delete | DB row + original + thumbnail together; refuses any path outside `uploads/` |
| Limits | 20 files per request, `UPLOAD_MAX_MB` (200MB by default) |

In production `PUBLIC_URL=https://api.nickelbros.com` has to be set, or an
uploaded file's URL is built from the request host, which is wrong behind a
reverse proxy. The `uploads/` folder has to sit on a persistent volume in the
deploy, or a redeploy takes every image with it.

### Home sales

| Method | Endpoint | Note |
| --- | --- | --- |
| GET | `/houses` | the listing grid, with filtering and search |
| GET | `/houses/map` | public map: one pin per region (the zone's `mapPin`), with its published houses and a count |
| GET | `/houses/filters` | region / type / price range facets |
| GET | `/houses/:idOrSlug` | detail page |
| PATCH | `/houses/:id/view` | view counter |
| POST · PATCH · DELETE | `/houses`, `/houses/:id` | admin |
| GET | `/calculator/zones` | destination dropdown |
| POST | `/calculator/estimate` | move cost estimate |
| CRUD | `/calculator/admin/zones` | the rate table, editable from the admin panel |

### Industrial

| Method | Endpoint | Note |
| --- | --- | --- |
| GET | `/projects` | case study list |
| GET | `/projects/flagship` | the four hero projects |
| GET | `/projects/facets` | sector + year filters |
| GET | `/projects/:idOrSlug` | case study detail |
| CRUD | `/services` | `?division=industrial&isConsulting=true` |
| CRUD | `/equipment` | the fleet (dollies, jacks, barges) |

### Shared content

`/posts` · `/categories` · `/events` · `/clients` · `/testimonials` · `/team` · `/locations` · `/pages` · `/banner-tags` · `/training-materials` · `/museum-projects`

Each has the same seven routes:

```
GET    /            list (public sees published only, admin sees drafts too)
GET    /:idOrSlug   single
POST   /            create            (editor+)
PATCH  /reorder     { items: [{ id, order }] }
PATCH  /bulk-status { ids: [], status: "published" }
PATCH  /:id         update            (editor+)
DELETE /:id         delete            (admin+)
```

### Forms

| Method | Endpoint | Note |
| --- | --- | --- |
| POST | `/leads` | public form (rate limited 20/hour) |
| GET · PATCH · DELETE | `/leads`, `/leads/:id` | admin CRM view |
| POST | `/leads/:id/notes` | internal note |
| POST | `/subscribers` | newsletter signup (idempotent) |
| GET | `/subscribers/unsubscribe/:token` | one-click unsubscribe |
| GET | `/subscribers` | admin list |
| GET | `/subscribers/export` | CSV — `?region=&interest=` |

---

## Where each requirement lives in the data model

| Requirement from the meeting | Where it is handled |
| --- | --- |
| Keeping industrial and residential apart | `division: industrial \| residential \| both` on every content model |
| Showing consulting / feasibility up front | `Service.isConsulting` + `journeyStage` |
| The factory-to-foundation journey | `Service.journeyStage` + `journeyStageLabel` (an ordered timeline) |
| Four flagship projects | `Project.isFlagship` → `/projects/flagship` |
| Case study: problem / solution / client | `Project.challenge / solution / result / client` |
| The dollies-not-SPMT differentiator | `Equipment.differentiator` |
| Boeing, PCL, Kiewit logos + MoT / Indigenous relationships | `Client.kind = client \| partner \| community \| certification` |
| Buyer versus developer messaging | `House.audience` + `/pages` (the developer education page) |
| Winners page (saved from demolition) | `House.savedFromDemolition`, `estimatedCo2Saved` |
| Move cost calculator (simple, scalable) | `DeliveryZone` + `/calculator/estimate` — a range, exclusions and a contact-sales flag |
| New-home notifications by region | `Subscriber.regions` + `/subscribers/export?region=` |
| 1-866-BROS + three local numbers | `Setting.tollFreeNumber` + `Location.phone` |
| EN + FR | every text field is `{ en, fr }` |
| Publishing a new project in real time | `status` on every model + `/bulk-status` |
| Per-page SEO | an `seo` sub-document on all content + `Setting.defaultSeo` |
| The hybrid client bridge on the homepage | `Page.sections` — a free-form block list, so a new section needs no schema change |

---

## How the calculator works

The meeting settled it: **keep it simple, but build it to scale**. So:

```
destination (postal code / province)
    → match a DeliveryZone (longest postal prefix wins, then province)
    → baseFee
    + (distance − includedKm) × perKmRate        [when both ends have lat/lng]
    + the size tier's flatAddOn
    × the size tier's multiplier
    × the storey multiplier
    + surcharges (ferry, over-width…)
    → max(total, minCharge)
    → ± rangePercent  ⇒ low / estimate / high
```

The response always carries `exclusions`, `note`, `disclaimer` and
`contactSales: true` — meaning this is a ballpark, not a quote. With no zone
match it shows no price and sends the visitor to sales. The whole rate table is
editable from the admin panel, so making the algorithm more involved needs no
code change.

---

## Still to do (next phase)

| Item | Why not yet |
| --- | --- |
| Sending email (lead notifications, subscriber confirmations) | the provider (Resend / SendGrid / Campaigns) is not settled |
| Automated new-home campaigns by region | depends on the email provider |
| Auto-translate fallback (beyond EN/FR) | the client has not confirmed the languages |
| Password reset by email | needs the email service above |
| Responsive variants (several sizes) | today it is the original plus one thumbnail; a size array in storage.js is all it would take |
