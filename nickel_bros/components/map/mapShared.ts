/**
 * What every listings map shares, whichever engine draws it (Google Maps when
 * a key is configured, Leaflet otherwise): the props contract, the pin
 * artwork, and the popup listing cards. Keeping these in one place is what
 * makes the two maps look like the same product.
 *
 * A pin is a region (Region Management's delivery zone with a `mapPin`).
 * A house is on it when its `region` is that zone's name, so the number on a
 * pin is simply how many listings the region holds.
 */

import { fileUrl } from "@/lib/api";
import { House, formatMoney, text as localText } from "@/lib/types";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface MapPin extends LatLng {
  /** The region (delivery zone) id. */
  id: string;
  name: string;
  /** The number on the pin: listings the website shows for this region. */
  count: number;
  /** Listings shown in the pin's popup. */
  houses: House[];
}

export interface HouseMapProps {
  pins: MapPin[];
  selectedId: string | null;
  /** While true, a click on the map places the selected region there. */
  placing: boolean;
  onSelect: (id: string) => void;
  onPlace: (point: LatLng) => void;
  /** The selected pin was dragged to a new spot. */
  onMove: (id: string, point: LatLng) => void;
  /** Bump `key` to move the camera (address search, "show on map"). */
  focus?: { key: number; point: LatLng; zoom: number } | null;
  /**
   * Where a popup's listing card points. The admin's own listing screen by
   * default; the website passes its public path instead.
   */
  hrefFor?: (house: House) => string;
  /**
   * No map-type buttons. The website draws its own controls over the map
   * — the price key in one corner, the map/list switch in the other —
   * and Google's own sit in the same corner as the switch. The screen
   * where the business places its pins keeps them.
   */
  plain?: boolean;
}

export const NAVY = "#141b2d";
export const AMBER = "#fca311";

/** Western Canada — where the yards are — until real pins give us bounds. */
export const DEFAULT_CENTER: LatLng = { lat: 52.5, lng: -110 };
export const DEFAULT_ZOOM = 4;
/** How far in a "show this region" jump goes. */
export const FOCUS_ZOOM = 7;

/**
 * Every pin is the same teardrop with its count in the head. It grows a step
 * at 10 and 100 so 694 reads heavier than 7 at a glance. The region being
 * edited is amber, the job amber does in the sidebar too.
 */
export const pinSize = (count: number) => {
  const width = count < 10 ? 32 : count < 100 ? 38 : 46;
  return { width, height: Math.round((width * 4) / 3) };
};

export const pinHtml = (count: number, selected = false) => {
  const { width, height } = pinSize(count);
  const label = count > 999 ? "999+" : String(count);
  return `<span class="nb-count-pin${selected ? " is-selected" : ""}" style="width:${width}px;height:${height}px">
    <svg width="${width}" height="${height}" viewBox="0 0 30 40" aria-hidden="true">
      <path d="M15 1C7.3 1 1 7.2 1 14.9 1 25.3 15 39 15 39s14-13.7 14-24.1C29 7.2 22.7 1 15 1Z"
        fill="${selected ? AMBER : NAVY}" stroke="#fff" stroke-width="1.6"/>
    </svg>
    <span class="nb-count-pin-label" style="height:${Math.round(width * 0.97)}px">${label}</span>
  </span>`;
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
const cardHtml = (house: House, hrefFor: (house: House) => string) => {
  const photo = fileUrl(house.thumbnail?.thumbnailUrl || house.thumbnail?.url);
  const specs = [
    house.bedrooms ? `${house.bedrooms} bd` : "",
    house.bathrooms ? `${house.bathrooms} ba` : "",
    house.squareFeet ? `${house.squareFeet.toLocaleString("en-CA")} sqft` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return `<a class="nb-card" href="${escapeHtml(hrefFor(house))}">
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
    </span>
  </a>`;
};

/** Admin cards open the listing; the website will pass its own link. */
const adminHref = (house: House) => `/dashboard/residential-listing/${house._id}`;

/** Popup body for one region pin, or for several merged at a far zoom. */
export const popupHtml = (pins: MapPin[], hrefFor: (house: House) => string = adminHref) => {
  const houses = pins.flatMap((pin) => pin.houses);
  const heading =
    pins.length === 1
      ? `${escapeHtml(pins[0].name)} · ${houses.length} ${houses.length === 1 ? "listing" : "listings"}`
      : `${houses.length} ${houses.length === 1 ? "listing" : "listings"} in ${pins.length} regions`;
  return `<div class="nb-popup">
    <div class="nb-popup-head">${heading}</div>
    ${
      houses.length
        ? `<div class="nb-popup-list">${houses.map((house) => cardHtml(house, hrefFor)).join("")}</div>`
        : `<p class="nb-popup-empty">No published listings in this region yet. Pick this region on a listing to add one.</p>`
    }
  </div>`;
};

/** Total listings under a group of pins — what a merged pin shows. */
export const sumCounts = (pins: MapPin[]) => pins.reduce((total, pin) => total + pin.count, 0);
