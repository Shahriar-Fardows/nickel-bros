"use client";

/**
 * Leaflet map of region pins — the fallback when no Google Maps key is
 * configured. Driven imperatively: Leaflet owns its DOM, so the map mounts
 * once and markers are synced from props in effects. Load it with
 * `next/dynamic` + `ssr: false`; Leaflet reads `window` at import time.
 *
 * At a far zoom, nearby region pins merge into one pin showing their summed
 * count. The selected region's pin is kept out of the merging so it never
 * hides and can be dragged.
 */

import { useEffect, useRef } from "react";
import L from "leaflet";
import { MarkerClusterGroup } from "leaflet.markercluster";
import "leaflet/dist/leaflet.css";
import {
  DEFAULT_CENTER,
  DEFAULT_ZOOM,
  HouseMapProps,
  MapPin,
  pinHtml,
  pinSize,
  popupHtml,
  sumCounts,
} from "./mapShared";

const pinIcon = (count: number, selected = false) => {
  const { width, height } = pinSize(count);
  return L.divIcon({
    className: "nb-pin",
    iconSize: [width, height],
    // Anchored at the tip, so a pin points at its spot.
    iconAnchor: [width / 2, height - 1],
    popupAnchor: [0, -height + 4],
    html: pinHtml(count, selected),
  });
};

type PinMarker = L.Marker & { options: L.MarkerOptions & { pin?: MapPin } };
const pinOf = (marker: L.Marker) => (marker as PinMarker).options.pin;

const POPUP = { maxWidth: 340, minWidth: 300, className: "nb-leaflet-popup" };

export default function LeafletHouseMap({
  pins,
  selectedId,
  placing,
  onSelect,
  onPlace,
  onMove,
  focus,
  hrefFor,
}: HouseMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterRef = useRef<L.MarkerClusterGroup | null>(null);
  const selectedLayerRef = useRef<L.LayerGroup | null>(null);
  const fittedRef = useRef(false);

  // Leaflet handlers are bound once; read the latest props through a ref.
  const live = useRef({ placing, onSelect, onPlace, onMove, hrefFor });
  useEffect(() => {
    live.current = { placing, onSelect, onPlace, onMove, hrefFor };
  });

  /* ---------------------------- mount once ---------------------------- */
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng],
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
      maxClusterRadius: 48,
      iconCreateFunction: (group: L.MarkerCluster) => {
        const children: L.Marker[] = group.getAllChildMarkers();
        return pinIcon(sumCounts(children.map(pinOf).filter((pin): pin is MapPin => Boolean(pin))));
      },
    });

    // A merged pin opens the listings it holds; zooming stays on the wheel
    // and the +/- buttons.
    cluster.on("clusterclick", (event: L.LeafletEvent) => {
      const clusterEvent = event as L.LeafletEvent & { layer: L.MarkerCluster; originalEvent?: Event };
      // markercluster 2.x still zooms on click unless the event is cancelled.
      clusterEvent.originalEvent?.preventDefault();
      const children: L.Marker[] = clusterEvent.layer.getAllChildMarkers();
      const group = children.map(pinOf).filter((pin): pin is MapPin => Boolean(pin));
      L.popup(POPUP).setLatLng(clusterEvent.layer.getLatLng()).setContent(popupHtml(group, live.current.hrefFor)).openOn(map);
    });

    cluster.addTo(map);
    const selectedLayer = L.layerGroup().addTo(map);

    map.on("click", (event: L.LeafletMouseEvent) => {
      if (live.current.placing) live.current.onPlace(event.latlng);
    });

    mapRef.current = map;
    clusterRef.current = cluster;
    selectedLayerRef.current = selectedLayer;

    const container = containerRef.current;
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(container);

    return () => {
      resize.disconnect();
      map.remove();
      mapRef.current = null;
      clusterRef.current = null;
      selectedLayerRef.current = null;
      /* The framing belongs to the map, not to this component. React
         builds the map twice in development — frames the first one,
         throws it away, and the second then believed it had already
         been framed, so it sat at its starting zoom showing a
         continent while the pins huddled in one corner. */
      fittedRef.current = false;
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

    const markers: L.Marker[] = [];
    for (const pin of pins) {
      const isSelected = pin.id === selectedId;
      const marker = L.marker([pin.lat, pin.lng], {
        icon: pinIcon(pin.count, isSelected),
        draggable: isSelected,
        keyboard: true,
        title: `${pin.name} — ${pin.count} listings`,
        zIndexOffset: isSelected ? 1000 : 0,
        pin,
      } as L.MarkerOptions & { pin: MapPin });

      marker.bindPopup(popupHtml([pin], live.current.hrefFor), POPUP);
      marker.on("click", () => live.current.onSelect(pin.id));
      marker.on("dragend", () => {
        const point = marker.getLatLng();
        live.current.onMove(pin.id, { lat: point.lat, lng: point.lng });
      });

      if (isSelected) selectedLayer.addLayer(marker);
      else markers.push(marker);
    }
    cluster.addLayers(markers);

    // Frame the pins the first time we have any; after that the camera is
    // the admin's and must not jump on every save.
    //
    // Two things stop that from happening on its own. Leaflet frames
    // against the box it last measured, and on a narrow screen this
    // panel is still flat when the pins arrive — so it is only counted
    // as framed once the box is really there. And an animated frame
    // asks for a transition that never finishes this early in the
    // page's life, which left the map sitting at its starting zoom
    // showing a continent with every pin in one huddle; the first view
    // is not a journey anyway, so it simply opens there.
    if (!fittedRef.current && pins.length) {
      const bounds = L.latLngBounds(pins.map((pin) => [pin.lat, pin.lng]));

      const frame = () => {
        const box = containerRef.current;
        if (!box?.clientWidth || !box.clientHeight) return false;
        fittedRef.current = true;
        map.invalidateSize();
        map.fitBounds(bounds, {
          padding: [48, 48],
          maxZoom: 10,
          animate: false,
        });
        return true;
      };

      if (!frame() && containerRef.current) {
        const watch = new ResizeObserver(() => {
          if (frame()) watch.disconnect();
        });
        watch.observe(containerRef.current);
        return () => watch.disconnect();
      }
    }
  }, [pins, selectedId]);

  /* ------------------------------ camera ------------------------------ */
  useEffect(() => {
    if (!focus || !mapRef.current) return;
    mapRef.current.flyTo([focus.point.lat, focus.point.lng], focus.zoom, { duration: 0.6 });
  }, [focus]);

  // Leaflet adds its own classes to its container; React must never rewrite
  // that element's className, so the class that changes lives on a wrapper.
  return (
    <div className={`h-full w-full ${placing ? "nb-map-placing" : ""}`}>
      <div ref={containerRef} className="nb-map h-full w-full" role="application" aria-label="Region map" />
    </div>
  );
}
