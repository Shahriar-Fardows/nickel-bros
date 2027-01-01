import { readdir, readFile, stat, unlink } from "node:fs/promises";
import path from "node:path";

import { NextRequest, NextResponse } from "next/server";

/**
 * The images the site ships with.
 *
 * Media Gallery was only ever showing uploads, and the site has almost
 * none: nearly every photograph, logo and icon on it is a file in
 * `public/seed`, put there because an upload takes its address from the
 * host that sent it, so one made through localhost is broken for
 * everybody else. That is the right place for them and it is not going
 * to change — but it meant the one page that is supposed to show the
 * site's pictures showed an empty table.
 *
 * So this lists them, and lets one be deleted.
 *
 * Deleting is a real deletion of a real file, and it only works where
 * the files can be written: a developer's own machine. On the live site
 * they are part of the deployment and the disk is read-only, so the
 * answer there says so rather than pretending. The way to take one off
 * the live site is to delete it here and push.
 */

const SEED = path.join(process.cwd(), "public", "seed");
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

/* What the site keeps its pictures in. Anything else under the folder
   is somebody else's business and is left out of the list. */
const PICTURES = new Set([".webp", ".png", ".jpg", ".jpeg", ".svg", ".gif", ".avif"]);

type SiteFile = {
  url: string;
  name: string;
  folder: string;
  size: number;
  type: "image";
  extension: string;
  modified: string;
};

async function walk(dir: string, prefix = ""): Promise<SiteFile[]> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const out: SiteFile[] = [];
  for (const entry of entries) {
    const here = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      out.push(...(await walk(here, rel)));
      continue;
    }

    const extension = path.extname(entry.name).toLowerCase();
    if (!PICTURES.has(extension)) continue;

    const info = await stat(here);
    out.push({
      url: `/seed/${rel}`,
      name: entry.name,
      folder: prefix || "general",
      size: info.size,
      type: "image",
      extension: extension.slice(1),
      modified: info.mtime.toISOString(),
    });
  }
  return out;
}

/**
 * Where each picture is used.
 *
 * A file's address is a string, and every record that shows it carries
 * that string, so counting the records whose JSON contains it answers
 * the question without a schema. It is read from the API rather than
 * the database because the API is the thing this half of the repo is
 * allowed to talk to.
 */
async function usage(): Promise<Record<string, string[]>> {
  const sources: [string, string, (r: Record<string, unknown>) => string][] = [
    ["pages", "?limit=200", (r) => String(r.path ?? r.slug ?? "page")],
    ["projects", "?limit=200", (r) => `Project: ${String(r.slug ?? "")}`],
    ["houses", "?limit=200", (r) => `Listing: ${String(r.slug ?? "")}`],
    ["locations", "?limit=200", (r) => `Map point: ${String(r.slug ?? "")}`],
  ];

  const used: Record<string, string[]> = {};

  await Promise.all(
    sources.map(async ([resource, query, label]) => {
      try {
        const res = await fetch(`${API}/${resource}${query}`, {
          next: { revalidate: 30 },
        });
        if (!res.ok) return;
        const body = await res.json();
        const rows: Record<string, unknown>[] = body?.data ?? [];
        for (const row of rows) {
          const where = label(row);
          /* Every "/seed/…" in the record, however deep it sits. */
          const found = JSON.stringify(row).match(/\/seed\/[^"'\\)\s]+/g);
          for (const url of new Set(found ?? [])) {
            (used[url] ??= []).push(where);
          }
        }
      } catch {
        /* The API being down is not a reason to hide the files. */
      }
    })
  );

  return used;
}

/**
 * The same question asked of the code.
 *
 * Some pictures are not in any record: the logo in the header, the
 * icons a component draws. Counting only records would file those as
 * used nowhere, which is the one answer that would get them deleted.
 */
async function usedInCode(): Promise<Record<string, string[]>> {
  const roots = ["app", "components", "lib"].map((dir) =>
    path.join(process.cwd(), dir)
  );
  const CODE = new Set([".ts", ".tsx", ".js", ".jsx", ".css", ".json", ".md"]);
  const used: Record<string, string[]> = {};

  const read = async (dir: string) => {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      const here = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await read(here);
        continue;
      }
      if (!CODE.has(path.extname(entry.name).toLowerCase())) continue;
      let text = "";
      try {
        text = await readFile(here, "utf8");
      } catch {
        continue;
      }
      const where = path
        .relative(process.cwd(), here)
        .split(path.sep)
        .join("/");
      for (const url of new Set(text.match(/\/seed\/[^"'`\\)\s]+/g) ?? [])) {
        (used[url] ??= []).push(where);
      }
    }
  };

  await Promise.all(roots.map(read));
  return used;
}

export async function GET() {
  const [files, used, inCode] = await Promise.all([
    walk(SEED),
    usage(),
    usedInCode(),
  ]);
  files.sort((a, b) => a.url.localeCompare(b.url));
  return NextResponse.json({
    data: files.map((file) => ({
      ...file,
      usedBy: [...(used[file.url] ?? []), ...(inCode[file.url] ?? [])],
    })),
  });
}

/** Only somebody the API already recognises, as with revalidate. */
async function recognised(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function DELETE(request: NextRequest) {
  const offered = request.headers.get("authorization") ?? "";
  const token = offered.toLowerCase().startsWith("bearer ")
    ? offered.slice(7).trim()
    : "";

  if (!token || !(await recognised(token))) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }

  const asked = request.nextUrl.searchParams.get("url") ?? "";
  if (!asked.startsWith("/seed/")) {
    return NextResponse.json(
      { error: "Only the site's own files can be deleted here." },
      { status: 400 }
    );
  }

  /* The name comes from outside, so the path it makes is checked
     against the folder rather than trusted to stay inside it. */
  const target = path.resolve(SEED, asked.slice("/seed/".length));
  if (target !== SEED && !target.startsWith(SEED + path.sep)) {
    return NextResponse.json({ error: "Not that path." }, { status: 400 });
  }

  try {
    await unlink(target);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      return NextResponse.json(
        { error: "That file is already gone." },
        { status: 404 }
      );
    }
    /* A read-only disk is what the live site looks like. */
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      return NextResponse.json(
        {
          error:
            "The site's own files are part of the deployment and cannot be deleted from the live site. Delete it on your own machine and push.",
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: String(code ?? err) }, { status: 500 });
  }

  return NextResponse.json({ deleted: asked });
}
