# Nickel Bros server — working rules

**English** · [বাংলা](CLAUDE.bn.md)

> This file is the one that applies. `CLAUDE.bn.md` is a translation kept for
> reading; if the two ever disagree, this one is right and the other needs
> fixing.

## The API docs have to stay current

This repo's API documentation lives in `src/docs/` and is served at
`/api/v1/docs`. **If the API surface changes, the docs change in the same
commit.** This is not optional.

| What changed | What to update |
| --- | --- |
| A route added or removed | `src/docs/paths.js` |
| A field added or removed on a model | nothing — the schema is derived from the model |
| A new model + resource | `MODELS` in `src/docs/components.js` + `src/docs/paths.js` |
| An auth or role rule | the `security` and `description` of the operations concerned |
| The response envelope or the query language | `DESCRIPTION` in `src/docs/openapi.js` |

Always run this when the work is done:

```bash
npm test
```

`tests/docs.test.mjs` compares the live Express router against the OpenAPI
spec: it fails if a route is undocumented, or if the spec carries a route that
no longer exists. That guard is what keeps the docs from going stale, so it is
never to be skipped.

The API map in `README.md` is a human-readable summary of the same thing — when
an endpoint is added or removed, bring it along too. Its Bangla mirror is
`README.bn.md`; the two are updated together.

## Architecture

Plain Express layering, no magic: `route → auth → validate → controller →
model → response`.

- Use `src/controllers/factory.js` + `src/routes/crudRouter.js` for a plain
  CRUD resource — do not hand-write the same seven routes
- A separate controller file only when the behaviour is genuinely custom
- Every response through `sendResponse()`, every error through `ApiError`
- A public request sees `status: published` only; with `optionalAuth` it sees
  drafts too — a new resource keeps that rule

## Other

- Display text is always bilingual: `{ en, fr }` (`src/utils/localized.js`)
- Images are hosted on this server, there is no external CDN
  (`src/utils/storage.js`)
- No demo or sample content in the seed script — the admin and the settings,
  nothing else
- No hardcoded secrets, all of them in `.env`; `src/config/env.js` stops the
  boot if it sees a placeholder secret
