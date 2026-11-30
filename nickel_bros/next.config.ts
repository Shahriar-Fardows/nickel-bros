import type { NextConfig } from "next";

type RemotePattern = NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
>[number];

/**
 * Hosts allowed through the Next image optimizer.
 *
 * Keep every entry explicit. A `hostname: "**"` wildcard turns /_next/image
 * into an open proxy — anyone could make this server fetch, resize and
 * re-serve arbitrary remote files at our bandwidth.
 */
const remotePatterns: RemotePattern[] = [
  { protocol: "https", hostname: "images.unsplash.com" },
  { protocol: "https", hostname: "plus.unsplash.com" },
];

/**
 * Media uploaded through the API is served from its `/uploads` mount
 * (see server/src/app.js). Point NEXT_PUBLIC_API_ORIGIN at the API's public
 * origin in each environment — it matches the server's own PUBLIC_URL.
 */
const apiOrigin = process.env.NEXT_PUBLIC_API_ORIGIN || "http://localhost:5000";

try {
  const { protocol, hostname, port } = new URL(apiOrigin);
  remotePatterns.push({
    protocol: protocol.replace(":", "") as "http" | "https",
    hostname,
    ...(port ? { port } : {}),
    pathname: "/uploads/**",
  });
} catch {
  // A malformed NEXT_PUBLIC_API_ORIGIN should not take the build down; the
  // Unsplash entries above still apply.
  console.warn(
    `[next.config] Ignoring invalid NEXT_PUBLIC_API_ORIGIN: ${apiOrigin}`
  );
}

const nextConfig: NextConfig = {
  images: { remotePatterns },
};

export default nextConfig;
