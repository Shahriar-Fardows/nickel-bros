"use client";

/**
 * Google Maps version of the listings map. Same props, pins, clusters and
 * popup cards as the Leaflet fallback (see ./mapShared), so the page does not
 * care which one it gets.
 *
 * Pins are AdvancedMarkerElements, which require a Map ID. The Map ID is also
 * where the map's look lives: colours, which labels and icons show. It is
 * edited in Google Cloud Console (Map Styles), not here — `lib/map-style.json`
 * is the style to import there. Without our own Map ID, Google's DEMO_MAP_ID
 * gives the stock look.
 */

import { useEffect, useRef, useState } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { MarkerClusterer, type Cluster } from "@googlemaps/markerclusterer";
import {
  DEFAULT_CENTER,
  DEFAULT_ZOOM,
  HouseMapProps,
  clusterHtml,
  hasPin,
  pinPoint,
  pinSvg,
  popupHtml,
} from "./mapShared";
import { House, text as localText } from "@/lib/types";

export const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";

/** `setOptions` may only run once per page; the loader warns on a second call. */
let configured = false;

/** Google calls this global when the key is rejected (wrong key, wrong referrer, no billing). */
declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

const element = (className: string, html: string) => {
  const node = document.createElement("div");
  node.className = className;
  node.innerHTML = html;
  return node;
};

