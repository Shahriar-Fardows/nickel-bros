# Nickel Bros server — working rules

[English](CLAUDE.md) · **বাংলা**

> পড়ার জন্য এই অনুবাদ। **যেটা আসলে প্রযোজ্য সেটা [CLAUDE.md](CLAUDE.md)** —
> দুটোয় কখনো অমিল হলে ওটাই ঠিক, আর এটা ঠিক করতে হবে।

## API doc সবসময় update রাখতে হবে

এই repo-র API documentation `src/docs/`-এ থাকে আর `/api/v1/docs`-এ serve হয়।
**API surface বদলালে doc-ও একই commit-এ বদলাতে হবে।** এটা optional নয়।

| কী বদলালে | কী update করতে হবে |
| --- | --- |
| নতুন route যোগ / বাদ | `src/docs/paths.js` |
| Model-এর field যোগ / বাদ | কিছুই না — schema model থেকে auto-derive হয় |
| নতুন model + resource | `src/docs/components.js`-এর `MODELS` + `src/docs/paths.js` |
| Auth / role rule বদল | সংশ্লিষ্ট operation-এর `security` ও `description` |
| Response envelope বা query language বদল | `src/docs/openapi.js`-এর `DESCRIPTION` |

কাজ শেষে সবসময় চালাতে হবে:

```bash
npm test
```

`tests/docs.test.mjs` live Express router-কে OpenAPI spec-এর সাথে মেলায় — কোনো route
undocumented থাকলে বা spec-এ এমন route থাকলে যেটা আর নেই, test fail করবে।
এই guard-টাই doc-কে stale হতে দেয় না, তাই কখনো skip করা যাবে না।

`README.md`-এর API map-টাও একই জিনিসের human-readable summary — endpoint যোগ/বাদ
হলে ওটাও মিলিয়ে নাও। এর বাংলা mirror `README.bn.md`; দুটো একসাথে update হয়।

## Architecture

Standard Express layering, কোনো magic নেই: `route → auth → validate → controller → model → response`।

- Plain CRUD resource-এর জন্য `src/controllers/factory.js` + `src/routes/crudRouter.js` ব্যবহার করো — একই ৭টা route হাতে লিখো না
- Custom behaviour লাগলে তবেই আলাদা controller ফাইল
- সব response `sendResponse()` দিয়ে, সব error `ApiError` দিয়ে
- Public request শুধু `status: published` দেখে; `optionalAuth` থাকলে draft-ও দেখে — নতুন resource-এও এই নিয়ম রাখতে হবে

## অন্যান্য

- Display text সবসময় bilingual: `{ en, fr }` (`src/utils/localized.js`)
- Image এই server-এ host হয়, external CDN নেই (`src/utils/storage.js`)
- Seed script-এ কোনো demo/sample content রাখা যাবে না — শুধু admin + settings
- Secret hardcode নয়, সব `.env`-এ; `src/config/env.js` placeholder secret দেখলে boot আটকে দেয়
