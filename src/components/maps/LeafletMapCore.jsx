import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Circle,
  MapContainer,
  Marker,
  Polygon,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { useTranslation } from "react-i18next";
import {
  MAP_CONFIG,
  MYSURU_DEFAULT_BOUNDS,
  MYSURU_DEFAULT_BOUNDARY,
  MYSURU_DEFAULT_CENTER,
  MYSURU_DEFAULT_ZOOM,
  MYSURU_MIN_ZOOM,
} from "./mapConfig";

// Custom vector pin avoids Leaflet's broken default PNG icon lookup under Vite bundling
const GO24_PIN_ICON = L.divIcon({
  className: "go24-map-pin-icon",
  html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:40px;transform:translate(-1px,-2px);">
    <svg width="30" height="38" viewBox="0 0 30 38" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M15 1C7.82 1 2 6.82 2 14C2 23.75 15 37 15 37C15 37 28 23.75 28 14C28 6.82 22.18 1 15 1Z" fill="#0369A1" stroke="#FFFFFF" stroke-width="2.2"/>
      <circle cx="15" cy="14" r="5" fill="#FFFFFF"/>
    </svg>
  </div>`,
  iconSize: [30, 38],
  iconAnchor: [15, 36],
  popupAnchor: [0, -34],
});

function MapViewportSync({ center, zoom, viewKey, onCenterChange }) {
  const map = useMap();
  const prevKeyRef = useRef(viewKey);

  useEffect(() => {
    if (prevKeyRef.current !== viewKey && center?.lat != null && center?.lng != null) {
      prevKeyRef.current = viewKey;
      map.setView([center.lat, center.lng], zoom ?? map.getZoom(), { animate: true });
    }
  }, [map, center?.lat, center?.lng, zoom, viewKey]);

  useMapEvents({
    moveend() {
      if (onCenterChange) {
        const c = map.getCenter();
        onCenterChange({ lat: c.lat, lng: c.lng });
      }
    },
  });

  return null;
}

function InteractiveClickLayer({ interactive, onSelectCoordinate }) {
  useMapEvents({
    click(event) {
      if (interactive && onSelectCoordinate) {
        onSelectCoordinate(event.latlng.lat, event.latlng.lng);
      }
    },
  });
  return null;
}

export default function LeafletMapCore({
  center = MYSURU_DEFAULT_CENTER,
  marker = null,
  zoom = MYSURU_DEFAULT_ZOOM,
  viewKey = 0,
  boundary = MYSURU_DEFAULT_BOUNDARY,
  bounds = MYSURU_DEFAULT_BOUNDS,
  accuracyCircle = null,
  interactive = false,
  height = 300,
  markerLabel = "Selected complaint location",
  onSelectCoordinate,
  onCenterChange,
}) {
  const { t } = useTranslation();
  const [tileErrorCount, setTileErrorCount] = useState(0);

  const boundaryRing = useMemo(
    () => (Array.isArray(boundary) && boundary.length >= 3 ? boundary : MYSURU_DEFAULT_BOUNDARY),
    [boundary]
  );

  const maxBounds = useMemo(() => {
    const b = bounds || MYSURU_DEFAULT_BOUNDS;
    const pad = 0.025;
    return [
      [b.south - pad, b.west - pad],
      [b.north + pad, b.east + pad],
    ];
  }, [bounds]);

  const markerHandlers = useMemo(
    () => ({
      dragend(event) {
        if (!interactive || !onSelectCoordinate) return;
        const pos = event.target.getLatLng();
        onSelectCoordinate(pos.lat, pos.lng);
      },
    }),
    [interactive, onSelectCoordinate]
  );

  const tileHandlers = useMemo(
    () => ({
      tileloadstart(event) {
        if (event?.tile) {
          event.tile.referrerPolicy = "strict-origin-when-cross-origin";
        }
      },
      tileerror() {
        setTileErrorCount((prev) => prev + 1);
      },
      tileload() {
        if (tileErrorCount > 0) setTileErrorCount(0);
      },
    }),
    [tileErrorCount]
  );

  const mapCenter = [
    center?.lat ?? MYSURU_DEFAULT_CENTER.lat,
    center?.lng ?? MYSURU_DEFAULT_CENTER.lng,
  ];

  const tileProps = {
    url: MAP_CONFIG.tileUrl,
    attribution: MAP_CONFIG.attribution,
    maxZoom: MAP_CONFIG.maxZoom,
    referrerPolicy: "strict-origin-when-cross-origin",
    eventHandlers: tileHandlers,
  };
  if (MAP_CONFIG.subdomains) {
    tileProps.subdomains = MAP_CONFIG.subdomains;
  }

  return (
    <div
      className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
      style={{ height: typeof height === "number" ? `${height}px` : height }}
    >
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        minZoom={MYSURU_MIN_ZOOM}
        maxZoom={MAP_CONFIG.maxZoom}
        maxBounds={maxBounds}
        maxBoundsViscosity={0.85}
        scrollWheelZoom={interactive}
        style={{ width: "100%", height: "100%" }}
      >
        <TileLayer {...tileProps} />

        <MapViewportSync
          center={center}
          zoom={zoom}
          viewKey={viewKey}
          onCenterChange={onCenterChange}
        />

        <InteractiveClickLayer
          interactive={interactive}
          onSelectCoordinate={onSelectCoordinate}
        />

        <Polygon
          positions={boundaryRing}
          pathOptions={{
            color: "#0284c7",
            weight: 2,
            dashArray: "6 6",
            fillColor: "#0ea5e9",
            fillOpacity: 0.04,
            interactive: false,
          }}
        />

        {accuracyCircle &&
          Number.isFinite(accuracyCircle.lat) &&
          Number.isFinite(accuracyCircle.lng) &&
          Number.isFinite(accuracyCircle.radiusMeters) && (
            <Circle
              center={[accuracyCircle.lat, accuracyCircle.lng]}
              radius={accuracyCircle.radiusMeters}
              pathOptions={{
                color: "#0ea5e9",
                fillColor: "#38bdf8",
                fillOpacity: 0.16,
                weight: 1.5,
                interactive: false,
              }}
            />
          )}

        {marker && Number.isFinite(marker.lat) && Number.isFinite(marker.lng) && (
          <Marker
            position={[marker.lat, marker.lng]}
            icon={GO24_PIN_ICON}
            draggable={interactive}
            keyboard={interactive}
            title={markerLabel}
            alt={markerLabel}
            eventHandlers={markerHandlers}
          />
        )}
      </MapContainer>

      {tileErrorCount >= 3 && (
        <div
          role="status"
          className="pointer-events-none absolute left-2 right-2 top-2 z-[500] rounded-lg border border-amber-300 bg-amber-50/95 px-3 py-1.5 text-xs font-medium text-amber-900 shadow-sm"
        >
          {t(
            "citizen.map.tile_unavailable",
            "Map tiles are temporarily unavailable. You can still place the pin or search for a locality."
          )}
        </div>
      )}
    </div>
  );
}
