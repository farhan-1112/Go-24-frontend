import { MYSURU_DEFAULT_BOUNDARY } from "./mapConfig";

/**
 * Ray-casting point-in-polygon check against an array of [lat, lng] coordinates.
 */
export function isPointInPolygon(lat, lng, ring) {
  if (!Array.isArray(ring) || ring.length < 3) return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;

  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const yi = ring[i][0];
    const xi = ring[i][1];
    const yj = ring[j][0];
    const xj = ring[j][1];

    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-15) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Checks whether coordinates lie inside the active Mysuru service area boundary.
 */
export function isInsideMysuruBoundary(lat, lng, boundary = MYSURU_DEFAULT_BOUNDARY) {
  const ring = Array.isArray(boundary) && boundary.length >= 3 ? boundary : MYSURU_DEFAULT_BOUNDARY;
  return isPointInPolygon(lat, lng, ring);
}

/**
 * Great-circle distance in meters between two coordinates.
 */
export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * Builds a clean OpenStreetMap permalink centered on the given coordinates.
 */
export function buildOsmUrl(lat, lng, zoom = 17) {
  const la = Number(lat).toFixed(6);
  const lo = Number(lng).toFixed(6);
  return `https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=${zoom}/${la}/${lo}`;
}

/**
 * Extracts finite { lat, lng } from either { lat, lng } or GeoJSON { coordinates: [lng, lat] }.
 */
export function extractLatLng(location) {
  if (!location || typeof location !== "object") return null;
  if (Number.isFinite(Number(location.lat)) && Number.isFinite(Number(location.lng))) {
    return { lat: Number(location.lat), lng: Number(location.lng) };
  }
  if (Array.isArray(location.coordinates) && location.coordinates.length >= 2) {
    const lng = Number(location.coordinates[0]);
    const lat = Number(location.coordinates[1]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }
  return null;
}
