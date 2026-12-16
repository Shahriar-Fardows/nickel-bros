# nickel-bros — working rules

[English](CLAUDE.md) · **বাংলা**

> পড়ার জন্য এই অনুবাদ। **যেটা আসলে প্রযোজ্য সেটা [CLAUDE.md](CLAUDE.md)** —
> দুটোয় অমিল হলে ওটাই ঠিক, আর এটা ঠিক করতে হবে।

একটা repo, দুটো program: `nickel_bros/`-এ Next site আর editor, `server/`-এ
Express API। API-র নিজস্ব নিয়ম এগুলোর উপরে `server/CLAUDE.md`-এ।

## Documentation দুই ভাষায়, ইংরেজিটা আগে

প্রতিটা লেখা document-এর **ইংরেজি ফাইলটাই আসল**, আর তার পাশে বাংলা mirror।

| | |
|---|---|
| `README.md` | ইংরেজি — GitHub এটাই দেখায়, এটাই মূল |
| `README.bn.md` | বাংলা mirror |

- দুটো ফাইলের একদম উপরে ভাষা বদলানোর লাইন:
  `**English** · [বাংলা](README.bn.md)` আর `[English](README.md) · **বাংলা**`
  — যেটাতে আছি সেটা bold, অন্যটা link।
- **একটা বদলালে দুটোই বদলাবে, একই commit-এ।** একটা হালনাগাদ আর অন্যটা পুরোনো —
  এটাই সবচেয়ে খারাপ অবস্থা, কারণ তখন কোনোটাকেই বিশ্বাস করা যায় না।
- এর মতো instruction ফাইলের বেলায় ইংরেজিটাই **প্রযোজ্য**; বাংলা mirror শুধু
  পড়ার জন্য, আর সেটা উপরে লেখা থাকে। অমিল হলে ইংরেজি জেতে।
- Auto-generated ফাইল অনুবাদ হয় না — `nickel_bros/AGENTS.md` লেখে `next dev`,
  আর `nickel_bros/README.md` framework-এর boilerplate।

এই repo-তে এখন যে জোড়াগুলো আছে: `README` · `DEPLOY` · `CLAUDE` ·
`server/README` · `server/CLAUDE`।

## চালানো

Repo-র যেকোনো জায়গা থেকে `npm run nbros` দুই অর্ধেকই চালু করে। কোনো port-এ
আগে থেকে কিছু সাড়া দিলে ওটায় হাত দেয় না, আর কখনো `.env` লেখে না। বিস্তারিত
[README.bn.md](README.bn.md)-এ।

## Commit-এর আগে

- Root-এ `npm run check` — typecheck, lint, build, আর server test, এই ক্রমে।
- `.env`, `uploads/`, `admin-credentials.txt`, `node_modules`, `.vercel` —
  কখনো commit নয়। Root `.gitignore` আটকায়, তবু `git status` দেখে নাও।
- `git add -A` নয় — যে ফাইলগুলোয় সত্যিই হাত পড়েছে শুধু সেগুলো stage করো।

## Data বদলানোর আগে দুটো কথা

- **Local development আর লাইভ site একই MongoDB ব্যবহার করে।**
  `admin.localhost:3000` থেকে save করা page সঙ্গে সঙ্গে লাইভ। আলাদা dev
  database নেই।
- **Upload-এর URL request host থেকে বানানো হয়।** localhost দিয়ে upload করা
  ফাইল `http://localhost:5000/...` URL নিয়ে জমা হয়, যা অন্য কারো কাছে ভাঙা।
  এই কারণেই design asset-গুলো `nickel_bros/public/seed/`-এ রাখা।

## Site-এর design

Design থাকে Figma-তে, আর মাপ আসবে **ফাইল থেকে, screenshot থেকে নয়**। Type
scale, section padding, component-এর মাপ — সবই ওখানে নির্দিষ্ট করা; ছবি দেখে
আন্দাজ করলে প্রায়-ঠিক সংখ্যা আসে, যা স্পষ্ট ভুলের চেয়েও খারাপ।

Editor desktop-only। Dashboard-এর বাকি অংশ responsive।
