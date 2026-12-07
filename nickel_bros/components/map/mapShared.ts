/**
 * What every listings map shares, whichever engine draws it (Leaflet as the
 * no-key fallback, Google Maps when a key is configured): the props contract,
 * the pin and cluster artwork, and the popup listing cards. Keeping these in
 * one place is what makes the two maps look like the same product.
 */

import { fileUrl } from "@/lib/api";
import { House, formatMoney, text as localText } from "@/lib/types";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface HouseMapProps {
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

export const NAVY = "#141b2d";
export const AMBER = "#fca311";

/** Western Canada — where the yards are — until real pins give us bounds. */
export const DEFAULT_CENTER: LatLng = { lat: 52.5, lng: -110 };
export const DEFAULT_ZOOM = 4;
/** How far in a "show this listing" jump goes. */
export const FOCUS_ZOOM = 13;

export const PIN_SIZE = { width: 30, height: 40 };

/** Teardrop pin. Navy for every listing, amber for the one being edited. */
export const pinSvg = (selected: boolean) =>
  `<svg width="${PIN_SIZE.width}" height="${PIN_SIZE.height}" viewBox="0 0 30 40" aria-hidden="true">
    <path d="M15 1C7.3 1 1 7.2 1 14.9 1 25.3 15 39 15 39s14-13.7 14-24.1C29 7.2 22.7 1 15 1Z"
      fill="${selected ? AMBER : NAVY}" stroke="#fff" stroke-width="2"/>
    <circle cx="15" cy="15" r="4.5" fill="${selected ? NAVY : "#fff"}"/>
  </svg>`;

/**
 * A cluster is the same teardrop as a single pin, with the count in its head
 * instead of the dot — one shape language for everything on the map. It
 * grows a step with the count so 694 reads heavier than 7 at a glance.
 */
export const clusterPinSize = (count: number) => {
  const width = count < 10 ? 32 : count < 100 ? 38 : 46;
  return { width, height: Math.round((width * 4) / 3) };
};

export const clusterHtml = (count: number) => {
  const { width, height } = clusterPinSize(count);
  const label = count > 999 ? "999+" : String(count);
  return `<span class="nb-cluster-pin" style="width:${width}px;height:${height}px">
    <svg width="${width}" height="${height}" viewBox="0 0 30 40" aria-hidden="true">
      <path d="M15 1C7.3 1 1 7.2 1 14.9 1 25.3 15 39 15 39s14-13.7 14-24.1C29 7.2 22.7 1 15 1Z"
        fill="${NAVY}" stroke="#fff" stroke-width="1.6"/>
    </svg>
    <span class="nb-cluster-count" style="height:${Math.round(width * 0.97)}px">${label}</span>
  </span>`;
};

export const hasPin = (house: House) =>
  house.currentLocation?.lat != null && house.currentLocation?.lng != null;

export const pinPoint = (house: House): LatLng => ({
  lat: house.currentLocation!.lat!,
  lng: house.currentLocation!.lng!,
});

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

/** Popup body for one pin or a whole cluster. Cards carry `data-house-id`. */
export const popupHtml = (houses: House[]) =>
  `<div class="nb-popup">
    <div class="nb-popup-head">${houses.length} ${houses.length === 1 ? "Listing" : "Listings"}</div>
    <div class="nb-popup-list">${houses.map(cardHtml).join("")}</div>
  </div>`;
