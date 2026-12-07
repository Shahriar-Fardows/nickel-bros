"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Check, Crosshair, Loader2, MapPin, MapPinOff, Search, X } from "lucide-react";
import Swal from "sweetalert2";
import { hasPin, type LatLng } from "@/components/map/mapShared";
import { api, ApiError, fileUrl } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { House, formatMoney, text as localText } from "@/lib/types";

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

const cityLine = (house: House) =>
  [house.currentLocation?.city, house.currentLocation?.province].filter(Boolean).join(", ");

export default function MapPointsPage() {
  const { items: houses, loading, error, setItems } = useCollection<House>("/houses", {
    limit: 500,
    sort: "-createdAt",
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [term, setTerm] = useState("");
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [focus, setFocus] = useState<{ key: number; point: LatLng; zoom: number } | null>(null);

  const selected = houses.find((house) => house._id === selectedId) ?? null;
  const placedCount = houses.filter(hasPin).length;

  const flyTo = useCallback((point: LatLng, zoom = 13) => {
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
   * Write one pin. The list updates first so the map answers the click at
   * once; a failed request puts the old position back and says why.
   * Dotted paths touch only lat/lng — the address the listing form owns
   * stays as it is.
   */
  const savePoint = async (id: string, point: LatLng | null) => {
    const before = houses.find((house) => house._id === id)?.currentLocation;
    const apply = (location: House["currentLocation"]) =>
      setItems((items) =>
        items.map((house) => (house._id === id ? { ...house, currentLocation: location } : house))
      );

    apply({ ...before, lat: point?.lat ?? null, lng: point?.lng ?? null });
    setSave({ kind: "saving" });
    try {
      await api.patch(`/houses/${id}`, {
        "currentLocation.lat": point ? Number(point.lat.toFixed(6)) : null,
        "currentLocation.lng": point ? Number(point.lng.toFixed(6)) : null,
      });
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
      const house = houses.find((item) => item._id === id);
      setSelectedId(id);
      setSave({ kind: "idle" });
      if (house && hasPin(house)) {
        setPlacing(false);
        flyTo({ lat: house.currentLocation!.lat!, lng: house.currentLocation!.lng! });
      } else {
        // A listing with no pin has only one useful next step.
        setPlacing(true);
      }
    },
    [houses, flyTo]
  );

  const place = (point: LatLng) => {
    if (!selectedId) return;
    setPlacing(false);
    void savePoint(selectedId, point);
  };

  const removePin = async () => {
    if (!selected) return;
    const result = await Swal.fire({
      title: "Remove from map?",
      text: `${localText(selected.title)} will no longer show on the website map. The listing itself stays.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#fca311",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Remove pin",
    });
    if (result.isConfirmed) void savePoint(selected._id, null);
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

  const visible = useMemo(() => {
    const needle = term.trim().toLowerCase();
    return houses.filter((house) => {
      if (filter === "placed" && !hasPin(house)) return false;
      if (filter === "unplaced" && hasPin(house)) return false;
      if (!needle) return true;
      return `${localText(house.title)} ${cityLine(house)}`.toLowerCase().includes(needle);
    });
  }, [houses, filter, term]);

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: houses.length },
    { key: "placed", label: "On map", count: placedCount },
    { key: "unplaced", label: "Not placed", count: houses.length - placedCount },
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
          Pick a listing, then click the map to pin it. Published listings with a pin appear on the
          website map.
        </p>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden rounded-md border border-slate-200 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Map column */}
        <section className="flex min-h-[480px] min-w-0 flex-col lg:min-h-0" aria-label="Map">
          <MapToolbar
            selected={selected}
            placing={placing}
            save={save}
            onStartPlacing={() => setPlacing(true)}
            onCancelPlacing={() => setPlacing(false)}
            onRemove={() => void removePin()}
            onJump={(point, zoom) => flyTo(point, zoom ?? 15)}
          />
          <div className="relative min-h-0 flex-1">
            <HouseMap
              houses={houses}
              selectedId={selectedId}
              placing={placing}
              onSelect={select}
              onPlace={place}
              onMove={(id, point) => void savePoint(id, point)}
              focus={focus}
            />
          </div>
        </section>

        {/* Listing column */}
        <aside
          className="flex min-h-0 flex-col border-t border-slate-200 bg-white lg:border-l lg:border-t-0"
          aria-label="Listings"
        >
          <div className="shrink-0 space-y-3 border-b border-slate-200 p-3">
            <label className="relative block">
              <span className="sr-only">Search listings</span>
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Search listings"
                className="h-9 w-full rounded-[5px] border border-slate-200 bg-white pl-8 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#fca311] focus:outline-none focus:ring-2 focus:ring-[#fca311]/25"
              />
            </label>
            <div role="tablist" aria-label="Filter listings" className="flex gap-1">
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
                  <span
                    className={`tabular-nums ${filter === tab.key ? "text-slate-300" : "text-slate-400"}`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <ListingList
            houses={visible}
            loading={loading}
            error={error}
            hasAny={houses.length > 0}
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
/* can do with the current selection on the right.                      */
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
  selected: House | null;
  placing: boolean;
  save: SaveState;
  onStartPlacing: () => void;
  onCancelPlacing: () => void;
  onRemove: () => void;
  onJump: (point: LatLng, zoom?: number) => void;
}) {
  const name = selected ? localText(selected.title) : "";

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-3 py-2.5">
      {USE_GOOGLE ? (
        <GooglePlaceSearch onJump={onJump} fallback={<AddressSearch onJump={onJump} />} />
      ) : (
        <AddressSearch onJump={onJump} />
      )}

      <div className="ml-auto flex min-w-0 items-center gap-2 text-sm" aria-live="polite">
        <SaveStatus save={save} />

        {!selected && (
          <span className="text-slate-500">Select a listing to place or move its pin.</span>
        )}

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
/* Listing column                                                        */
/* ==================================================================== */

function ListingList({
  houses,
  loading,
  error,
  hasAny,
  selectedId,
  onSelect,
}: {
  houses: House[];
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
        <span className="sr-only">Loading listings</span>
      </div>
    );
  }

  if (error) {
    return <p className="px-4 py-6 text-sm text-red-600">{error}</p>;
  }

  if (!houses.length) {
    return (
      <div className="px-4 py-10 text-center">
        <MapPinOff className="mx-auto h-5 w-5 text-slate-400" />
        <p className="mt-2 text-sm font-semibold text-slate-800">
          {hasAny ? "No listings match" : "No listings yet"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {hasAny ? "Try another search or filter." : "Add a residential listing first, then pin it here."}
        </p>
        {!hasAny && (
          <Link
            href="/dashboard/residential-listing/add-listing"
            className="mt-3 inline-flex h-8 items-center rounded-[5px] bg-[#fca311] px-3 text-xs font-semibold text-slate-900 hover:bg-[#f59e0b]"
          >
            Add listing
          </Link>
        )}
      </div>
    );
  }

  return (
    <ul className="min-h-0 flex-1 overflow-y-auto">
      {houses.map((house) => {
        const isSelected = house._id === selectedId;
        const photo = fileUrl(house.thumbnail?.thumbnailUrl || house.thumbnail?.url);
        const pinned = hasPin(house);
        return (
          <li key={house._id} className="border-b border-slate-100 last:border-b-0">
            <button
              type="button"
              onClick={() => onSelect(house._id)}
              aria-pressed={isSelected}
              className={`relative flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer focus:outline-none focus-visible:bg-slate-50 ${
                isSelected ? "bg-amber-50/60" : "hover:bg-slate-50"
              }`}
            >
              {isSelected && <span className="absolute inset-y-0 left-0 w-1 bg-[#fca311]" />}
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" className="h-11 w-14 shrink-0 rounded-[5px] object-cover bg-slate-100" />
              ) : (
                <span className="h-11 w-14 shrink-0 rounded-[5px] bg-slate-100" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {localText(house.title) || "Untitled listing"}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="tabular-nums">{formatMoney(house.price, house.currency)}</span>
                  {cityLine(house) && (
                    <>
                      <span aria-hidden>·</span>
                      <span className="truncate">{cityLine(house)}</span>
                    </>
                  )}
                </span>
                {house.status !== "published" && (
                  <span className="mt-0.5 block text-[11px] font-semibold text-amber-700">
                    {house.status.charAt(0).toUpperCase() + house.status.slice(1)} — hidden from website
                  </span>
                )}
              </span>
              {pinned ? (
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
