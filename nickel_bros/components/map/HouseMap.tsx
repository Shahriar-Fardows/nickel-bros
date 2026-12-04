"use client";

/**
 * Leaflet map of residential listings, driven imperatively.
 *
 * Leaflet owns its own DOM, so this component mounts the map once and then
 * syncs markers from props in effects rather than rendering them through
 * React. It must be loaded with `next/dynamic` + `ssr: false`: Leaflet reads
 * `window` at import time.
 *
 * Every pin except the selected one goes into a cluster group, so dense
 * areas collapse into a count bubble. The selected pin lives on its own
 * layer: it never hides inside a cluster and can be dragged.
 */

import { useEffect, useRef } from "react";
import L from "leaflet";
import { MarkerClusterGroup } from "leaflet.markercluster";
import "leaflet/dist/leaflet.css";
import { fileUrl } from "@/lib/api";
import { House, formatMoney, text as localText } from "@/lib/types";

export interface LatLng {
  lat: number;
  lng: number;
}

interface HouseMapProps {
  /** Listings that have a pin. Listings without coordinates are left out. */
  houses: House[];
  selectedId: string | null;
  /** While true, a click on the map places the selected listing there. */
  placing: boolean;
  onSelect: (id: string) => void;
  onPlace: (point: LatLng) => void;
  /** The selected pin was dragged to a new spot. */
  onMove: (id: string, point: LatLng) => void;
  /** Bump `key` to move the camera (address search, "show on map"). */
  focus?: { key: number; point: LatLng; zoom: number } | null;
}

const NAVY = "#141b2d";
const AMBER = "#fca311";

/** Western Canada — where the yards are — until real pins give us bounds. */
const DEFAULT_CENTER: L.LatLngTuple = [52.5, -110];
const DEFAULT_ZOOM = 4;

const pinIcon = (selected: boolean) =>
  L.divIcon({
    className: "nb-pin",
    iconSize: [30, 40],
    iconAnchor: [15, 39],
    popupAnchor: [0, -36],
    html: `<svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true">
      <path d="M15 1C7.3 1 1 7.2 1 14.9 1 25.3 15 39 15 39s14-13.7 14-24.1C29 7.2 22.7 1 15 1Z"
        fill="${selected ? AMBER : NAVY}" stroke="#fff" stroke-width="2"/>
      <circle cx="15" cy="15" r="4.5" fill="${selected ? NAVY : "#fff"}"/>
    </svg>`,
  });

const clusterIcon = (cluster: L.MarkerCluster) => {
  const count = cluster.getChildCount();
  // Size steps with magnitude so 694 reads heavier than 7 at a glance.
  const size = count < 10 ? 34 : count < 100 ? 40 : 48;
  return L.divIcon({
    className: "nb-cluster",
    iconSize: [size, size],
    html: `<span style="width:${size}px;height:${size}px">${count > 999 ? "999+" : count}</span>`,
  });
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!
  );

const address = (house: House) =>
  [house.currentLocation?.line1, house.currentLocation?.city, house.currentLocation?.province]
    .filter(Boolean)
    .join(", ");

