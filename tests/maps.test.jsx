import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocationPicker } from "../src/components/maps/LocationPicker";
import MapView from "../src/components/maps/MapView";
import { buildOsmUrl, extractLatLng } from "../src/components/maps/geoUtils";
import { citizenApi } from "../src/api/citizenApi";

vi.mock("../src/components/maps/LeafletMapCore", () => ({
  default: ({
    marker,
    accuracyCircle,
    boundary,
    onSelectCoordinate,
  }) => (
    <div
      data-testid="mock-leaflet-core"
      data-boundary-len={Array.isArray(boundary) ? boundary.length : 0}
      data-accuracy={accuracyCircle ? accuracyCircle.radiusMeters : ""}
    >
      {marker && <div data-testid="mock-pin">{`${marker.lat},${marker.lng}`}</div>}
      <button
        type="button"
        data-testid="tap-inside-mysuru"
        onClick={() => onSelectCoordinate?.(12.3108, 76.6524)}
      >
        Tap Inside
      </button>
      <button
        type="button"
        data-testid="tap-outside-mysuru"
        onClick={() => onSelectCoordinate?.(12.9716, 77.5946)}
      >
        Tap Outside
      </button>
    </div>
  ),
}));

describe("Leaflet Map Components (MapView & LocationPicker)", () => {
  beforeEach(() => {
    vi.spyOn(citizenApi, "getServiceArea").mockResolvedValue({
      code: "mysuru",
      name: "Mysuru City",
      center: { lat: 12.305656, lng: 76.65712 },
      bounds: { north: 12.385, south: 12.23, east: 76.745, west: 76.57 },
      default_zoom: 12,
      boundary: [
        [12.3, 76.57],
        [12.37, 76.59],
        [12.385, 76.66],
        [12.365, 76.725],
        [12.295, 76.745],
        [12.24, 76.72],
        [12.23, 76.65],
        [12.255, 76.585],
        [12.3, 76.57],
      ],
      pincodes: ["570001", "570002", "570019", "570023"],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("extracts coordinates cleanly from GeoJSON and {lat,lng} and builds OpenStreetMap permalink", () => {
    expect(extractLatLng({ lat: 12.31, lng: 76.65 })).toEqual({ lat: 12.31, lng: 76.65 });
    expect(extractLatLng({ coordinates: [76.6524, 12.3108] })).toEqual({
      lat: 12.3108,
      lng: 76.6524,
    });
    expect(extractLatLng(null)).toBeNull();
    expect(buildOsmUrl(12.3108, 76.6524)).toBe(
      "https://www.openstreetmap.org/?mlat=12.310800&mlon=76.652400#map=17/12.310800/76.652400"
    );
  });

  it("renders lazy MapView with OpenStreetMap link", async () => {
    render(<MapView lat={12.3108} lng={76.6524} showExternalLink />);
    await waitFor(() => {
      expect(screen.getByTestId("mock-leaflet-core")).toBeInTheDocument();
    });
    const link = screen.getByRole("link", { name: /View on OpenStreetMap/i });
    expect(link).toHaveAttribute(
      "href",
      "https://www.openstreetmap.org/?mlat=12.310800&mlon=76.652400#map=17/12.310800/76.652400"
    );
  });

  it("supports keyboard combobox search selection and out-of-Mysuru empty state", async () => {
    const searchSpy = vi.spyOn(citizenApi, "searchPlaces").mockImplementation(async ({ q }) => {
      if (q.toLowerCase().includes("bengaluru")) {
        return { query: q, places: [], total: 0, outside_service_area_hint: true };
      }
      return {
        query: q,
        places: [
          {
            id: "node/1",
            name: "Udayagiri",
            name_kn: "ಉದಯಗಿರಿ",
            type: "locality",
            locality: "Udayagiri",
            pincode: "570019",
            lat: 12.3264,
            lng: 76.6782,
          },
        ],
        total: 1,
        outside_service_area_hint: false,
      };
    });

    const onChange = vi.fn();
    render(
      <LocationPicker
        lat={null}
        lng={null}
        locality=""
        pincode=""
        onChange={onChange}
      />
    );

    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "Bengaluru" } });

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalled();
      expect(
        screen.getByText(/Go-24 only covers Mysuru\. Places outside Mysuru are not listed\./i)
      ).toBeInTheDocument();
    });

    fireEvent.change(input, { target: { value: "Uday" } });
    await waitFor(() => {
      expect(screen.getByRole("option", { name: /Udayagiri/i })).toBeInTheDocument();
    });

    // Keyboard ArrowDown + Enter selection
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onChange).toHaveBeenCalledWith({
      lat: 12.3264,
      lng: 76.6782,
      locality: "Udayagiri",
      pincode: "570019",
    });
  });

  it("rejects out-of-Mysuru map tap and handles keyboard pin nudge with reverse lookup", async () => {
    const revSpy = vi.spyOn(citizenApi, "reverseGeocode").mockResolvedValue({
      inside_service_area: true,
      locality: "Sayyaji Rao Road, Devaraja Mohalla",
      city: "Mysuru",
      pincode: "570001",
      pincode_in_allow_list: true,
      geocode_status: "ok",
    });
    const onChange = vi.fn();

    render(
      <LocationPicker
        lat={12.305}
        lng={76.655}
        locality="Mysuru"
        pincode="570001"
        onChange={onChange}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("tap-outside-mysuru")).toBeInTheDocument();
    });

    // Tapping outside Mysuru shows warning and does NOT move pin
    fireEvent.click(screen.getByTestId("tap-outside-mysuru"));
    expect(screen.getByText(/Outside Service Area:/i)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    // Clicking keyboard nudge North updates pin and debounces reverse lookup
    const northBtn = screen.getByRole("button", { name: /Move pin north 50 meters/i });
    fireEvent.click(northBtn);

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        lat: 12.30545,
        lng: 76.655,
      })
    );

    await act(async () => {
      await new Promise((r) => setTimeout(r, 320));
    });

    await waitFor(() => {
      expect(revSpy).toHaveBeenCalledWith(12.30545, 76.655);
      expect(onChange).toHaveBeenLastCalledWith({
        lat: 12.30545,
        lng: 76.655,
        locality: "Sayyaji Rao Road, Devaraja Mohalla",
        pincode: "570001",
      });
    });
  });

  it("handles Use My Current Location inside (with poor accuracy warning) and outside Mysuru", async () => {
    vi.spyOn(citizenApi, "reverseGeocode").mockResolvedValue({
      inside_service_area: true,
      locality: "Kuvempunagar",
      city: "Mysuru",
      pincode: "570023",
      pincode_in_allow_list: true,
      geocode_status: "ok",
    });

    const onChange = vi.fn();
    const onDetected = vi.fn();

    // Outside Mysuru first
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((success) =>
          success({ coords: { latitude: 12.9716, longitude: 77.5946, accuracy: 20 } })
        ),
      },
    });

    render(
      <LocationPicker
        lat={null}
        lng={null}
        locality=""
        pincode=""
        onChange={onChange}
        onBrowserLocationDetected={onDetected}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Use My Current Location/i }));
    expect(screen.getByText(/Outside Service Area:/i)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    // Inside Mysuru with poor accuracy (280m)
    navigator.geolocation.getCurrentPosition = vi.fn((success) =>
      success({ coords: { latitude: 12.2889, longitude: 76.6297, accuracy: 280 } })
    );
    fireEvent.click(screen.getByRole("button", { name: /Use My Current Location/i }));

    expect(screen.getByText(/~280 m/i)).toBeInTheDocument();
    expect(onDetected).toHaveBeenLastCalledWith({
      lat: 12.2889,
      lng: 76.6297,
      accuracy_meters: 280,
    });
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ lat: 12.2889, lng: 76.6297 })
    );
  });
});
