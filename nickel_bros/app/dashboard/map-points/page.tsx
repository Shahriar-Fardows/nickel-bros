"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Check, Crosshair, Loader2, MapPin, MapPinOff, Search, X } from "lucide-react";
import Swal from "sweetalert2";
import { FOCUS_ZOOM, type LatLng, type MapPin as Pin } from "@/components/map/mapShared";
import { api, ApiError } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { DeliveryZone, House } from "@/lib/types";

const MapLoading = () => (
  <div className="flex h-full items-center justify-center bg-slate-50">
    <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
    <span className="sr-only">Loading map</span>
  </div>
);

/*
 * Google Maps when a key is configured, otherwise the free OpenStreetMap
 * fallback — so the screen works before the key exists and never breaks if
 * it is removed. Both only render in the browser.
 */
const USE_GOOGLE = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);

const HouseMap = USE_GOOGLE
  ? dynamic(() => import("@/components/map/GoogleHouseMap"), { ssr: false, loading: MapLoading })
  : dynamic(() => import("@/components/map/LeafletHouseMap"), { ssr: false, loading: MapLoading });

/** Google Places address search; only loaded when the Google engine is on. */
const GooglePlaceSearch = dynamic(() => import("@/components/map/GooglePlaceSearch"), {
  ssr: false,
});

type Filter = "all" | "placed" | "unplaced";
type SaveState = { kind: "idle" } | { kind: "saving" } | { kind: "saved" } | { kind: "error"; message: string };

interface GeocodeResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

const hasPin = (zone: DeliveryZone) => zone.mapPin?.lat != null && zone.mapPin?.lng != null;

/**
 * What the website counts for a region: published listings still for sale.
 * Mirrors `GET /houses/map` on the server, so the admin sees the same number.
 */
const onWebsite = (house: House) =>
  house.status === "published" && (house.houseStatus === "available" || house.houseStatus === "reserved");

/**
 * Map Points — a pin per region. The admin places each region (from Region
 * Management) on the map; a listing joins its region's pin the moment the
 * region is picked on the listing, and the pin's number is the count.
 */
