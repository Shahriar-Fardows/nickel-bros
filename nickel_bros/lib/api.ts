/**
 * Client for the Nickel Bros API.
 *
 * The server issues a short-lived access token (kept in memory here) and a
 * long-lived httpOnly refresh cookie. Every request carries the access token;
 * on a 401 the client refreshes once and replays the request, so a expired
 * token never surfaces to the caller.
 */

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

export const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:5000";

/** Shape every endpoint responds with (`sendResponse` on the server). */
interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: ListMeta;
}

export interface ListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class ApiError extends Error {
  status: number;
  /** Field-level messages from the validator, when present. */
  errors?: Record<string, string>;

  constructor(message: string, status: number, errors?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

/* ------------------------------------------------------------------ */
/* Access token — memory only. A page reload re-mints it from the      */
/* refresh cookie, so nothing sensitive sits in localStorage.          */
/* ------------------------------------------------------------------ */

let accessToken: string | null = null;
const listeners = new Set<(token: string | null) => void>();

export const getAccessToken = () => accessToken;

export function setAccessToken(token: string | null) {
  accessToken = token;
  listeners.forEach((listener) => listener(token));
}

export function onAccessTokenChange(listener: (token: string | null) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** In-flight refresh, shared so parallel 401s trigger only one round trip. */
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  refreshPromise ??= (async () => {
    try {
      const response = await fetch(`${BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) return null;
      const body = (await response.json()) as Envelope<{ accessToken: string }>;
      setAccessToken(body.data.accessToken);
      return body.data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/* ------------------------------------------------------------------ */
/* Request                                                             */
/* ------------------------------------------------------------------ */

export type Query = Record<
  string,
  string | number | boolean | null | undefined
>;

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Query;
  /** Skip the automatic refresh-and-retry (used by the refresh call itself). */
  noRetry?: boolean;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: Query) {
  const url = new URL(
    `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`
  );
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });
  return url.toString();
}

async function parseError(response: Response): Promise<ApiError> {
  let message = response.statusText || "Request failed";
  let errors: Record<string, string> | undefined;
  try {
    const body = await response.json();
    if (body?.message) message = body.message;
    if (body?.errors) errors = body.errors;
  } catch {
    /* non-JSON error body — keep the status text */
  }
  // Surface the first field message too — "Validation failed" alone tells the
  // admin nothing about which field the server rejected.
  if (errors && Object.keys(errors).length) {
    const details = Object.entries(errors)
      .map(([field, text]) => `${field}: ${text}`)
      .join(", ");
    message = `${message} (${details})`;
  }
  return new ApiError(message, response.status, errors);
}

async function request<T>(
  path: string,
  { method = "GET", body, query, noRetry, signal }: RequestOptions = {}
): Promise<{ data: T; meta?: ListMeta }> {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const send = async () =>
    fetch(buildUrl(path, query), {
      method,
      credentials: "include",
      signal,
      headers: {
        ...(isFormData ? {} : body ? { "Content-Type": "application/json" } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: isFormData ? (body as FormData) : body ? JSON.stringify(body) : undefined,
    });

  let response = await send();

  // One transparent refresh-and-replay on an expired access token.
  if (response.status === 401 && !noRetry) {
    const token = await refreshAccessToken();
    if (token) {
      response = await send();
    } else {
      setAccessToken(null);
    }
  }

  if (!response.ok) throw await parseError(response);
  if (response.status === 204) return { data: undefined as T };

  const envelope = (await response.json()) as Envelope<T>;
  return { data: envelope.data, meta: envelope.meta };
}

/** Most callers only want the payload. */
async function data<T>(path: string, options?: RequestOptions): Promise<T> {
  return (await request<T>(path, options)).data;
}

export const api = {
  request,
  get: <T>(path: string, query?: Query, signal?: AbortSignal) =>
    data<T>(path, { query, signal }),
  list: <T>(path: string, query?: Query, signal?: AbortSignal) =>
    request<T[]>(path, { query, signal }),
  post: <T>(path: string, body?: unknown) => data<T>(path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) => data<T>(path, { method: "PATCH", body }),
  delete: <T>(path: string) => data<T>(path, { method: "DELETE" }),
  refresh: refreshAccessToken,
};

/** Turn a server-relative upload path into an absolute URL. */
export function fileUrl(path?: string | null): string {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  /*
   * /seed/… is shipped with this app, not uploaded to the API: the stock
   * artwork a page template arrives with, so a new page looks like the
   * design before anyone has opened the media library. Replacing one in
   * the editor stores an ordinary upload URL and the path goes away.
   */
  if (path.startsWith("/seed/")) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Tells the website a stored page has changed.
 *
 * The site keeps what it reads, so without this a published change
 * would wait for the window to run out before anyone saw it. Best
 * effort by design: if this does not get through, the site catches up
 * on its own, and an admin who has just published should not be shown
 * an error about a cache.
 */
export async function announceChange(paths: string[]): Promise<void> {
  const token = getAccessToken();
  if (!token) return;

  try {
    await fetch("/api/revalidate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ paths }),
    });
  } catch {
    /* The window is the fallback. */
  }
}
