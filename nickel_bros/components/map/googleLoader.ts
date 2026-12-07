/**
 * One place that configures the Google Maps JavaScript API loader. The map
 * and the address search both load libraries from it; `setOptions` may only
 * run once per page, so neither calls it directly.
 */

import { importLibrary, setOptions } from "@googlemaps/js-api-loader";

export const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
/** Map ID that carries the map style. Without our own, Google's stock look. */
export const GOOGLE_MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";

let configured = false;

export function loadGoogle<const L extends Parameters<typeof importLibrary>[0]>(library: L) {
  if (!configured) {
    setOptions({ key: GOOGLE_MAPS_KEY, v: "weekly" });
    configured = true;
  }
  return importLibrary(library);
}
