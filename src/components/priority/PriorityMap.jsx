import React, { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { MarkerClusterGroup } from "leaflet.markercluster";
import { HeatLayer } from "leaflet.heat";
import { MAP_CONFIG, MYSURU_DEFAULT_CENTER, MYSURU_DEFAULT_ZOOM } from "../maps/mapConfig";
import { PriorityMapLegend } from "./PriorityMapLegend";

const PRIORITY_COLORS = {
  LOW: "#16a34a",
  MEDIUM: "#eab308",
  HIGH: "#dc2626",
  CRITICAL: "#dc2626",
};

const SENSITIVE_STYLE = {
  school: { color: "#7c3aed", label: "School" },
  college: { color: "#7c3aed", label: "College" },
  university: { color: "#7c3aed", label: "University" },
  hospital: { color: "#e11d48", label: "Hospital" },
  clinic: { color: "#e11d48", label: "Clinic" },
  bus_stop: { color: "#0284c7", label: "Bus" },
  railway_station: { color: "#0284c7", label: "Rail" },
  market: { color: "#0d9488", label: "Market" },
  park: { color: "#059669", label: "Park" },
  temple: { color: "#d97706", label: "Temple" },
  landmark: { color: "#475569", label: "Landmark" },
  road: { color: "#64748b", label: "Road" },
};

function makePriorityIcon(level, score, isSelected, reportCount) {
  const color = PRIORITY_COLORS[String(level || "LOW").toUpperCase()] || "#64748b";
  const ring = isSelected ? "box-shadow:0 0 0 4px rgba(37,99,235,0.35);" : "box-shadow:0 2px 8px rgba(15,23,42,0.32);";
  const badge =
    reportCount > 1
      ? `<span style="position:absolute;top:-6px;right:-6px;background:#0f172a;color:#fff;font-size:9px;font-weight:700;padding:1px 4px;border-radius:999px;border:1px solid #fff;">${reportCount}</span>`
      : "";
  return L.divIcon({
    className: "go24-priority-marker",
    html: `<div style="position:relative;width:30px;height:30px;border-radius:999px;background:${color};border:2.5px solid #fff;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:10px;font-family:ui-monospace,monospace;${ring}">${Math.round(Number(score || 0))}${badge}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });
}

function makeSensitiveIcon(category) {
  const st = SENSITIVE_STYLE[category] || { color: "#475569", label: "POI" };
  return L.divIcon({
    className: "go24-sensitive-marker",
    html: `<div style="width:20px;height:20px;border-radius:5px;background:${st.color};border:2px solid #fff;color:#fff;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;box-shadow:0 1px 4px rgba(15,23,42,0.28);">${st.label.slice(0, 1)}</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -12],
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Reusable Leaflet 1.9.4 + OpenStreetMap Priority Map with:
 * - Marker clustering (never alters DB complaint records)
 * - Optional priority-weighted heatmap toggle
 * - Nearby sensitive OSM locations & 100/250/500m proximity rings
 * - Full clean unmount teardown & debounced bounds events
 */
export function PriorityMap({
  markers = [],
  sensitiveLocations = [],
  selectedComplaint = null,
  onSelectComplaint,
  showClustering = true,
  showHeatmap = false,
  showSensitive = true,
  showProximityBands = true,
  height = 460,
  onBoundsChange,
}) {
  const { t, i18n } = useTranslation();
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const heatLayerRef = useRef(null);
  const sensitiveLayerRef = useRef(null);
  const ringsLayerRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const onBoundsChangeRef = useRef(onBoundsChange);
  const onSelectComplaintRef = useRef(onSelectComplaint);

  useEffect(() => {
    onBoundsChangeRef.current = onBoundsChange;
  }, [onBoundsChange]);

  useEffect(() => {
    onSelectComplaintRef.current = onSelectComplaint;
  }, [onSelectComplaint]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [MYSURU_DEFAULT_CENTER.lat, MYSURU_DEFAULT_CENTER.lng],
      zoom: MYSURU_DEFAULT_ZOOM,
      maxZoom: MAP_CONFIG.maxZoom,
      scrollWheelZoom: true,
    });

    const tileOpts = {
      attribution: MAP_CONFIG.attribution,
      maxZoom: MAP_CONFIG.maxZoom,
      referrerPolicy: "strict-origin-when-cross-origin",
    };
    if (MAP_CONFIG.subdomains) tileOpts.subdomains = MAP_CONFIG.subdomains;
    L.tileLayer(MAP_CONFIG.tileUrl, tileOpts).addTo(map);

    mapRef.current = map;
    sensitiveLayerRef.current = L.layerGroup().addTo(map);
    ringsLayerRef.current = L.layerGroup().addTo(map);

    const handleMoveEnd = () => {
      if (!onBoundsChangeRef.current) return;
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        const b = map.getBounds();
        onBoundsChangeRef.current?.(
          `${b.getSouth().toFixed(5)},${b.getWest().toFixed(5)},${b.getNorth().toFixed(5)},${b.getEast().toFixed(5)}`
        );
      }, 400);
    };
    map.on("moveend", handleMoveEnd);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      map.off("moveend", handleMoveEnd);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      heatLayerRef.current = null;
      sensitiveLayerRef.current = null;
      ringsLayerRef.current = null;
    };
  }, []);

  // Update complaint markers (clustered or plain) & heatmap
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (markersLayerRef.current) {
      map.removeLayer(markersLayerRef.current);
      markersLayerRef.current = null;
    }
    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
      heatLayerRef.current = null;
    }

    const layer = showClustering
      ? new MarkerClusterGroup({
          chunkedLoading: true,
          maxClusterRadius: 42,
          spiderfyOnMaxZoom: true,
        })
      : L.layerGroup();

    const heatPoints = [];
    for (const m of markers) {
      if (!Number.isFinite(m.lat) || !Number.isFinite(m.lng)) continue;
      const isSelected = selectedComplaint?.tracking_id === m.tracking_id;
      const mk = L.marker([m.lat, m.lng], {
        icon: makePriorityIcon(
          m.priority_level,
          m.priority_score,
          isSelected,
          m.duplicate_report_count || 1
        ),
      });

      const lvlKey = String(m.priority_level || "LOW").toUpperCase() === "CRITICAL" ? "HIGH" : String(m.priority_level || "LOW").toUpperCase();
      const lvlLabel = t(`priority.levels.${lvlKey}`, m.priority_level);
      const popupHtml = `
        <div style="min-width:210px;font-family:system-ui,sans-serif;font-size:12px;line-height:1.4;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <strong style="font-family:ui-monospace,monospace;color:#0f2a5c;">${escapeHtml(m.tracking_id)}</strong>
            <span style="background:${PRIORITY_COLORS[m.priority_level] || "#64748b"};color:#fff;font-size:10px;font-weight:700;padding:1px 7px;border-radius:999px;">
              ${escapeHtml(lvlLabel)} ${Math.round(Number(m.priority_score || 0))}
            </span>
          </div>
          <div style="color:#334155;text-transform:capitalize;"><strong>${escapeHtml(t("priority.map.category", "Category:"))}</strong> ${escapeHtml(m.category)}</div>
          <div style="color:#334155;text-transform:capitalize;"><strong>${escapeHtml(t("priority.map.severity", "Severity:"))}</strong> ${escapeHtml(m.severity || "pending")}</div>
          <div style="color:#334155;"><strong>${escapeHtml(t("priority.map.locality", "Locality:"))}</strong> ${escapeHtml(m.locality || "Mysuru")}</div>
          ${m.road_classification?.road_class_label ? `<div style="color:#334155;"><strong>${escapeHtml(t("priority.map.road", "Road:"))}</strong> ${escapeHtml(m.road_classification.road_class_label)}</div>` : ""}
          ${m.traffic_exposure?.data_mode ? `<div style="color:#334155;"><strong>${escapeHtml(t("priority.map.traffic", "Traffic:"))}</strong> ${escapeHtml(m.traffic_exposure.data_mode.replace(/_/g, " "))}${m.traffic_exposure.measured_vehicles_per_hour != null ? ` (${Math.round(m.traffic_exposure.measured_vehicles_per_hour)} veh/hr)` : ` (${escapeHtml(t("priority.map.no_verified_count", "no verified count"))})`}</div>` : ""}
          ${m.assessment_confidence_band ? `<div style="color:#334155;"><strong>${escapeHtml(t("priority.map.confidence", "Confidence:"))}</strong> ${escapeHtml(m.assessment_confidence_band)}${m.provisional ? ` · ${escapeHtml(t("priority.map.provisional", "provisional"))}` : ""}</div>` : ""}
          <div style="color:#334155;"><strong>${escapeHtml(t("priority.map.reports", "Reports:"))}</strong> ${Number(m.duplicate_report_count || 1)} · <strong>${escapeHtml(t("priority.map.unique_citizens", "Unique Citizens:"))}</strong> ${Number(m.unique_reporting_citizens || 1)}</div>
          <div style="color:#334155;"><strong>${escapeHtml(t("priority.map.unresolved", "Unresolved:"))}</strong> ${m.days_unresolved != null ? `${Number(m.days_unresolved).toFixed(1)}d` : "—"} · <strong>${escapeHtml(t("priority.map.status", "Status:"))}</strong> ${escapeHtml(m.status)}</div>
          ${m.master_complaint_id ? `<div style="font-size:10px;color:#475569;margin-top:2px;">${escapeHtml(t("priority.map.master", "Master:"))} <code>${escapeHtml(m.master_complaint_id)}</code></div>` : ""}
          <div style="margin-top:6px;">
            <a href="/officer/complaints/${encodeURIComponent(m.tracking_id)}" style="display:inline-block;background:#1d4ed8;color:#fff;text-decoration:none;font-weight:700;font-size:11px;padding:4px 10px;border-radius:8px;">${escapeHtml(t("priority.map.view_details", "View Details →"))}</a>
          </div>
        </div>
      `;
      mk.bindPopup(popupHtml);
      mk.on("click", () => {
        onSelectComplaintRef.current?.(m);
      });
      layer.addLayer(mk);

      heatPoints.push([m.lat, m.lng, Math.max(0.15, Math.min(1.0, Number(m.priority_score || 0) / 100))]);
    }

    layer.addTo(map);
    markersLayerRef.current = layer;

    if (showHeatmap && heatPoints.length > 0) {
      heatLayerRef.current = new HeatLayer(heatPoints, {
        radius: 30,
        blur: 22,
        maxZoom: 16,
        gradient: { 0.25: "#16a34a", 0.5: "#eab308", 0.75: "#f97316", 1.0: "#dc2626" },
      }).addTo(map);
    }
  }, [markers, selectedComplaint?.tracking_id, showClustering, showHeatmap, t, i18n.language]);

  // Fly to selected complaint & draw 100/250/500m proximity rings
  useEffect(() => {
    const map = mapRef.current;
    const rings = ringsLayerRef.current;
    if (!map || !rings) return;
    rings.clearLayers();

    if (selectedComplaint && Number.isFinite(selectedComplaint.lat) && Number.isFinite(selectedComplaint.lng)) {
      map.flyTo([selectedComplaint.lat, selectedComplaint.lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
      if (showProximityBands) {
        [
          { r: 500, color: "#64748b", fillOpacity: 0.03, dash: "6 6" },
          { r: 250, color: "#0284c7", fillOpacity: 0.05, dash: "4 4" },
          { r: 100, color: "#7c3aed", fillOpacity: 0.08, dash: null },
        ].forEach((b) => {
          L.circle([selectedComplaint.lat, selectedComplaint.lng], {
            radius: b.r,
            color: b.color,
            weight: 1.5,
            dashArray: b.dash,
            fillColor: b.color,
            fillOpacity: b.fillOpacity,
            interactive: false,
          }).addTo(rings);
        });
      }
    }
  }, [selectedComplaint, showProximityBands]);

  // Render nearby sensitive OSM locations
  useEffect(() => {
    const sens = sensitiveLayerRef.current;
    if (!sens) return;
    sens.clearLayers();
    if (!showSensitive || !sensitiveLocations.length) return;

    for (const pl of sensitiveLocations) {
      if (!Number.isFinite(pl.lat) || !Number.isFinite(pl.lng)) continue;
      L.marker([pl.lat, pl.lng], { icon: makeSensitiveIcon(pl.category) })
        .bindPopup(
          `<div style="font-size:11px;line-height:1.4;"><strong>${escapeHtml(pl.name)}</strong><br/>${escapeHtml(pl.category_label)} · <strong>${pl.distance_m}m</strong> (${escapeHtml(pl.proximity_band)})<br/><span style="color:#64748b;font-size:10px;">${escapeHtml(t("priority.map.source_osm", "Source: OpenStreetMap (ODbL-1.0)"))}</span></div>`
        )
        .addTo(sens);
    }
  }, [sensitiveLocations, showSensitive, t, i18n.language]);

  return (
    <div className="w-full overflow-hidden rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_32px_rgba(15,42,92,0.06)] bg-white">
      <div
        ref={containerRef}
        className="w-full relative z-0"
        style={{ height: typeof height === "number" ? `${height}px` : height }}
      />
      <PriorityMapLegend showSensitive={showSensitive && sensitiveLocations.length > 0} showBands={showProximityBands && Boolean(selectedComplaint)} />
    </div>
  );
}
