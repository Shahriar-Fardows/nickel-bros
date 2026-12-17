# Nickel Bros — Server (API)

[English](README.md) · **বাংলা**

MERN stack-এর backend। Node + Express + MongoDB (Mongoose), ESM syntax।
এই API একই সাথে **public website** আর **admin panel** — দুটোকেই serve করে।

Base URL: `http://localhost:5000/api/v1`
**API docs: `http://localhost:5000/api/v1/docs`** (interactive, try-it-out সহ)

---

## Quick start

```bash
npm install
cp .env.example .env
npm run seed
npm run dev
```

| Script | কাজ |
| --- | --- |
| `npm run dev` | watch mode-এ server চালু |
| `npm start` | production mode |
| `npm run seed` | শুধু super admin + global settings বানায় (re-run safe, কোনো demo content নেই) |
| `npm test` | doc drift check + in-memory MongoDB-তে full API smoke test (57 checks) |
| `npm run docs:check` | শুধু doc drift check — সব live route documented কিনা |

Seed admin credential `.env`-এর `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` থেকে আসে।
প্রথম login-এর পর panel থেকে password বদলে `admin-credentials.txt` ফাইলটা মুছে দিও।

### MongoDB Atlas + DNS

`mongodb+srv://` URI-তে driver একটা SRV lookup করে, আর Node সেটা c-ares দিয়ে সরাসরি
network adapter-এর DNS server-এ পাঠায় — OS resolver ব্যবহার করে না। এই মেশিনের adapter DNS
`127.0.0.1`-এ সেট করা (কোনো local DNS proxy) আর সেটা চলছে না, তাই `querySrv ECONNREFUSED` আসছিল।
`src/config/db.js` এখন boot-এর সময় একবার SRV probe করে; fail করলে `DNS_SERVERS` (default 8.8.8.8, 1.1.1.1)
-এ switch করে নেয়। স্থায়ী সমাধান চাইলে Windows-এর adapter DNS ঠিক করে দিও।

---

## Folder structure

```
server/
├── src/
│   ├── config/        env, db, constants
│   ├── docs/          OpenAPI spec (schema model থেকে auto-derive হয়)
│   ├── models/        18টা Mongoose model
│   ├── controllers/   factory.js (generic CRUD) + per-resource controller
│   ├── routes/        crudRouter.js + per-resource route, index.js-এ mount
│   ├── middlewares/   auth, validate (zod), error, upload (multer)
│   ├── utils/         ApiError, response, asyncHandler, apiFeatures, token, slug, storage, seed
│   ├── validators/    zod schema
│   ├── app.js         express app (middleware chain)
│   └── server.js      DB connect + listen + graceful shutdown
├── uploads/           hosted media (gitignored)
└── tests/             docs.test.mjs (drift guard) + smoke.test.mjs
```

**Request flow:** `route → auth → validate → controller → model → response`
কোনো magic নেই — একদম standard Express layering।

---

## API documentation

Server চালু থাকলে **`/api/v1/docs`** — Swagger UI, প্রতিটা endpoint-এর parameter,
request body, response shape আর error code সহ। ব্রাউজার থেকেই "Try it out" দিয়ে
call করা যায়; উপরের **Authorize** বাটনে login-এর access token বসালে protected
endpoint-ও test করা যাবে।

Raw spec: **`/api/v1/docs/openapi.json`** — Postman / Insomnia-তে import করা যায়,
বা এটা থেকে সরাসরি frontend-এর API client generate করা যায়।

| ফাইল | কী আছে |
| --- | --- |
| `src/docs/schemaFromModel.js` | Mongoose schema → OpenAPI schema converter |
| `src/docs/components.js` | সব model-এর schema + shared parameter / error response |
| `src/docs/paths.js` | সব endpoint; ১০টা plain-CRUD resource একটাই generator থেকে আসে |
| `src/docs/openapi.js` | spec assemble + উপরের overview লেখা |

### Doc কখনো পুরনো হবে না — দুইভাবে আটকানো

1. **Model schema auto-derive** — `House`-এ নতুন field যোগ করলে doc-এ নিজে থেকেই আসে,
   হাতে লেখা response schema বলে কিছু নেই, তাই drift-ও নেই।
2. **`npm run docs:check`** — live Express router আর OpenAPI spec মিলিয়ে দেখে।
   Undocumented route থাকলে, বা spec-এ এমন route থাকলে যেটা আর নেই, fail করে।
   এটা `npm test`-এর প্রথম ধাপ।

```
live routes: 128
documented operations: 128
OK: every route is documented and every documented route exists.
```