/** One listing row inside a popup — the same card the website map will show. */
const cardHtml = (house: House) => {
  const photo = fileUrl(house.thumbnail?.thumbnailUrl || house.thumbnail?.url);
  const specs = [
    house.bedrooms ? `${house.bedrooms} bd` : "",
    house.bathrooms ? `${house.bathrooms} ba` : "",
    house.squareFeet ? `${house.squareFeet.toLocaleString("en-CA")} sqft` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return `<button type="button" class="nb-card" data-house-id="${house._id}">
    ${
      photo
        ? `<img src="${escapeHtml(photo)}" alt="" loading="lazy" />`
        : `<span class="nb-card-noimg"></span>`
    }
    <span class="nb-card-body">
      <span class="nb-card-price">${escapeHtml(formatMoney(house.price, house.currency))}</span>
      <span class="nb-card-title">${escapeHtml(localText(house.title))}</span>
      ${address(house) ? `<span class="nb-card-meta">${escapeHtml(address(house))}</span>` : ""}
      ${specs ? `<span class="nb-card-meta">${specs}</span>` : ""}
      ${house.status !== "published" ? `<span class="nb-card-flag">Not on website — ${house.status}</span>` : ""}
    </span>
  </button>`;
};

const popupHtml = (houses: House[]) =>
  `<div class="nb-popup">
    <div class="nb-popup-head">${houses.length} ${houses.length === 1 ? "Listing" : "Listings"}</div>
    <div class="nb-popup-list">${houses.map(cardHtml).join("")}</div>
  </div>`;

export default function HouseMap({
  houses,
  selectedId,
  placing,
  onSelect,
  onPlace,
  onMove,
  focus,
}: HouseMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterRef = useRef<L.MarkerClusterGroup | null>(null);
  const selectedLayerRef = useRef<L.LayerGroup | null>(null);
  const fittedRef = useRef(false);

  // Leaflet handlers are bound once; read the latest props through a ref so
  // they never call a stale callback.
  const live = useRef({ placing, onSelect, onPlace, onMove });
  useEffect(() => {
    live.current = { placing, onSelect, onPlace, onMove };
  });

  /* ---------------------------- mount once ---------------------------- */
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
      worldCopyJump: true,
    });
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    // markercluster 2.x is an ES module with its own Leaflet 2 typings; on
    // Leaflet 1.9 we type it through @types/leaflet.markercluster instead.
    const cluster = new (MarkerClusterGroup as unknown as typeof L.MarkerClusterGroup)({
      showCoverageOnHover: false,
      zoomToBoundsOnClick: false,
      spiderfyOnMaxZoom: false,
      maxClusterRadius: 56,
      iconCreateFunction: clusterIcon,
    });

    // A cluster opens the list of what it holds, like a listings site does;
    // zooming stays on the scroll wheel and the +/- buttons.
    cluster.on("clusterclick", (event: L.LeafletEvent) => {
      const clusterEvent = event as L.LeafletEvent & {
        layer: L.MarkerCluster;
        originalEvent?: Event;
      };
      // markercluster 2.x still zooms on click unless the event is cancelled.
      clusterEvent.originalEvent?.preventDefault();
      const target = clusterEvent.layer;
      const children: L.Marker[] = target.getAllChildMarkers();
      const list = children
        .map((marker: L.Marker) => (marker.options as { house?: House }).house)
        .filter((house): house is House => Boolean(house));
      L.popup({ maxWidth: 340, minWidth: 300, className: "nb-leaflet-popup" })
        .setLatLng(target.getLatLng())
        .setContent(popupHtml(list))
        .openOn(map);
    });

    cluster.addTo(map);
    const selectedLayer = L.layerGroup().addTo(map);

    map.on("click", (event: L.LeafletMouseEvent) => {
      if (live.current.placing) live.current.onPlace(event.latlng);
    });

    // Cards in a popup are plain HTML; one delegated listener selects them.
    const onCardClick = (event: MouseEvent) => {
      const card = (event.target as HTMLElement).closest<HTMLElement>("[data-house-id]");
      if (!card) return;
      map.closePopup();
      live.current.onSelect(card.dataset.houseId!);
    };
    const container = containerRef.current;
    container.addEventListener("click", onCardClick);

    mapRef.current = map;
    clusterRef.current = cluster;
    selectedLayerRef.current = selectedLayer;

    // The panel can change size after mount (sidebar, fonts); keep tiles whole.
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(container);

    return () => {
      resize.disconnect();
      container.removeEventListener("click", onCardClick);
      map.remove();
      mapRef.current = null;
      clusterRef.current = null;
      selectedLayerRef.current = null;
    };
  }, []);

  /* --------------------------- sync markers --------------------------- */
  useEffect(() => {
    const map = mapRef.current;
    const cluster = clusterRef.current;
    const selectedLayer = selectedLayerRef.current;
    if (!map || !cluster || !selectedLayer) return;

    cluster.clearLayers();
    selectedLayer.clearLayers();

    const placed = houses.filter(
      (house) => house.currentLocation?.lat != null && house.currentLocation?.lng != null
    );

    const markers: L.Marker[] = [];
    for (const house of placed) {
      const isSelected = house._id === selectedId;
      const marker = L.marker([house.currentLocation!.lat!, house.currentLocation!.lng!], {
        icon: pinIcon(isSelected),
        draggable: isSelected,
        keyboard: true,
        title: localText(house.title),
        zIndexOffset: isSelected ? 1000 : 0,
        house,
      } as L.MarkerOptions & { house: House });

      marker.bindPopup(popupHtml([house]), {
        maxWidth: 340,
        minWidth: 300,
        className: "nb-leaflet-popup",
      });
      marker.on("click", () => live.current.onSelect(house._id));
      marker.on("dragend", () => {
        const point = marker.getLatLng();
        live.current.onMove(house._id, { lat: point.lat, lng: point.lng });
      });

      if (isSelected) selectedLayer.addLayer(marker);
      else markers.push(marker);
    }
    cluster.addLayers(markers);

    // Frame the pins the first time we have any; after that the camera is
    // the admin's and must not jump on every save.
    if (!fittedRef.current && placed.length) {
      fittedRef.current = true;
      const bounds = L.latLngBounds(
        placed.map((house) => [house.currentLocation!.lat!, house.currentLocation!.lng!])
      );
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 12 });
    }
  }, [houses, selectedId]);

  /* ------------------------------ camera ------------------------------ */
  useEffect(() => {
    if (!focus || !mapRef.current) return;
    mapRef.current.flyTo([focus.point.lat, focus.point.lng], focus.zoom, { duration: 0.6 });
  }, [focus]);

  // Leaflet adds its own classes to the container it is given; if React ever
  // re-rendered that element's className it would wipe them and the map
  // would fall apart. So the changing class lives on a wrapper, and the
  // Leaflet element's className is a constant React never touches again.
  return (
    <div className={`h-full w-full ${placing ? "nb-map-placing" : ""}`}>
      <div
        ref={containerRef}
        className="nb-map h-full w-full"
        role="application"
        aria-label="Listings map"
      />
    </div>
  );
}
