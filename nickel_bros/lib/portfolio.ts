"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { Project } from "./types";

/**
 * Published Industrial Portfolio projects, fetched once per page load.
 *
 * The editor reads these from three places at once — the picker, the settings
 * panel's linked rows and the live preview — and three copies of the same
 * request is three chances for them to disagree. One module-level cache keeps
 * them showing the same thing.
 */

let cache: Project[] | null = null;
let inflight: Promise<Project[]> | null = null;
const listeners = new Set<(projects: Project[]) => void>();

function load(): Promise<Project[]> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = api
      .list<Project>("/projects", {
        limit: 200,
        status: "published",
        sort: "-createdAt",
      })
      .then(({ data }) => {
        cache = data ?? [];
        listeners.forEach((notify) => notify(cache!));
        return cache;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** Drops the cache so the next read sees edits made in another tab. */
export function refreshProjects() {
  cache = null;
  return load();
}

/**
 * `enabled` is how a caller says it already has the list. The public
 * site reads the portfolio on the server and hands it to the section,
 * and asking for it a second time from the browser would be a request
 * whose answer is already on the page.
 */
export function useProjects(enabled = true) {
  const [projects, setProjects] = useState<Project[]>(cache ?? []);
  const [loading, setLoading] = useState(enabled && cache === null);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    listeners.add(setProjects);
    load()
      .then((data) => {
        if (!live) return;
        setProjects(data);
        setLoading(false);
      })
      .catch(() => live && setLoading(false));
    return () => {
      live = false;
      listeners.delete(setProjects);
    };
  }, [enabled]);

  return { projects, loading };
}

/** Resolve stored ids back to projects, keeping the editor's order. */
export function projectsByIds(projects: Project[], ids: unknown): Project[] {
  if (!Array.isArray(ids)) return [];
  return ids
    .map((id) => projects.find((p) => p._id === String(id)))
    .filter((p): p is Project => Boolean(p));
}
