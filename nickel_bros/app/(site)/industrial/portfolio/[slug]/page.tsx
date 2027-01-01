import type { Metadata } from "next";
import { notFound } from "next/navigation";

import SitePage from "@/components/site/SitePage";
import { Project, text as localText } from "@/lib/types";
import { SITE_TAG, fetchItemTemplate, loadGlobals, normalise } from "@/lib/siteLoad";

/**
 * One project in the Industrial Portfolio.
 *
 * Every card on the portfolio points here. The project is stored as a
 * record rather than as a page, and the page design it is shown
 * through is the item template — one layout, edited once, drawn for
 * all of them. So this route reads two things and hands the second
 * the first.
 */

/*
 * Drawn for each visitor, but read from the database only once — the
 * same bargain the rest of the site makes. The reasoning is written
 * out in full in app/(site)/[[...slug]]/page.tsx.
 */
export const dynamic = "force-dynamic";
export const fetchCache = "default-cache";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

async function loadProject(slug: string): Promise<Project | null> {
  try {
    const res = await fetch(
      `${API}/projects?slug=${encodeURIComponent(slug)}&limit=1`,
      {
        /* Kept, and cleared by name when the project is edited. A
           project that is not there is not kept: during the minute the
           API takes to wake, "no" is not an answer about the work. */
        next: { revalidate: 300, tags: [SITE_TAG, `project:${slug}`] },
      },
    );
    if (!res.ok) return null;
    const body = await res.json();
    return Array.isArray(body?.data) ? (body.data[0] ?? null) : null;
  } catch {
    /* The API being down is a page that is not there, not a stack trace. */
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const project = await loadProject((await params).slug);
  if (!project) return { title: "Page not found — Nickel Bros" };

  const title = localText(project.title) || "Project";
  return {
    title: `${title} — Nickel Bros`,
    description: localText(project.excerpt) || undefined,
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const project = await loadProject((await params).slug);
  if (!project) notFound();

  const [template, globals] = await Promise.all([
    fetchItemTemplate("industrial"),
    loadGlobals(),
  ]);

  return (
    <SitePage
      sections={normalise(template)}
      header={globals["header-industrial"]}
      footer={globals.footer}
      side="industrial"
      record={{
        _id: project._id,
        kind: "project",
        title: localText(project.title),
        raw: project,
      }}
    />
  );
}
