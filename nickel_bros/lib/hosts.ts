/**
 * Which of the two sites a request is for.
 *
 * One deployment serves both: nickelbros.com is the website the public
 * reads, admin.nickelbros.com is the editor that writes it. They share a
 * codebase because the editor's preview has to draw the same components
 * the site ships — but they are two products, and neither should answer
 * on the other's address. A visitor must not find a login page on the
 * company's domain, and the admin host has no business serving pages to
 * search engines.
 *
 * Nothing here is a security boundary. Keeping the admin off the public
 * host is tidiness; the API's own auth is what actually protects it.
 */

/**
 * The request header the middleware writes the path onto.
 *
 * The not-found page is rendered without parameters, so this is the
 * only way it can tell a residential address from an industrial one.
 */
export const PATH_HEADER = "x-nb-path";

/** The label in front of the site's domain that marks the editor. */
export const ADMIN_SUBDOMAIN = "admin";

/** Paths that belong to the editor, wherever they are asked for. */
const ADMIN_PATHS = ["/dashboard", "/login", "/forgot-password"];

/**
 * True when the path names a file rather than a page.
 *
 * The editor has no public pages, so everything else asked for on its
 * host is sent to the dashboard. A browser asking for an icon by name
 * is not asking for a page, though, and redirecting it does not give
 * it one — it gives it a broken image, which is what the editor's
 * modals showed in place of their marks.
 */
export function isFileRequest(pathname: string): boolean {
  return /\.[a-z0-9]+$/i.test(pathname);
}

export function isAdminPath(pathname: string): boolean {
  return ADMIN_PATHS.some(
    (base) => pathname === base || pathname.startsWith(`${base}/`)
  );
}

/**
 * True when this host is the editor's.
 *
 * In development there is no DNS to lean on, so `admin.localhost:3000`
 * stands in — browsers resolve any *.localhost to the loopback address,
 * which gives the two hosts without touching the hosts file.
 */
export function isAdminHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const name = host.split(":")[0].toLowerCase();
  return name === ADMIN_SUBDOMAIN || name.startsWith(`${ADMIN_SUBDOMAIN}.`);
}

/** The site host that goes with an editor host, and the other way round. */
export function siblingHost(host: string, to: "admin" | "site"): string {
  const [name, port] = host.split(":");
  const bare = name.toLowerCase().replace(/^www\./, "");

  const next =
    to === "admin"
      ? isAdminHost(bare)
        ? bare
        : `${ADMIN_SUBDOMAIN}.${bare}`
      : bare.replace(new RegExp(`^${ADMIN_SUBDOMAIN}\\.`), "");

  return port ? `${next}:${port}` : next;
}

/**
 * Where the public site lives, as an absolute origin.
 *
 * The editor needs this for its Preview link: a relative href would open
 * the page on the admin host, which does not serve pages. Set
 * NEXT_PUBLIC_SITE_ORIGIN in production; in the browser this falls back
 * to the current host with the admin label stripped, which is right for
 * both `admin.localhost:3000` and a preview deployment.
 */
export function siteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_ORIGIN;
  if (configured) return configured.replace(/\/$/, "");

  if (typeof window === "undefined") return "";

  const { protocol, host } = window.location;
  return `${protocol}//${siblingHost(host, "site")}`;
}

/** The full URL of a stored page path, on the public site. */
export function siteUrl(path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${siteOrigin()}${clean}`;
}
