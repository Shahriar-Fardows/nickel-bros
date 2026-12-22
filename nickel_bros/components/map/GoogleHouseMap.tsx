"use client";

/**
 * Google Maps version of the region map. Same props, pins and popup cards as
 * the Leaflet fallback (see ./mapShared), so the page does not care which
 * one it gets.
 *
 * Pins are AdvancedMarkerElements, which require a Map ID. The Map ID is also
 * where the map's look lives: colours, which labels and icons show. It is
 * edited in Google Cloud Console (Map Styles), not here — `lib/map-style.json`
 * is the style to import there. Without our own Map ID, Google's DEMO_MAP_ID
 * gives the stock look.
 */

import { useEffect, useRef, useState } from "react";
import { MarkerClusterer, type Cluster } from "@googlemaps/markerclusterer";
import {
  DEFAULT_CENTER,
  DEFAULT_ZOOM,
  HouseMapProps,
  MapPin,
  pinHtml,
  popupHtml,
  sumCounts,
} from "./mapShared";
import { GOOGLE_MAP_ID, loadGoogle } from "./googleLoader";

/** Google calls this global when the key is rejected (wrong key, wrong referrer, no billing). */
declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

type Advanced = google.maps.marker.AdvancedMarkerElement;

const element = (html: string) => {
  const node = document.createElement("div");
  node.className = "nb-pin";
  node.innerHTML = html;
  return node;
};

/** Which region each marker stands for, so a merged pin can sum and list them. */
const pinByMarker = new WeakMap<Advanced, MapPin>();
const pinsOf = (markers: unknown[]) =>
  markers.map((marker) => pinByMarker.get(marker as Advanced)).filter((pin): pin is MapPin => Boolean(pin));

export default function GoogleHouseMap({
  pins,
  selectedId,
  placing,
  onSelect,
  onPlace,
  onMove,
  focus,
  plain = false,
}: HouseMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const clustererRef = useRef<MarkerClusterer | null>(null);
  const infoRef = useRef<google.maps.InfoWindow | null>(null);
  const selectedMarkerRef = useRef<Advanced | null>(null);
  const fittedRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  // Map listeners are bound once; read the latest props through a ref.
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

    Promise.all([loadGoogle("maps"), loadGoogle("marker")])
      .then(([{ Map, InfoWindow }]) => {
        if (cancelled) return;

        const map = new Map(container, {
          center: DEFAULT_CENTER,
          zoom: DEFAULT_ZOOM,
          mapId: GOOGLE_MAP_ID,
          disableDefaultUI: true,
          zoomControl: true,
          zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_BOTTOM },
          // Map / Satellite, like a listings site — unless the page has
          // put something of its own in that corner.
          mapTypeControl: !plain,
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
            // At a far zoom nearby regions merge into one pin with their summed count.
            render: (cluster: Cluster) => {
              const total = sumCounts(pinsOf(cluster.markers));
              return new google.maps.marker.AdvancedMarkerElement({
                position: cluster.position,
                content: element(pinHtml(total)),
                zIndex: 1000 + total,
                title: `${total} listings`,
              });
            },
          },
          // A merged pin opens the listings it holds; zooming stays on the
          // wheel and the +/- buttons.
          onClusterClick: (_event, cluster: Cluster) => {
            info.setContent(popupHtml(pinsOf(cluster.markers)));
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

    const markers: Advanced[] = [];
    for (const pin of pins) {
      const isSelected = pin.id === selectedId;
      const marker = new google.maps.marker.AdvancedMarkerElement({
        position: { lat: pin.lat, lng: pin.lng },
        content: element(pinHtml(pin.count, isSelected)),
        title: `${pin.name} — ${pin.count} listings`,
        gmpDraggable: isSelected,
        zIndex: isSelected ? 100000 : pin.count,
      });
      pinByMarker.set(marker, pin);

      marker.addListener("click", () => {
        infoRef.current?.setContent(popupHtml([pin]));
        infoRef.current?.open({ map, anchor: marker });
        live.current.onSelect(pin.id);
      });
      marker.addListener("dragend", () => {
        const point = marker.position;
        if (!point) return;
        const lat = typeof point.lat === "function" ? point.lat() : point.lat;
        const lng = typeof point.lng === "function" ? point.lng() : point.lng;
        live.current.onMove(pin.id, { lat, lng });
      });

      // The selected region stays out of the merging: it never hides inside
      // another pin and can be dragged.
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
    if (!fittedRef.current && pins.length) {
      fittedRef.current = true;
      const bounds = new google.maps.LatLngBounds();
      pins.forEach((pin) => bounds.extend(pin));
      map.fitBounds(bounds, 48);
      google.maps.event.addListenerOnce(map, "idle", () => {
        if ((map.getZoom() ?? 0) > 10) map.setZoom(10);
      });
    }
  }, [pins, selectedId, ready]);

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
      <div ref={containerRef} className="nb-map h-full w-full" role="application" aria-label="Region map" />
      {failure && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-50 p-6 text-center">
          <p className="max-w-sm text-sm text-slate-600">{failure}</p>
        </div>
      )}
    </div>
  );
}
