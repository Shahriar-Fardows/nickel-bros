"use client";

/**
 * Address search on Google Places autocomplete (the `PlaceAutocompleteElement`
 * web component). Picking a suggestion only moves the camera; the pin is still
 * set by a click, so a fuzzy match never lands a listing in the wrong town
 * unseen.
 *
 * Needs "Places API (New)" enabled on the key. If Google refuses, the
 * component renders `fallback` instead (the OpenStreetMap search), so the
 * screen never loses its search box.
 */

import { useEffect, useRef, useState } from "react";
import { loadGoogle } from "./googleLoader";
import type { LatLng } from "./mapShared";

interface GooglePlaceSearchProps {
  onJump: (point: LatLng, zoom?: number) => void;
  fallback: React.ReactNode;
}

export default function GooglePlaceSearch({ onJump, fallback }: GooglePlaceSearchProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const jump = useRef(onJump);
  useEffect(() => {
    jump.current = onJump;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host || failed) return;
    let cancelled = false;
    let element: google.maps.places.PlaceAutocompleteElement | null = null;

    loadGoogle("places")
      .then(({ PlaceAutocompleteElement }) => {
        if (cancelled) return;
        element = new PlaceAutocompleteElement({
          includedRegionCodes: ["ca", "us"],
          placeholder: "Find an address or town",
        });
        element.className = "nb-place-search";

        element.addEventListener("gmp-select", async (event) => {
          try {
            const place = event.placePrediction.toPlace();
            await place.fetchFields({ fields: ["location", "viewport"] });
            if (!place.location) return;
            // A town opens wider than a street address.
            const zoom = place.viewport ? zoomForSpan(place.viewport) : 16;
            jump.current({ lat: place.location.lat(), lng: place.location.lng() }, zoom);
          } catch {
            setFailed(true);
          }
        });
        element.addEventListener("gmp-error", () => setFailed(true));

        host.replaceChildren(element);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      element?.remove();
    };
  }, [failed]);

  if (failed) return <>{fallback}</>;
  return <div ref={hostRef} className="w-full sm:w-80" role="search" aria-label="Find an address" />;
}

/** Rough zoom that fits a place's viewport, without needing the map instance. */
function zoomForSpan(viewport: google.maps.LatLngBounds) {
  const span = Math.max(
    viewport.toSpan().lat(),
    viewport.toSpan().lng() / 2
  );
  if (span > 5) return 7;
  if (span > 1) return 9;
  if (span > 0.2) return 11;
  if (span > 0.05) return 13;
  return 16;
}
