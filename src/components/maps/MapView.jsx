import React, { Component, Suspense, lazy } from "react";
import { ExternalLink, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { buildOsmUrl } from "./geoUtils";
import {
  MYSURU_DEFAULT_BOUNDARY,
  MYSURU_DEFAULT_BOUNDS,
  MYSURU_DEFAULT_CENTER,
  MYSURU_DETAIL_ZOOM,
} from "./mapConfig";

const LazyLeafletMapCore = lazy(() => import("./LeafletMapCore"));

class MapErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function MapLoadingSkeleton({ height = 240 }) {
  return (
    <div
      className="flex w-full animate-pulse items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-xs text-slate-500"
      style={{ height: typeof height === "number" ? `${height}px` : height }}
      aria-busy="true"
    >
      <span className="flex items-center gap-1.5">
        <MapPin className="h-4 w-4 text-sky-600" />
        <span>Loading map…</span>
      </span>
    </div>
  );
}

function MapCrashFallback({ lat, lng, height = 240, osmLabel }) {
  return (
    <div
      className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-600"
      style={{ height: typeof height === "number" ? `${height}px` : height }}
    >
      <MapPin className="h-5 w-5 text-sky-700" />
      {Number.isFinite(lat) && Number.isFinite(lng) && (
        <>
          <span className="font-mono text-slate-700">
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </span>
          <a
            href={buildOsmUrl(lat, lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-sky-700 underline hover:text-sky-800"
          >
            {osmLabel}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </>
      )}
    </div>
  );
}

export default function MapView({
  lat,
  lng,
  center,
  zoom = MYSURU_DETAIL_ZOOM,
  viewKey = 0,
  boundary = MYSURU_DEFAULT_BOUNDARY,
  bounds = MYSURU_DEFAULT_BOUNDS,
  accuracyCircle = null,
  interactive = false,
  height = 240,
  showExternalLink = true,
  markerLabel,
  onSelectCoordinate,
  onCenterChange,
}) {
  const { t } = useTranslation();
  const hasCoord = Number.isFinite(lat) && Number.isFinite(lng);
  const resolvedCenter = center || (hasCoord ? { lat, lng } : MYSURU_DEFAULT_CENTER);
  const marker = hasCoord ? { lat, lng } : null;
  const openOsmText = t("common.open_openstreetmap", "View on OpenStreetMap");

  return (
    <div className="space-y-2 relative z-0 isolate">
      <MapErrorBoundary
        fallback={
          <MapCrashFallback
            lat={resolvedCenter.lat}
            lng={resolvedCenter.lng}
            height={height}
            osmLabel={openOsmText}
          />
        }
      >
        <Suspense fallback={<MapLoadingSkeleton height={height} />}>
          <LazyLeafletMapCore
            center={resolvedCenter}
            marker={marker}
            zoom={zoom}
            viewKey={viewKey}
            boundary={boundary}
            bounds={bounds}
            accuracyCircle={accuracyCircle}
            interactive={interactive}
            height={height}
            markerLabel={markerLabel || t("citizen.map.marker_label", "Pinned location in Mysuru")}
            onSelectCoordinate={onSelectCoordinate}
            onCenterChange={onCenterChange}
          />
        </Suspense>
      </MapErrorBoundary>

      {showExternalLink && hasCoord && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-mono text-slate-600">
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </span>
          <a
            href={buildOsmUrl(lat, lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:text-sky-800 hover:underline"
          >
            <span>{openOsmText}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}