export default function MapPointsPage() {
  const zonesState = useCollection<DeliveryZone>("/calculator/admin/zones", { limit: 200, sort: "name" });
  const housesState = useCollection<House>("/houses", { limit: 1000, sort: "-createdAt" });
  const zones = zonesState.items;
  const houses = housesState.items;
  const setZones = zonesState.setItems;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [term, setTerm] = useState("");
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [focus, setFocus] = useState<{ key: number; point: LatLng; zoom: number } | null>(null);

  const selected = zones.find((zone) => zone._id === selectedId) ?? null;

  /** Listings per region name — `House.region` stores the zone's name. */
  const byRegion = useMemo(() => {
    const map = new Map<string, { live: House[]; total: number }>();
    for (const house of houses) {
      if (!house.region) continue;
      const entry = map.get(house.region) ?? { live: [], total: 0 };
      entry.total += 1;
      if (onWebsite(house)) entry.live.push(house);
      map.set(house.region, entry);
    }
    return map;
  }, [houses]);

  const pins: Pin[] = useMemo(
    () =>
      zones.filter(hasPin).map((zone) => {
        const live = byRegion.get(zone.name)?.live ?? [];
        return {
          id: zone._id,
          name: zone.name,
          lat: zone.mapPin!.lat,
          lng: zone.mapPin!.lng,
          count: live.length,
          houses: live,
        };
      }),
    [zones, byRegion]
  );

  const flyTo = useCallback((point: LatLng, zoom = FOCUS_ZOOM) => {
    setFocus((prev) => ({ key: (prev?.key ?? 0) + 1, point, zoom }));
  }, []);

  /* ------------------------------ saving ------------------------------ */

  // The "Saved" confirmation holds for a beat, then gets out of the way.
  useEffect(() => {
    if (save.kind !== "saved") return;
    const timer = window.setTimeout(() => setSave({ kind: "idle" }), 2000);
    return () => window.clearTimeout(timer);
  }, [save]);

  /**
   * Write one region's pin. The list updates first so the map answers the
   * click at once; a failed request puts the old position back and says why.
   */
  const savePin = async (id: string, point: LatLng | null) => {
    const before = zones.find((zone) => zone._id === id)?.mapPin ?? null;
    const apply = (mapPin: DeliveryZone["mapPin"]) =>
      setZones((items) => items.map((zone) => (zone._id === id ? { ...zone, mapPin } : zone)));

    const next = point ? { lat: Number(point.lat.toFixed(6)), lng: Number(point.lng.toFixed(6)) } : null;
    apply(next);
    setSave({ kind: "saving" });
    try {
      await api.patch(`/calculator/admin/zones/${id}`, { mapPin: next });
      setSave({ kind: "saved" });
    } catch (err) {
      apply(before);
      setSave({
        kind: "error",
        message: err instanceof ApiError ? err.message : "Could not save the pin.",
      });
    }
  };

  /* ------------------------------ actions ----------------------------- */

  const select = useCallback(
    (id: string) => {
      const zone = zones.find((item) => item._id === id);
      setSelectedId(id);
      setSave({ kind: "idle" });
      if (zone && hasPin(zone)) {
        setPlacing(false);
        flyTo(zone.mapPin!);
      } else {
        // A region with no pin has only one useful next step.
        setPlacing(true);
      }
    },
    [zones, flyTo]
  );

  const place = (point: LatLng) => {
    if (!selectedId) return;
    setPlacing(false);
    void savePin(selectedId, point);
  };

  const removePin = async () => {
    if (!selected) return;
    const result = await Swal.fire({
      title: "Remove from map?",
      text: `${selected.name} and its listings will no longer show on the website map. The region and its listings stay.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#fca311",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Remove pin",
    });
    if (result.isConfirmed) void savePin(selected._id, null);
  };

  // Escape backs out of placing mode, then out of the selection.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (placing) setPlacing(false);
      else setSelectedId(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [placing]);

  /* ------------------------------- list ------------------------------- */

  const placedCount = zones.filter(hasPin).length;

  const visible = useMemo(() => {
    const needle = term.trim().toLowerCase();
    return zones.filter((zone) => {
      if (filter === "placed" && !hasPin(zone)) return false;
      if (filter === "unplaced" && hasPin(zone)) return false;
      return !needle || zone.name.toLowerCase().includes(needle);
    });
  }, [zones, filter, term]);

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: zones.length },
    { key: "placed", label: "On map", count: placedCount },
    { key: "unplaced", label: "Not placed", count: zones.length - placedCount },
  ];

  return (
    <div className="flex flex-col gap-5 lg:h-[calc(100vh-6rem)]">
      {/* Page header */}
      <header className="shrink-0">
        <nav className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Link href="/dashboard/residential-listing" className="transition-colors hover:text-slate-700">
            Residential
          </Link>
          <span>&gt;</span>
          <span className="font-semibold text-[#fca311]">Map Points</span>
        </nav>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Map Points
        </h1>
        <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
          Place each region on the map. A listing joins its region&apos;s pin as soon as the region is
          picked on the listing, and the pin shows how many there are.
        </p>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden rounded-md border border-slate-200 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Map column */}
        <section className="flex min-h-[480px] min-w-0 flex-col lg:min-h-0" aria-label="Map">
          <MapToolbar
            selected={selected}
            placing={placing}
            save={save}
            onStartPlacing={() => setPlacing(true)}
            onCancelPlacing={() => setPlacing(false)}
            onRemove={() => void removePin()}
            onJump={(point, zoom) => flyTo(point, zoom ?? 12)}
          />
          <div className="relative min-h-0 flex-1">
            <HouseMap
              pins={pins}
              selectedId={selectedId}
              placing={placing}
              onSelect={select}
              onPlace={place}
              onMove={(id, point) => void savePin(id, point)}
              focus={focus}
            />
          </div>
        </section>

        {/* Region column */}
        <aside
          className="flex min-h-0 flex-col border-t border-slate-200 bg-white lg:border-l lg:border-t-0"
          aria-label="Regions"
        >
          <div className="shrink-0 space-y-3 border-b border-slate-200 p-3">
            <div className="flex items-center gap-2">
              <label className="relative block flex-1">
                <span className="sr-only">Search regions</span>
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  placeholder="Search regions"
                  className="h-9 w-full rounded-[5px] border border-slate-200 bg-white pl-8 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#fca311] focus:outline-none focus:ring-2 focus:ring-[#fca311]/25"
                />
              </label>
              <Link
                href="/dashboard/region-management"
                className="flex h-9 shrink-0 items-center rounded-[5px] border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Add region
              </Link>
            </div>
            <div role="tablist" aria-label="Filter regions" className="flex gap-1">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.key}
                  onClick={() => setFilter(tab.key)}
                  className={`flex h-8 items-center gap-1.5 rounded-[5px] px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    filter === tab.key
                      ? "bg-[#141b2d] text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                  <span className={`tabular-nums ${filter === tab.key ? "text-slate-300" : "text-slate-400"}`}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <RegionList
            zones={visible}
            byRegion={byRegion}
            loading={zonesState.loading || housesState.loading}
            error={zonesState.error ?? housesState.error}
            hasAny={zones.length > 0}
            selectedId={selectedId}
            onSelect={select}
          />
        </aside>
      </div>
    </div>
  );
}

/* ==================================================================== */
/* Toolbar above the map: address search on the left, what the admin    */
/* can do with the selected region on the right.                         */
/* ==================================================================== */

function MapToolbar({
  selected,
  placing,
  save,
  onStartPlacing,
  onCancelPlacing,
  onRemove,
  onJump,
}: {
  selected: DeliveryZone | null;
  placing: boolean;
  save: SaveState;
  onStartPlacing: () => void;
  onCancelPlacing: () => void;
  onRemove: () => void;
  onJump: (point: LatLng, zoom?: number) => void;
}) {
  const name = selected?.name ?? "";

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-3 py-2.5">
      {USE_GOOGLE ? (
        <GooglePlaceSearch onJump={onJump} fallback={<AddressSearch onJump={onJump} />} />
      ) : (
        <AddressSearch onJump={onJump} />
      )}

      <div className="ml-auto flex min-w-0 items-center gap-2 text-sm" aria-live="polite">
        <SaveStatus save={save} />

        {!selected && <span className="text-slate-500">Select a region to place or move its pin.</span>}

        {selected && placing && (
          <>
            <Crosshair className="h-4 w-4 shrink-0 text-[#fca311]" />
            <span className="min-w-0 truncate text-slate-700">
              Click the map to place <strong className="font-semibold text-slate-900">{name}</strong>
            </span>
            <ToolbarButton onClick={onCancelPlacing}>Cancel</ToolbarButton>
          </>
        )}

        {selected && !placing && hasPin(selected) && (
          <>
            <span className="min-w-0 truncate text-slate-700">
              Drag the amber pin to move <strong className="font-semibold text-slate-900">{name}</strong>
            </span>
            <ToolbarButton onClick={onStartPlacing}>Re-place</ToolbarButton>
            <ToolbarButton onClick={onRemove} tone="danger">
              Remove
            </ToolbarButton>
          </>
        )}

        {selected && !placing && !hasPin(selected) && (
          <>
            <span className="min-w-0 truncate text-slate-700">
              <strong className="font-semibold text-slate-900">{name}</strong> is not on the map
            </span>
            <ToolbarButton onClick={onStartPlacing} tone="primary">
              Place pin
            </ToolbarButton>
          </>
        )}
      </div>
    </div>
  );
}

function ToolbarButton({
  children,
  onClick,
  tone = "default",
}: {
  children: React.ReactNode;
  onClick: () => void;
  tone?: "default" | "primary" | "danger";
}) {
  const tones = {
    default: "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
    primary: "border-[#fca311] bg-[#fca311] text-slate-900 hover:bg-[#f59e0b]",
    danger: "border-slate-200 bg-white text-red-600 hover:border-red-200 hover:bg-red-50",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-8 shrink-0 rounded-[5px] border px-3 text-xs font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fca311] focus-visible:ring-offset-1 ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

function SaveStatus({ save }: { save: SaveState }) {
  if (save.kind === "saving")
    return (
      <span className="flex shrink-0 items-center gap-1.5 text-xs text-slate-500">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving
      </span>
    );
  if (save.kind === "saved")
    return (
      <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700">
        <Check className="h-3.5 w-3.5" /> Saved
      </span>
    );
  if (save.kind === "error")
    return <span className="shrink-0 text-xs font-semibold text-red-600">{save.message}</span>;
  return null;
}

/**
 * Address lookup through OpenStreetMap's Nominatim — the search for the
 * Leaflet map, and the fallback if Google Places is not enabled on the key. It only moves the camera;
 * the pin is still set by a click, so a fuzzy match never lands a listing in
 * the wrong town unseen. Nominatim asks for at most one request a second,
 * hence search-on-submit rather than on every keystroke.
 */
function AddressSearch({ onJump }: { onJump: (point: LatLng) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const boxRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setResults(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const search = async (event: React.FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (!q || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("format", "json");
      url.searchParams.set("limit", "5");
      url.searchParams.set("countrycodes", "ca,us");
      url.searchParams.set("q", q);
      const response = await fetch(url, { headers: { "Accept-Language": "en" } });
      if (!response.ok) throw new Error(String(response.status));
      setResults((await response.json()) as GeocodeResult[]);
    } catch {
      setResults(null);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const pick = (result: GeocodeResult) => {
    onJump({ lat: Number(result.lat), lng: Number(result.lon) });
    setResults(null);
  };

  return (
    <form ref={boxRef} onSubmit={search} className="relative w-full sm:w-80" role="search">
      <label className="relative block">
        <span className="sr-only">Find an address</span>
        {busy ? (
          <Loader2 className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />
        ) : (
          <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        )}
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setFailed(false);
          }}
          placeholder="Find an address or town, press Enter"
          className="h-8 w-full rounded-[5px] border border-slate-200 bg-white pl-8 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#fca311] focus:outline-none focus:ring-2 focus:ring-[#fca311]/25"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear address"
            onClick={() => {
              setQuery("");
              setResults(null);
            }}
            className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </label>

      {(results || failed) && (
        <div className="absolute left-0 right-0 top-full z-[1000] mt-1 overflow-hidden rounded-md border border-slate-200 bg-white shadow-lg">
          {failed && <p className="px-3 py-2.5 text-sm text-slate-500">Address search is not responding. Try again.</p>}
          {results && results.length === 0 && (
            <p className="px-3 py-2.5 text-sm text-slate-500">No place found for “{query}”.</p>
          )}
          {results?.map((result) => (
            <button
              key={result.place_id}
              type="button"
              onClick={() => pick(result)}
              className="block w-full border-b border-slate-100 px-3 py-2 text-left text-sm text-slate-700 last:border-b-0 hover:bg-slate-50 cursor-pointer"
            >
              {result.display_name}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}

/* ==================================================================== */
/* Region column                                                         */
/* ==================================================================== */

function RegionList({
  zones,
  byRegion,
  loading,
  error,
  hasAny,
  selectedId,
  onSelect,
}: {
  zones: DeliveryZone[];
  byRegion: Map<string, { live: House[]; total: number }>;
  loading: boolean;
  error: string | null;
  hasAny: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        <span className="sr-only">Loading regions</span>
      </div>
    );
  }

  if (error) return <p className="px-4 py-6 text-sm text-red-600">{error}</p>;

  if (!zones.length) {
    return (
      <div className="px-4 py-10 text-center">
        <MapPinOff className="mx-auto h-5 w-5 text-slate-400" />
        <p className="mt-2 text-sm font-semibold text-slate-800">
          {hasAny ? "No regions match" : "No regions yet"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {hasAny ? "Try another search or filter." : "Add a region in Region Management, then place it here."}
        </p>
      </div>
    );
  }

  return (
    <ul className="min-h-0 flex-1 overflow-y-auto">
      {zones.map((zone) => {
        const isSelected = zone._id === selectedId;
        const counts = byRegion.get(zone.name);
        const live = counts?.live.length ?? 0;
        const hidden = (counts?.total ?? 0) - live;
        return (
          <li key={zone._id} className="border-b border-slate-100 last:border-b-0">
            <button
              type="button"
              onClick={() => onSelect(zone._id)}
              aria-pressed={isSelected}
              className={`relative flex w-full items-center gap-3 px-3 py-3 text-left transition-colors cursor-pointer focus:outline-none focus-visible:bg-slate-50 ${
                isSelected ? "bg-amber-50/60" : "hover:bg-slate-50"
              }`}
            >
              {isSelected && <span className="absolute inset-y-0 left-0 w-1 bg-[#fca311]" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">{zone.name}</span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  <span className="tabular-nums">{live}</span> {live === 1 ? "listing" : "listings"} on the website
                  {hidden > 0 && (
                    <span className="text-slate-400">
                      {" "}
                      · <span className="tabular-nums">{hidden}</span> draft or sold
                    </span>
                  )}
                </span>
              </span>
              {hasPin(zone) ? (
                <MapPin className="h-4 w-4 shrink-0 fill-[#141b2d] text-[#141b2d]" aria-label="On map" />
              ) : (
                <span className="shrink-0 text-[11px] font-medium text-slate-400">Not placed</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
