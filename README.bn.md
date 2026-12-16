# nickel-bros

[English](README.md) · **বাংলা**

Nickel Bros-এর admin panel আর তার API — একটাই repo, দুটো folder।

```
nickel_bros/   Next.js 16 admin panel + page editor   → Vercel
server/        Express + MongoDB API                   → Render
```

আগে এ দুটো আলাদা repo ছিল, তাই frontend আর API আলাদা আলাদা push করতে হতো এবং
একটা change-এর দুই অর্ধেক দুই জায়গায় থাকত। এখন **একটা push-এ দুটোই deploy হয়** —
Vercel শুধু `nickel_bros/` দেখে, Render শুধু `server/` দেখে।

---

## চালানো

একটা command:

```bash
npm run nbros
```

দুটোই ওঠে, এক terminal-এ, প্রতিটা line-এর পাশে কার output তা লেখা থাকে।

`nbros` repo-র তিনটে `package.json`-এই আছে আর script নিজের অবস্থান থেকে root
বের করে — তাই root, `nickel_bros/`, `server/` যেখান থেকেই দাও, একই কাজ।
Root থেকে `npm run dev`-ও একই জিনিস।

| | |
|---|---|
| `npm run nbros` | API + site |
| `npm run nbros api` | শুধু API (5000) |
| `npm run nbros site` | শুধু site (3000) |

প্রথমবার `node_modules` না থাকলে নিজেই `npm install` চালায়।

দুটো জিনিস এটা **করে না**:

- **চালু port বন্ধ করে না।** 3000 বা 5000-এ কিছু সাড়া দিলে ওটাকে ছেড়ে দেয়,
  জানিয়ে দেয়, আর বাকিটা চালু করে। সারাদিন ধরে চলা dev server এই script-এর
  বন্ধ করার জিনিস নয়।
- **`.env` লেখে না।** না থাকলে কোনটা নেই তা বলে থেমে যায় — database URL
  ছাড়া API উঠবে না, আর তিন সেকেন্ড পরে চুপচাপ মরে যাওয়াটা সেটা জানার খারাপ উপায়।

| URL | কী |
|---|---|
| `http://localhost:3000` | public site |
| `http://admin.localhost:3000` | admin panel |
| `http://localhost:5000/api/v1` | API |

বাকি root command: `npm run build` · `npm run lint` · `npm run typecheck`
· `npm test` · `npm run check` (চারটেই পরপর) · `npm run seed`।

---

## Deploy কীভাবে কাজ করে

| Part | Host | Root directory | Deploy trigger |
|---|---|---|---|
| Admin panel | Vercel | `nickel_bros` | `main`-এ push |
| API | Render | `server` | `main`-এ push |

দুটো service-ই **এই একই repo** watch করে। একেকটা নিজের folder-এর বাইরের change
উপেক্ষা করে, তাই শুধু README বদলালে অযথা rebuild হয় না।

> **একবারের setup:** প্রতিটা dashboard-এ Root Directory বসাতে হবে, নইলে Vercel
> repo-র root-এ Next.js খুঁজবে আর পাবে না। ধাপগুলো [DEPLOY.bn.md](DEPLOY.bn.md)-এ।

---

## দুই অর্ধেক আলাদা করে চালানো

দুটো terminal লাগবে — API আগে, কারণ panel ওটার উপর নির্ভর করে।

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

`server/.env` আর `nickel_bros/.env.local` git-এ নেই এবং থাকবেও না। নতুন
machine-এ setup করলে ঐ দুটো হাতে বানাতে হবে।

---

## Repo-র ভেতরে

| Folder | কী আছে |
|---|---|
| `nickel_bros/app/dashboard/` | Admin-এর প্রতিটা screen |
| `nickel_bros/app/dashboard/website-pages/[id]/` | Page editor — tree, live preview, settings panel |
| `nickel_bros/lib/sections.ts` | Section library। নতুন layout মানে এখানে একটা entry + একটা renderer |
| `nickel_bros/components/site/SectionRenderer.tsx` | Public site প্রতিটা section কীভাবে আঁকে |
| `server/src/models/` | Mongoose schema |
| `server/src/routes/` | API route |

Section schema, renderer আর settings panel — তিনটাই `lib/sections.ts` থেকে
চলে, তাই নতুন section-এর জন্য আলাদা form লিখতে হয় না।

---

## Map (Map Points screen)

`nickel_bros/app/dashboard/map-points/` — admin listing বেছে map-এ click করে pin
বসায়; pin হলো House-এর `currentLocation.lat/lng`, website পড়বে `GET /houses/map` থেকে।

Map দুটো engine-এ চলে, একই pin/cluster/popup design (`components/map/mapShared.ts`):

| Env (`nickel_bros/.env.local` + Vercel) | ফল |
|---|---|
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` খালি | OpenStreetMap (Leaflet) — free, key লাগে না |
| Key আছে, `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` খালি | Google Maps, Google-এর সাধারণ look |
| Key + Map ID | Google Maps, Nickel Bros style |

**Google Maps setup, একবার:**

1. Google Cloud-এ project → billing → **Maps JavaScript API** enable
2. API key বানাও → *Application restrictions* = Websites: `localhost:3000/*`, `nickel-bros.vercel.app/*`, পরে website-এর domain
3. **Map Styles** → Create style → *Import JSON* → `nickel_bros/lib/map-style.json` paste করো → save
4. **Map Management** → Create Map ID (JavaScript, Vector) → ঐ style-টা এর সাথে যুক্ত করো
5. দুটো value `.env.local`-এ বসাও, Vercel-এও দাও, তারপর **redeploy** (`NEXT_PUBLIC_*` build-এ bake হয়)

Map-এর রঙ পরে বদলাতে code ছুঁতে হয় না — Cloud Console-এ style edit করলেই admin আর
website দুটোতেই বদলে যায়।

---

## কাজ করার আগে

- `npm test` চালাও `server/`-এ, API বদলালে।
- `.env`, `uploads/`, `admin-credentials.txt`, `node_modules`, `.vercel` —
  কখনো commit নয়। root `.gitignore` এগুলো আটকায়, কিন্তু `git add -A`-এর আগে
  `git status` একবার দেখে নেওয়াই নিরাপদ।
- Editor-টা desktop-only। Dashboard-এর বাকি অংশ responsive।

---

## পুরোনো repo

History রয়ে গেছে, archive হিসেবে:

- `Hoski-Media/nickel_bros` — frontend, merge-এর আগ পর্যন্ত
- `Shahriar-Fardows/nickel_bros_server` — API, merge-এর আগ পর্যন্ত

ঐ দুটোতে আর push হবে না। নতুন কাজ সব এখানে।