export default function GoogleHouseMap({
  houses,
  selectedId,
  placing,
  onSelect,
  onPlace,
  onMove,
  focus,
}: HouseMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const clustererRef = useRef<MarkerClusterer | null>(null);
  const infoRef = useRef<google.maps.InfoWindow | null>(null);
  const selectedMarkerRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const fittedRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  // Map listeners are bound once; read the latest props through a ref so
  // they never call a stale callback.
  const live = useRef({ placing, onSelect, onPlace, onMove });
  useEffect(() => {
    live.current = { placing, onSelect, onPlace, onMove };
  });

  /* ---------------------------- mount once ---------------------------- */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;

    window.gm_authFailure = () =>
      setFailure("Google rejected the Maps API key. Check the key, its allowed websites, and billing.");

    if (!configured) {
      setOptions({ key: GOOGLE_MAPS_KEY, v: "weekly" });
      configured = true;
    }

    // Cards in a popup are plain HTML; one delegated listener selects them.
    const onCardClick = (event: MouseEvent) => {
      const card = (event.target as HTMLElement).closest<HTMLElement>("[data-house-id]");
      if (!card) return;
      infoRef.current?.close();
      live.current.onSelect(card.dataset.houseId!);
    };
    container.addEventListener("click", onCardClick);

    Promise.all([importLibrary("maps"), importLibrary("marker")])
      .then(([{ Map, InfoWindow }]) => {
        if (cancelled) return;

        const map = new Map(container, {
          center: DEFAULT_CENTER,
          zoom: DEFAULT_ZOOM,
          mapId: MAP_ID,
          disableDefaultUI: true,
          zoomControl: true,
          zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_BOTTOM },
          // Map / Satellite, like a listings site.
          mapTypeControl: true,
          mapTypeControlOptions: {
            position: google.maps.ControlPosition.TOP_RIGHT,
            style: google.maps.MapTypeControlStyle.HORIZONTAL_BAR,
            mapTypeIds: ["roadmap", "hybrid"],
          },
          // Shops and restaurants are not ours to open popups for.
          clickableIcons: false,
          gestureHandling: "greedy",
        });

        const info = new InfoWindow({ headerDisabled: true, maxWidth: 340, minWidth: 300 });

        map.addListener("click", (event: google.maps.MapMouseEvent) => {
          info.close();
          if (live.current.placing && event.latLng) {
            live.current.onPlace({ lat: event.latLng.lat(), lng: event.latLng.lng() });
          }
        });

        const clusterer = new MarkerClusterer({
          map,
          renderer: {
            render: ({ count, position }) =>
              new google.maps.marker.AdvancedMarkerElement({
                position,
                content: element("nb-cluster", clusterHtml(count)),
                // Bigger clusters sit on top, and every cluster above loose pins.
                zIndex: 1000 + count,
                title: `${count} listings`,
              }),
          },
          // A cluster opens the list of what it holds, like a listings site
          // does; zooming stays on the wheel and the +/- buttons.
          onClusterClick: (_event, cluster: Cluster) => {
            const list = cluster.markers
              .map((marker) => houseByMarker.get(marker as google.maps.marker.AdvancedMarkerElement))
              .filter((house): house is House => Boolean(house));
            info.setContent(popupHtml(list));
            info.setPosition(cluster.position);
            info.open({ map });
          },
        });

        mapRef.current = map;
        clustererRef.current = clusterer;
        infoRef.current = info;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setFailure("Google Maps could not load. Check the connection and the API key.");
      });

    return () => {
      cancelled = true;
      container.removeEventListener("click", onCardClick);
      clustererRef.current?.clearMarkers();
      clustererRef.current?.setMap(null);
      if (selectedMarkerRef.current) selectedMarkerRef.current.map = null;
      infoRef.current?.close();
      mapRef.current = null;
      clustererRef.current = null;
      infoRef.current = null;
      selectedMarkerRef.current = null;
      delete window.gm_authFailure;
    };
  }, []);

  /* --------------------------- sync markers --------------------------- */
  useEffect(() => {
    const map = mapRef.current;
    const clusterer = clustererRef.current;
    if (!ready || !map || !clusterer) return;

    clusterer.clearMarkers();
    if (selectedMarkerRef.current) selectedMarkerRef.current.map = null;
    selectedMarkerRef.current = null;

    const placed = houses.filter(hasPin);
    const markers: google.maps.marker.AdvancedMarkerElement[] = [];

    for (const house of placed) {
      const isSelected = house._id === selectedId;
      const marker = new google.maps.marker.AdvancedMarkerElement({
        position: pinPoint(house),
        content: element("nb-pin", pinSvg(isSelected)),
        title: localText(house.title),
        gmpDraggable: isSelected,
        zIndex: isSelected ? 100000 : 0,
      });
      houseByMarker.set(marker, house);

      marker.addListener("click", () => {
        infoRef.current?.setContent(popupHtml([house]));
        infoRef.current?.open({ map, anchor: marker });
        live.current.onSelect(house._id);
      });
      marker.addListener("dragend", () => {
        const point = marker.position;
        if (!point) return;
        const lat = typeof point.lat === "function" ? point.lat() : point.lat;
        const lng = typeof point.lng === "function" ? point.lng() : point.lng;
        live.current.onMove(house._id, { lat, lng });
      });

      // The selected pin stays out of the clusterer: it never hides inside a
      // count bubble and can be dragged.
      if (isSelected) {
        marker.map = map;
        selectedMarkerRef.current = marker;
      } else {
        markers.push(marker);
      }
    }
    clusterer.addMarkers(markers);

    // Frame the pins the first time we have any; after that the camera is
    // the admin's and must not jump on every save.
    if (!fittedRef.current && placed.length) {
      fittedRef.current = true;
      const bounds = new google.maps.LatLngBounds();
      placed.forEach((house) => bounds.extend(pinPoint(house)));
      map.fitBounds(bounds, 48);
      google.maps.event.addListenerOnce(map, "idle", () => {
        if ((map.getZoom() ?? 0) > 12) map.setZoom(12);
      });
    }
  }, [houses, selectedId, ready]);

  /* ------------------------------ cursor ------------------------------ */
  useEffect(() => {
    mapRef.current?.setOptions({ draggableCursor: placing ? "crosshair" : null });
  }, [placing, ready]);

  /* ------------------------------ camera ------------------------------ */
  useEffect(() => {
    if (!focus || !mapRef.current) return;
    mapRef.current.panTo(focus.point);
    mapRef.current.setZoom(focus.zoom);
  }, [focus, ready]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="nb-map h-full w-full" role="application" aria-label="Listings map" />
      {failure && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-50 p-6 text-center">
          <p className="max-w-sm text-sm text-slate-600">{failure}</p>
        </div>
      )}
    </div>
  );
}

/** Which listing each marker stands for, so a cluster can list its houses. */
const houseByMarker = new WeakMap<google.maps.marker.AdvancedMarkerElement, House>();