নতুন endpoint যোগ করলে `src/docs/paths.js`-এ ওটা লিখতেই হবে — নাহলে test pass করবে না।
নতুন model হলে `src/docs/components.js`-এর `MODELS`-এও একটা entry লাগবে; model-এ নতুন
field যোগ করলে কিছুই লাগে না, schema ওখান থেকেই derive হয়।

---

## Response format

সব endpoint একই shape ফেরত দেয়, তাই frontend-এ একটাই handler লাগে।

```jsonc
// success
{ "success": true, "message": "Success", "data": {}, "meta": { "total": 42, "page": 1, "limit": 20, "totalPages": 3 } }

// error
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "..." }] }
```

### List query params (সব list endpoint-এ কাজ করে)

| Param | উদাহরণ | কাজ |
| --- | --- | --- |
| `page`, `limit` | `?page=2&limit=12` | pagination (limit max 100) |
| `sort` | `?sort=-createdAt,price` | multi-field sort |
| `fields` | `?fields=title,slug,price` | projection |
| `search` | `?search=craftsman` | model-এর search field-গুলোতে regex |
| operator | `?price[gte]=50000&price[lte]=120000` | `gte gt lte lt in ne` |
| filter | `?region=bc-lower-mainland&status=draft` | সরাসরি field match |

---

## Auth

Access token (15m) JSON-এ আসে → frontend memory-তে রাখো, `Authorization: Bearer <token>` header-এ পাঠাও।
Refresh token (30d) httpOnly cookie-তে যায় → `POST /auth/refresh` দিয়ে access token renew।
Public signup নেই — admin user শুধু admin panel থেকে বানানো যায়।

| Role | পারে |
| --- | --- |
| `super_admin` | সব, user management সহ |
| `admin` | সব content + delete + user management |
| `editor` | content create/update, delete পারে না, user list পারে না |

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

| Method | Endpoint | নোট |
| --- | --- | --- |
| GET | `/media` | `?type=image&folder=projects` |
| POST | `/media` | multipart `files[]` + `folder` + `alt` (max 20 file) |
| GET | `/media/folders` | folder list + count (library sidebar) |
| PATCH · DELETE | `/media/:id` | alt/folder/tag edit · file + thumbnail সহ delete |

**Image hosting** — সব file এই server-এই থাকে, কোনো external CDN নেই।

```
uploads/<folder>/<YYYY>/<MM>/mars-bomber-a1b2c3d4e5f6.jpg      original
uploads/<folder>/<YYYY>/<MM>/thumb/mars-bomber-a1b2c3d4e5f6.webp  640px webp
```

| জিনিস | কীভাবে |
| --- | --- |
| Filename | sanitize + random suffix — collision নেই, overwrite নেই |
| Folder | `folder` field দিয়ে (`projects`, `houses`, `team`…), তারপর year/month — এক folder-এ হাজার file জমে না |
| Thumbnail | sharp দিয়ে 640px webp, শুধু raster image-এ (SVG/video/PDF বাদ) |
| Dimension | sharp থেকে `width`/`height` DB-তে save হয় — frontend layout shift ছাড়াই render করতে পারে |
| Serve | `GET /uploads/...`, production-এ 1 year immutable cache |
| Delete | DB row + original + thumbnail একসাথে, uploads/ এর বাইরে path হলে refuse |
| Limit | 20 file/request, `UPLOAD_MAX_MB` (default 200MB) |

Production-এ `PUBLIC_URL=https://api.nickelbros.com` সেট করতে হবে — নাহলে upload হওয়া file-এর URL
request host থেকে বানানো হয়, যা reverse proxy-র পিছনে ভুল হতে পারে।
`uploads/` folder deploy-এ persistent volume-এ রাখতে হবে, নইলে redeploy-তে সব image মুছে যাবে।

### Home sales

| Method | Endpoint | নোট |
| --- | --- | --- |
| GET | `/houses` | listing grid, filter/search সহ |
| GET | `/houses/map` | public map: region প্রতি একটা pin (zone-এর `mapPin`), তার published house আর count |
| GET | `/houses/filters` | region / type / price range facet |
| GET | `/houses/:idOrSlug` | detail page |
| PATCH | `/houses/:id/view` | view counter |
| POST · PATCH · DELETE | `/houses`, `/houses/:id` | admin |
| GET | `/calculator/zones` | destination dropdown |
| POST | `/calculator/estimate` | move cost estimate |
| CRUD | `/calculator/admin/zones` | rate table admin থেকে editable |

### Industrial

| Method | Endpoint | নোট |
| --- | --- | --- |
| GET | `/projects` | case study list |
| GET | `/projects/flagship` | ৪টা hero project |
| GET | `/projects/facets` | sector + year filter |
| GET | `/projects/:idOrSlug` | case study detail |
| CRUD | `/services` | `?division=industrial&isConsulting=true` |
| CRUD | `/equipment` | fleet (dolly, jack, barge) |

