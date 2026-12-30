export const MYSURU_DEFAULT_CENTER = {
  lat: 12.305656,
  lng: 76.65712,
};

export const MYSURU_DEFAULT_ZOOM = 12;
export const MYSURU_MIN_ZOOM = 11;
export const MYSURU_DETAIL_ZOOM = 16;

export const MYSURU_DEFAULT_BOUNDS = {
  north: 12.385,
  south: 12.23,
  east: 76.745,
  west: 76.57,
};

// Leaflet [lat, lng] ring matching backend DEFAULT_MYSURU_POLYGON
export const MYSURU_DEFAULT_BOUNDARY = [
  [12.3, 76.57],
  [12.37, 76.59],
  [12.385, 76.66],
  [12.365, 76.725],
  [12.295, 76.745],
  [12.24, 76.72],
  [12.23, 76.65],
  [12.255, 76.585],
  [12.3, 76.57],
];

const parsedMaxZoom = Number.parseInt(import.meta.env.VITE_MAP_MAX_ZOOM || "19", 10);
const rawSubdomains = (import.meta.env.VITE_MAP_SUBDOMAINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export const MAP_CONFIG = {
  tileUrl:
    import.meta.env.VITE_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution:
    import.meta.env.VITE_MAP_ATTRIBUTION ||
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
  maxZoom: Number.isFinite(parsedMaxZoom) ? parsedMaxZoom : 19,
  subdomains: rawSubdomains.length > 0 ? rawSubdomains : undefined,
};
