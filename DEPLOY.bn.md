# Nickel Bros — deployment

[English](DEPLOY.md) · **বাংলা**

দুই অর্ধেকই লাইভ।

| অংশ | Host | লিংক |
|---|---|---|
| Admin panel (`nickel_bros/`) | Vercel | **https://nickel-bros.vercel.app** |
| API (`server/`) | Render | **https://nickel-bros-api.onrender.com** |
| API docs | Render | https://nickel-bros-api.onrender.com/api/v1/docs |
| Database | MongoDB Atlas | `cluster0.k9z3ham.mongodb.net/nickelbros` |

Source: **`Shahriar-Fardows/nickel-bros`** — একটাই repo, দুই অর্ধেক। Vercel
`nickel_bros/` build করে, Render `server/`, আর `main`-এ push করলে যেটায় হাত পড়েছে
সেটাই deploy হয়।

পুরোনো repo দুটো (`Hoski-Media/nickel_bros`, `Shahriar-Fardows/nickel_bros_server`)
শুধু history-র জন্য রাখা, ওগুলো থেকে আর কিছু deploy হয় না।

---

## প্রতিটা host-এ একবারের setup

দুটো service-ই একই repo দেখে, তাই প্রত্যেককে বলে দিতে হবে কোন folder তার root।
নাহলে Vercel repo-র root-এ Next.js app খুঁজবে আর build fail করবে।

**Vercel** — Project → Settings → Git

1. Repository: `Shahriar-Fardows/nickel-bros`
2. Root Directory: `nickel_bros`
3. **Include files outside the root directory** তখনই টিক দেবে যদি কখনো build-এর
   জন্য repo root-এর কিছু লাগে। আজ লাগে না।

**Render** — Service → Settings

1. Repository: `Shahriar-Fardows/nickel-bros`
2. Root Directory: `server`
3. Build Command `npm install`, Start Command `npm start` (অপরিবর্তিত)

দুটো service-এর environment variable এই সরানোয় প্রভাবিত হয়নি — ওগুলো host-এ
থাকে, repo-তে নয়।

Login করো `server/.env`-এর credential দিয়ে (`SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD`)। **ঐ password বদলে ফেলো** Users & Roles থেকে।

---

## API কেন Vercel-এ নয়

`server/src/utils/storage.js` `sharp` দিয়ে upload resize করে আর `UPLOAD_DIR`-এ
লেখে। Vercel-এর filesystem ephemeral, তাই প্রতিটা upload করা ছবি পরের cold
start-এ হারিয়ে যেত — সাথে media gallery, listing photo আর print sheet-ও।
Render সত্যিকারের disk mount করতে পারে, তাই API ওখানে।

---

## ⚠️ লাইভে দুটো সীমাবদ্ধতা

### ১. Upload করা ছবি এখনো টেকে না

Render-এর **free** plan disk mount করতে পারে না, তাই `UPLOAD_DIR` এখন
`/tmp/uploads`-এ। বাকি সব কাজ করে, কিন্তু admin panel দিয়ে upload করা যেকোনো ছবি
service restart বা redeploy হলেই চলে যায়।

ঠিক করতে, <https://dashboard.render.com/billing>-এ card যোগ হলে:

1. Service → **Settings** → plan বদলে **Starter** (~$7/mo)
2. Service → **Disks** → disk যোগ করো, mount path `/var/data/uploads`, 5 GB
3. Service → **Environment** → `UPLOAD_DIR` = `/var/data/uploads`

Service নতুন করে বানাতে হবে না, আর `server/render.yaml`-এ ভবিষ্যতের blueprint
deploy-এর জন্য ঠিক এই আকারটাই লেখা আছে।

### ২. Free service ঘুমিয়ে পড়ে

১৫ মিনিট idle থাকলে API ঘুমায়; পরের request-টায় জাগতে ~৩০ সেকেন্ড লাগে। ঐ প্রথম
load-এ admin panel আটকে আছে বলে মনে হবে। Starter plan এটাও সরিয়ে দেয়।

---

## নোট

- **Cross-domain cookie।** Refresh token একটা httpOnly cookie,
  `SameSite=None; Secure` — তাই `nickel-bros.vercel.app` আর
  `nickel-bros-api.onrender.com`-এর মধ্যে কাজ করে; Chromium-এ full page reload
  দিয়ে যাচাই করা। Safari, আর third-party cookie block করা যেকোনো browser, এটা
  ফেলে দেবে আর refresh-এ admin logout হয়ে যাবে। দরকার হলে সমাধান: Vercel domain
  দিয়ে API-টা `rewrites` rule-এ proxy করা, যাতে cookie first-party হয়।
- **CORS।** Render-এ `CLIENT_URLS` = `https://nickel-bros.vercel.app`। পরে custom
  domain যোগ করলে ওখানেও comma দিয়ে যোগ করতে হবে।
- **Secret।** Render-এর `JWT_ACCESS_SECRET` আর `JWT_REFRESH_SECRET` production-এর
  জন্য নতুন করে বানানো — development-এর দুটো এই মেশিন ছাড়েনি। `MONGO_URI`
  `server/.env` থেকে copy করা। কোনো repo-তে কোনো secret নেই।
- **Redeploy।** `main`-এ push-ই স্বাভাবিক পথ আর দুটোই ঢাকে। হাতে frontend deploy
  করতে হলে — `NEXT_PUBLIC_*` value build-এর সময় bake হয়, তাই Vercel-এ একটা
  বদলালে কাজে লাগাতে rebuild লাগবে:

```bash
cd "F:/Shahriar/hoski/reckel bros/nickel_bros" && npx vercel deploy --prod
```

- **একটা folder ছুঁয়ে push করলে শুধু সেই service rebuild হয়।** এই ফাইল বদলালে
  কোনোটাই হয় না।