### Shared content

`/posts` · `/categories` · `/events` · `/clients` · `/testimonials` · `/team` · `/locations` · `/pages` · `/banner-tags` · `/training-materials` · `/museum-projects`

প্রতিটাতে একই ৭টা route:

```
GET    /            list (public শুধু published দেখে, admin draft-ও দেখে)
GET    /:idOrSlug   single
POST   /            create            (editor+)
PATCH  /reorder     { items: [{ id, order }] }
PATCH  /bulk-status { ids: [], status: "published" }
PATCH  /:id         update            (editor+)
DELETE /:id         delete            (admin+)
```

### Forms

| Method | Endpoint | নোট |
| --- | --- | --- |
| POST | `/leads` | public form (rate limited 20/hour) |
| GET · PATCH · DELETE | `/leads`, `/leads/:id` | admin CRM view |
| POST | `/leads/:id/notes` | internal note |
| POST | `/subscribers` | newsletter signup (idempotent) |
| GET | `/subscribers/unsubscribe/:token` | one-click unsubscribe |
| GET | `/subscribers` | admin list |
| GET | `/subscribers/export` | CSV — `?region=&interest=` |

---

## Data model অনুযায়ী কোন requirement কোথায়

| Meeting-এর requirement | কোথায় handle হয়েছে |
| --- | --- |
| Industrial আর residential আলাদা রাখা | সব content model-এ `division: industrial \| residential \| both` |
| Consulting / feasibility আগে থেকে দেখানো | `Service.isConsulting` + `journeyStage` |
| Factory-to-foundation journey | `Service.journeyStage` + `journeyStageLabel` (ordered timeline) |
| ৪টা flagship project | `Project.isFlagship` → `/projects/flagship` |
| Case study: problem / solution / client | `Project.challenge / solution / result / client` |
| Dollies-not-SPMT differentiator | `Equipment.differentiator` |
| Boeing, PCL, Kiewit logo + MoT / Indigenous relation | `Client.kind = client \| partner \| community \| certification` |
| Buyer বনাম developer messaging | `House.audience` + `/pages` (developer education page) |
| Winners page (demolition থেকে বাঁচানো) | `House.savedFromDemolition`, `estimatedCo2Saved` |
| Move cost calculator (simple, scalable) | `DeliveryZone` + `/calculator/estimate` — range + exclusions + contact-sales flag |
| Region-ভিত্তিক new-home notification | `Subscriber.regions` + `/subscribers/export?region=` |
| 1-866-BROS + ৩টা local number | `Setting.tollFreeNumber` + `Location.phone` |
| EN + FR | প্রতিটা text field `{ en, fr }` |
| Real-time-এ নতুন project publish | সব model-এ `status` + `/bulk-status` |
| Per-page SEO | সব content-এ `seo` sub-document + `Setting.defaultSeo` |
| Homepage-এ hybrid client bridge | `Page.sections` — free-form block list, schema change ছাড়াই নতুন section |

---

## Calculator কীভাবে কাজ করে

Meeting-এ ঠিক হয়েছিল — **simple রাখো, কিন্তু scalable বানাও**। তাই:

```
destination (postal code / province)
    → DeliveryZone match (longest postal prefix wins, তারপর province)
    → baseFee
    + (distance − includedKm) × perKmRate        [দুই প্রান্তে lat/lng থাকলে]
    + size tier flatAddOn
    × size tier multiplier
    × storey multiplier
    + surcharges (ferry, over-width…)
    → max(total, minCharge)
    → ± rangePercent  ⇒ low / estimate / high
```

Response-এ সবসময় `exclusions`, `note`, `disclaimer` আর `contactSales: true` থাকে — মানে এটা quote নয়, ballpark।
Zone না মিললে price দেখায় না, সরাসরি sales-এ পাঠায়।
পুরো rate table admin panel থেকে editable, তাই algorithm complex করতে code change লাগবে না।

---

## যা এখনো বাকি (পরের phase)

| আইটেম | কেন এখন করা হয়নি |
| --- | --- |
| Email sending (lead notification, subscriber confirm) | provider (Resend / SendGrid / Campaigns) ঠিক হয়নি |
| Region-ভিত্তিক automated new-home campaign | email provider-এর উপর নির্ভরশীল |
| Auto-translate fallback (EN/FR-এর বাইরে) | client এখনো ভাষা confirm করেনি |
| Password reset via email | উপরের email service লাগবে |
| Responsive variant (একাধিক size) | এখন original + একটা thumbnail; দরকার হলে storage.js-এ size array যোগ করলেই হবে |
