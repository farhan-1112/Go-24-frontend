import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crosshair,
  Home,
  Loader2,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { citizenApi } from "../../api/citizenApi";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import MapView from "./MapView";
import { isInsideMysuruBoundary } from "./geoUtils";
import {
  MYSURU_DEFAULT_BOUNDARY,
  MYSURU_DEFAULT_BOUNDS,
  MYSURU_DEFAULT_CENTER,
  MYSURU_DEFAULT_ZOOM,
  MYSURU_DETAIL_ZOOM,
} from "./mapConfig";

const DEFAULT_PINCODES = Array.from({ length: 30 }, (_, i) => `5700${String(i + 1).padStart(2, "0")}`);
const NUDGE_STEP_DEG = 0.00045; // ~50m per keyboard step

export function LocationPicker({
  lat,
  lng,
  locality,
  pincode,
  boundary: boundaryProp,
  allowedPincodes: allowedPincodesProp,
  onChange,
  onBrowserLocationDetected,
}) {
  const { t } = useTranslation();
  const listboxId = useId();
  const comboId = useId();

  const [serviceArea, setServiceArea] = useState({
    center: MYSURU_DEFAULT_CENTER,
    bounds: MYSURU_DEFAULT_BOUNDS,
    boundary: boundaryProp || MYSURU_DEFAULT_BOUNDARY,
    pincodes: allowedPincodesProp || DEFAULT_PINCODES,
    default_zoom: MYSURU_DEFAULT_ZOOM,
  });

  const [mapCenter, setMapCenter] = useState(() =>
    Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : MYSURU_DEFAULT_CENTER
  );
  const [mapZoom, setMapZoom] = useState(() =>
    Number.isFinite(lat) && Number.isFinite(lng) ? MYSURU_DETAIL_ZOOM : MYSURU_DEFAULT_ZOOM
  );
  const [viewKey, setViewKey] = useState(0);

  // Search combobox state
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [outsideHint, setOutsideHint] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  // Geolocation, validation & reverse-lookup state
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState(null);
  const [poorAccuracyMeters, setPoorAccuracyMeters] = useState(null);
  const [accuracyCircle, setAccuracyCircle] = useState(null);
  const [outsideError, setOutsideError] = useState(false);
  const [reverseLoading, setReverseLoading] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const searchAbortRef = useRef(null);
  const searchDebounceRef = useRef(null);
  const reverseDebounceRef = useRef(null);
  const comboboxWrapperRef = useRef(null);

  // Keep latest locality/pincode/onChange accessible inside async callbacks without stale closures
  const latestPropsRef = useRef({ locality, pincode, onChange });
  latestPropsRef.current = { locality, pincode, onChange };

  useEffect(() => {
    let cancelled = false;
    citizenApi
      .getServiceArea?.()
      .then((data) => {
        if (cancelled || !data) return;
        setServiceArea({
          center: data.center || MYSURU_DEFAULT_CENTER,
          bounds: data.bounds || MYSURU_DEFAULT_BOUNDS,
          boundary:
            Array.isArray(data.boundary) && data.boundary.length >= 3
              ? data.boundary
              : MYSURU_DEFAULT_BOUNDARY,
          pincodes:
            Array.isArray(data.pincodes) && data.pincodes.length > 0
              ? data.pincodes
              : DEFAULT_PINCODES,
          default_zoom: data.default_zoom || MYSURU_DEFAULT_ZOOM,
        });
      })
      .catch(() => {
        // Fallback serviceArea defaults stay active if metadata fetch fails
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (comboboxWrapperRef.current && !comboboxWrapperRef.current.contains(e.target)) {
        setSearchOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    return () => {
      if (searchAbortRef.current) searchAbortRef.current.abort();
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      if (reverseDebounceRef.current) clearTimeout(reverseDebounceRef.current);
    };
  }, []);

  const activeBoundary = boundaryProp || serviceArea.boundary;
  const activePincodes = useMemo(
    () => new Set(allowedPincodesProp || serviceArea.pincodes || DEFAULT_PINCODES),
    [allowedPincodesProp, serviceArea.pincodes]
  );

  const scheduleReverseLookup = useCallback((nextLat, nextLng) => {
    if (reverseDebounceRef.current) clearTimeout(reverseDebounceRef.current);
    reverseDebounceRef.current = setTimeout(async () => {
      setReverseLoading(true);
      try {
        const res = await citizenApi.reverseGeocode(nextLat, nextLng);
        if (res && res.inside_service_area === false) {
          setOutsideError(true);
          return;
        }
        const resolvedLoc = (res?.locality || "").trim();
        const resolvedPin = res?.pincode_in_allow_list ? (res?.pincode || "").trim() : "";
        const curr = latestPropsRef.current;
        curr.onChange({
          lat: nextLat,
          lng: nextLng,
          locality: resolvedLoc || curr.locality || "",
          pincode: resolvedPin || curr.pincode || "",
        });
      } catch {
        // Preserve manual inputs if reverse lookup fails transiently
      } finally {
        setReverseLoading(false);
      }
    }, 250);
  }, []);

  const applyCoordinateSelection = useCallback(
    (nextLat, nextLng, { runReverse = true, zoomToDetail = false, announcementPrefix = "" } = {}) => {
      if (!isInsideMysuruBoundary(nextLat, nextLng, activeBoundary)) {
        setOutsideError(true);
        setLiveAnnouncement(
          t(
            "citizen.map.outside_mysuru_desc",
            "Go-24 currently serves Mysuru City Corporation (MCC) boundaries only. Please choose a pin within Mysuru."
          )
        );
        return false;
      }

      setOutsideError(false);
      const curr = latestPropsRef.current;
      curr.onChange({
        lat: nextLat,
        lng: nextLng,
        locality: curr.locality || "",
        pincode: curr.pincode || "",
      });

      if (zoomToDetail) {
        setMapCenter({ lat: nextLat, lng: nextLng });
        setMapZoom(MYSURU_DETAIL_ZOOM);
        setViewKey((k) => k + 1);
      }

      setLiveAnnouncement(
        announcementPrefix
          ? `${announcementPrefix} (${nextLat.toFixed(4)}, ${nextLng.toFixed(4)})`
          : t("citizen.map.pin_updated_sr", "Pin moved to {{lat}}, {{lng}}", {
              lat: nextLat.toFixed(4),
              lng: nextLng.toFixed(4),
            })
      );

      if (runReverse) {
        scheduleReverseLookup(nextLat, nextLng);
      }
      return true;
    },
    [activeBoundary, scheduleReverseLookup, t]
  );

  const handleQueryChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    setActiveIndex(-1);

    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
      searchAbortRef.current = null;
    }

    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setOutsideHint(false);
      setSearchOpen(false);
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    setSearchOpen(true);
    searchDebounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      searchAbortRef.current = controller;
      try {
        const res = await citizenApi.searchPlaces(
          {
            q: trimmed,
            lat: mapCenter.lat,
            lng: mapCenter.lng,
            limit: 8,
          },
          controller.signal
        );
        const places = Array.isArray(res?.places) ? res.places : [];
        setSuggestions(places);
        setOutsideHint(Boolean(res?.outside_service_area_hint));
        setSearchOpen(true);
      } catch (err) {
        if (err?.name !== "CanceledError" && err?.name !== "AbortError") {
          setSuggestions([]);
          setOutsideHint(false);
        }
      } finally {
        setSearchLoading(false);
      }
    }, 250);
  };

  const handleSelectSuggestion = (place) => {
    if (!place) return;
    setSearchOpen(false);
    setActiveIndex(-1);
    setQuery(place.name || "");
    setPoorAccuracyMeters(null);
    setOutsideError(false);

    const formattedLocality =
      place.locality && place.locality.toLowerCase() !== (place.name || "").toLowerCase()
        ? `${place.name}, ${place.locality}`
        : place.name || place.locality || "";

    const itemPincode = place.pincode && activePincodes.has(place.pincode) ? place.pincode : "";
    const curr = latestPropsRef.current;

    if (!isInsideMysuruBoundary(place.lat, place.lng, activeBoundary)) {
      setOutsideError(true);
      return;
    }

    curr.onChange({
      lat: place.lat,
      lng: place.lng,
      locality: formattedLocality || curr.locality || "",
      pincode: itemPincode || curr.pincode || "",
    });
    setMapCenter({ lat: place.lat, lng: place.lng });
    setMapZoom(MYSURU_DETAIL_ZOOM);
    setViewKey((k) => k + 1);
    setLiveAnnouncement(
      t("citizen.map.place_selected_sr", "Selected {{name}} in Mysuru", { name: place.name })
    );

    if (!itemPincode || !formattedLocality) {
      scheduleReverseLookup(place.lat, place.lng);
    }
  };

  const handleComboboxKeyDown = (e) => {
    if (!searchOpen && (e.key === "ArrowDown" || e.key === "ArrowUp") && query.trim().length >= 2) {
      setSearchOpen(true);
      return;
    }
    if (!searchOpen) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      }
    } else if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setSearchOpen(false);
      setActiveIndex(-1);
    }
  };

  const handleClearSearch = () => {
    setQuery("");
    setSuggestions([]);
    setOutsideHint(false);
    setSearchOpen(false);
    setActiveIndex(-1);
  };

  const handleUseMyLocation = () => {
    setGeoError(null);
    setPoorAccuracyMeters(null);
    setOutsideError(false);

    if (!navigator.geolocation) {
      setGeoError(
        t("citizen.map.gps_unsupported", "Geolocation is not supported by your browser.")
      );
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        const acc = Number(pos.coords.accuracy) || 0;

        onBrowserLocationDetected?.({
          lat: nextLat,
          lng: nextLng,
          accuracy_meters: acc,
        });

        setAccuracyCircle({
          lat: nextLat,
          lng: nextLng,
          radiusMeters: Math.max(15, Math.min(acc || 30, 1500)),
        });

        if (!isInsideMysuruBoundary(nextLat, nextLng, activeBoundary)) {
          setOutsideError(true);
          setGeoError(
            t(
              "citizen.map.gps_outside_mysuru",
              "Your current location is outside Mysuru. The pin was not moved — please search or tap inside Mysuru."
            )
          );
          return;
        }

        if (acc > 150) {
          setPoorAccuracyMeters(Math.round(acc));
        }

        applyCoordinateSelection(nextLat, nextLng, {
          runReverse: true,
          zoomToDetail: true,
        });
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === 1) {
          setGeoError(
            t(
              "citizen.map.gps_denied",
              "Location permission denied. Please search for a place or tap on the map."
            )
          );
        } else {
          setGeoError(
            t(
              "citizen.map.gps_failed",
              "Unable to read GPS location. Please search for a locality or tap on the map."
            )
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleNudge = (dLat, dLng, dirLabel) => {
    const baseLat = Number.isFinite(lat) ? lat : serviceArea.center.lat;
    const baseLng = Number.isFinite(lng) ? lng : serviceArea.center.lng;
    const nextLat = Number((baseLat + dLat).toFixed(6));
    const nextLng = Number((baseLng + dLng).toFixed(6));

    applyCoordinateSelection(nextLat, nextLng, {
      runReverse: true,
      zoomToDetail: true,
      announcementPrefix: dirLabel,
    });
  };

  const handleNudgeKeyDown = (e) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      handleNudge(NUDGE_STEP_DEG, 0, t("citizen.map.nudged_north", "Moved pin north"));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      handleNudge(-NUDGE_STEP_DEG, 0, t("citizen.map.nudged_south", "Moved pin south"));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNudge(0, NUDGE_STEP_DEG, t("citizen.map.nudged_east", "Moved pin east"));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handleNudge(0, -NUDGE_STEP_DEG, t("citizen.map.nudged_west", "Moved pin west"));
    }
  };

  const pincodeTrimmed = (pincode || "").trim();
  const showInvalidPincode =
    pincodeTrimmed.length === 6 && !activePincodes.has(pincodeTrimmed);

  return (
    <div className="space-y-4">
      {/* 1. Accessible Search Combobox & GPS Row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div ref={comboboxWrapperRef} className="relative flex-1">
          <label htmlFor={comboId} className="sr-only">
            {t("citizen.map.search_label", "Search Mysuru street, locality, or landmark")}
          </label>
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
            <input
              id={comboId}
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={searchOpen}
              aria-controls={listboxId}
              aria-activedescendant={
                activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
              }
              value={query}
              onChange={handleQueryChange}
              onKeyDown={handleComboboxKeyDown}
              onFocus={() => {
                if (query.trim().length >= 2) setSearchOpen(true);
              }}
              placeholder={t(
                "citizen.map.search_placeholder",
                "Search Mysuru street, locality, hospital or landmark..."
              )}
              className="h-11 w-full rounded-xl border border-slate-200/90 bg-white/95 backdrop-blur-sm pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            {searchLoading ? (
              <Loader2
                className="absolute right-3 h-4 w-4 animate-spin text-sky-600"
                aria-hidden="true"
              />
            ) : query ? (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label={t("citizen.map.clear_search", "Clear place search")}
                className="absolute right-2.5 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {searchOpen && (
            <div
              id={listboxId}
              role="listbox"
              aria-label={t("citizen.map.suggestions_label", "Mysuru place suggestions")}
              className="absolute left-0 right-0 top-12 z-[1000] max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
            >
              {suggestions.length > 0 ? (
                suggestions.map((place, idx) => {
                  const isActive = idx === activeIndex;
                  const typeLabel = t(`citizen.map.types.${place.type}`, place.type.replace("_", " "));
                  return (
                    <button
                      key={place.id || `${place.name}-${idx}`}
                      id={`${listboxId}-opt-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(ev) => {
                        ev.preventDefault();
                        handleSelectSuggestion(place);
                      }}
                      className={`flex w-full items-start justify-between gap-2 px-3.5 py-2.5 text-left text-sm transition-colors ${
                        isActive ? "bg-sky-50 text-sky-900" : "hover:bg-slate-50 text-slate-800"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 truncate">{place.name}</div>
                        {place.name_kn && place.name_kn !== place.name && (
                          <div className="text-xs text-slate-600 truncate">{place.name_kn}</div>
                        )}
                        {place.locality &&
                          place.locality.toLowerCase() !== (place.name || "").toLowerCase() && (
                            <div className="text-xs text-slate-500 truncate">{place.locality}</div>
                          )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-0.5">
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                          {typeLabel}
                        </span>
                        {place.pincode && (
                          <span className="font-mono text-[11px] text-slate-500">
                            {place.pincode}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              ) : !searchLoading ? (
                <div className="px-4 py-3 text-xs text-slate-600">
                  {outsideHint
                    ? t(
                        "citizen.map.search_outside_mysuru",
                        "Go-24 only covers Mysuru. Places outside Mysuru are not listed."
                      )
                    : t(
                        "citizen.map.search_empty",
                        "No matching place found in Mysuru. Tap on the map or nudge the pin below."
                      )}
                </div>
              ) : null}
            </div>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleUseMyLocation}
          isLoading={geoLoading}
          className="h-11 shrink-0 whitespace-nowrap rounded-xl border-slate-200/90 bg-white/90 hover:bg-white font-display font-semibold shadow-2xs"
        >
          <Crosshair className="mr-1.5 h-4 w-4 text-sky-700" aria-hidden="true" />
          {geoLoading
            ? t("citizen.map.detecting_gps", "Detecting GPS...")
            : t("citizen.map.detect_gps", "Use My Current Location")}
        </Button>
      </div>

      {/* Geolocation / Geofence / Accuracy Alerts */}
      {outsideError && (
        <Alert variant="danger">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>{t("citizen.map.outside_mysuru_title", "Outside Service Area:")}</strong>{" "}
              {t(
                "citizen.map.outside_mysuru_desc",
                "Go-24 currently serves Mysuru City Corporation (MCC) boundaries only. Please choose a pin within Mysuru."
              )}
            </span>
          </div>
        </Alert>
      )}

      {geoError && !outsideError && (
        <Alert variant="warning">{geoError}</Alert>
      )}

      {poorAccuracyMeters !== null && (
        <Alert variant="warning">
          {t(
            "citizen.map.poor_accuracy",
            "GPS accuracy is approximate (~{{meters}} m). Please drag or nudge the pin to the exact defect spot.",
            { meters: poorAccuracyMeters }
          )}
        </Alert>
      )}

      {/* 2. Lazy-loaded Interactive Leaflet Map */}
      <MapView
        lat={Number.isFinite(lat) ? lat : null}
        lng={Number.isFinite(lng) ? lng : null}
        center={mapCenter}
        zoom={mapZoom}
        viewKey={viewKey}
        boundary={activeBoundary}
        bounds={serviceArea.bounds}
        accuracyCircle={accuracyCircle}
        interactive={true}
        height={320}
        showExternalLink={false}
        onSelectCoordinate={(nextLat, nextLng) =>
          applyCoordinateSelection(nextLat, nextLng, { runReverse: true, zoomToDetail: false })
        }
        onCenterChange={(c) => setMapCenter(c)}
      />

      {/* 3. Keyboard Pin Adjustment & Live Coordinate Readout */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/85 bg-white/75 backdrop-blur-md px-3.5 py-2 text-xs text-slate-700 shadow-2xs"
        tabIndex={0}
        onKeyDown={handleNudgeKeyDown}
        aria-label={t(
          "citizen.map.keyboard_nudge_help",
          "Pin fine-adjustment controls. Focus and use arrow keys or buttons to move pin in Mysuru."
        )}
      >
        <div className="flex items-center gap-1.5">
          <span className="font-medium text-slate-600">
            {t("citizen.map.nudge_label", "Adjust pin (keyboard):")}
          </span>
          <button
            type="button"
            onClick={() =>
              handleNudge(NUDGE_STEP_DEG, 0, t("citizen.map.nudged_north", "Moved pin north"))
            }
            aria-label={t("citizen.map.nudge_north", "Move pin north 50 meters")}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-sky-50 hover:text-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              handleNudge(-NUDGE_STEP_DEG, 0, t("citizen.map.nudged_south", "Moved pin south"))
            }
            aria-label={t("citizen.map.nudge_south", "Move pin south 50 meters")}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-sky-50 hover:text-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              handleNudge(0, -NUDGE_STEP_DEG, t("citizen.map.nudged_west", "Moved pin west"))
            }
            aria-label={t("citizen.map.nudge_west", "Move pin west 50 meters")}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-sky-50 hover:text-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              handleNudge(0, NUDGE_STEP_DEG, t("citizen.map.nudged_east", "Moved pin east"))
            }
            aria-label={t("citizen.map.nudge_east", "Move pin east 50 meters")}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-sky-50 hover:text-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-600">
          {reverseLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-600" />}
          {Number.isFinite(lat) && Number.isFinite(lng) ? (
            <span>
              <MapPin className="mr-1 inline h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
              {lat.toFixed(5)}, {lng.toFixed(5)}
            </span>
          ) : (
            <span>{t("citizen.map.tap_to_pin", "Search above or tap on map to place pin")}</span>
          )}
        </div>
      </div>

      {/* Screen-reader live region for keyboard nudges and search state */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* 4. Locality & Pincode Confirmation Fields */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
        <div className="space-y-1.5 sm:col-span-7">
          <label htmlFor="location-locality" className="block font-display text-xs font-bold text-landing-navy">
            {t("citizen.map.locality_label", "Locality / Street Name")}{" "}
            <span className="text-red-500">*</span>
          </label>
          <div className="relative flex items-center">
            <MapPin className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-slate-500" aria-hidden="true" />
            <input
              id="location-locality"
              type="text"
              value={locality || ""}
              onChange={(e) =>
                onChange({
                  lat,
                  lng,
                  locality: e.target.value,
                  pincode: pincode || "",
                })
              }
              placeholder={t(
                "citizen.map.locality_placeholder",
                "e.g. 5th Main, Gokulam 3rd Stage"
              )}
              className="h-11 w-full rounded-xl border border-slate-200/90 bg-white/95 backdrop-blur-sm pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5 sm:col-span-5">
          <label htmlFor="location-pincode" className="block font-display text-xs font-bold text-landing-navy">
            {t("citizen.map.pincode_label", "Pincode")} <span className="text-red-500">*</span>
          </label>
          <div className="relative flex items-center">
            <Home className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-slate-500" aria-hidden="true" />
            <input
              id="location-pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pincode || ""}
              onChange={(e) =>
                onChange({
                  lat,
                  lng,
                  locality: locality || "",
                  pincode: e.target.value.replace(/\D/g, ""),
                })
              }
              placeholder="570001"
              className={`h-11 w-full rounded-xl border bg-white/95 backdrop-blur-sm pl-10 pr-3.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 ${
                showInvalidPincode
                  ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
                  : "border-slate-200/90 focus:border-emerald-600 focus:ring-emerald-500/20"
              }`}
              required
            />
          </div>
          {showInvalidPincode && (
            <p className="text-[11px] font-medium text-red-600">
              {t(
                "citizen.map.invalid_pincode",
                "Enter a valid Mysuru pincode (570001–570030)"
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default LocationPicker;
