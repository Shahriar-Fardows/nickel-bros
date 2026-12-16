# nickel-bros — working rules

**English** · [বাংলা](CLAUDE.bn.md)

> This file is the one that applies. `CLAUDE.bn.md` is a translation kept for
> reading; if the two disagree, this one is right and the other needs fixing.

One repo, two programs: the Next site and editor in `nickel_bros/`, the Express
API in `server/`. `server/CLAUDE.md` carries the API's own rules on top of
these.

## Documentation is in two languages, English first

Every written document has an **English file, which is the real one**, and a
Bangla mirror beside it.

| | |
|---|---|
| `README.md` | English — what GitHub shows, and the source of truth |
| `README.bn.md` | the Bangla mirror |

- A language line at the very top of both:
  `**English** · [বাংলা](README.bn.md)` and `[English](README.md) · **বাংলা**`
  — the one you are in is bold, the other is a link.
- **Change one and you change both, in the same commit.** One current and one
  stale is the worst state to be in, because then neither can be trusted.
- For instruction files like this one the English is what **applies**; the
  Bangla mirror is for reading, and says so at the top. English wins a
  disagreement.
- Auto-generated files are not translated — `nickel_bros/AGENTS.md` is written
  by `next dev`, and `nickel_bros/README.md` is framework boilerplate.

The pairs in this repo today: `README` · `DEPLOY` · `CLAUDE` ·
`server/README` · `server/CLAUDE`.

## Running it

`npm run nbros` from anywhere in the repo starts both halves. It leaves a port
alone if something is already answering on it, and it never writes a `.env`.
The details are in [README.md](README.md).

## Before committing

- `npm run check` at the root — typecheck, lint, build, and the server tests,
  in that order.
- `.env`, `uploads/`, `admin-credentials.txt`, `node_modules`, `.vercel` are
  never committed. The root `.gitignore` catches them; check `git status`
  anyway.
- Stage the files the work actually touched rather than `git add -A`.

## Two things worth knowing before changing data

- **Local development and the live site share one MongoDB.** A page saved from
  `admin.localhost:3000` is live immediately. There is no separate dev
  database.
- **Uploads derive their URL from the request host.** A file uploaded through
  localhost is stored with a `http://localhost:5000/...` URL, which is broken
  for everyone else. Design assets ship in `nickel_bros/public/seed/` for that
  reason.

## The site's design

The design lives in Figma, and sizes come **from the file, not from a
screenshot**. Type scale, section padding and component dimensions are all
specified there; reading them off an image produces numbers that are nearly
right, which is worse than being obviously wrong.

The editor is desktop-only. The rest of the dashboard is responsive.
