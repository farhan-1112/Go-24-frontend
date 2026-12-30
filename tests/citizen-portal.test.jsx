import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthContext } from "../src/app/auth-context";
import { ToastProvider } from "../src/components/ui/Toast";
import { CategoryPicker } from "../src/features/citizen/components/CategoryPicker";
import { LocationPicker } from "../src/components/maps/LocationPicker";
import { isInsideMysuruBoundary } from "../src/components/maps/geoUtils";
import { FeedbackModal } from "../src/features/citizen/components/FeedbackModal";
import { ReopenModal } from "../src/features/citizen/components/ReopenModal";
import { CitizenDashboardPage } from "../src/features/citizen/pages/CitizenDashboardPage";
import { CitizenTrackingPage } from "../src/features/citizen/pages/CitizenTrackingPage";
import { NewComplaintPage } from "../src/features/citizen/pages/NewComplaintPage";
import { citizenApi } from "../src/api/citizenApi";
import { citizenApi as featureCitizenApi } from "../src/features/citizen/api/citizenApi";

vi.mock("../src/components/maps/LeafletMapCore", () => ({
  default: ({ marker, onSelectCoordinate }) => (
    <div data-testid="mock-leaflet-map">
      {marker && <div data-testid="mock-marker">{`${marker.lat},${marker.lng}`}</div>}
      <button
        type="button"
        data-testid="mock-map-click"
        onClick={() => onSelectCoordinate?.(12.305, 76.655)}
      >
        Simulate Map Tap
      </button>
    </div>
  ),
}));

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
}

function renderWithProviders(ui, { authValue = {}, initialPath = "/" } = {}) {
  const queryClient = createTestQueryClient();
  const defaultAuth = {
    user: {
      id: "citizen_123",
      full_name: "Farhan Pasha",
      role: "citizen",
      email: "farhan@gmail.com",
    },
    isAuthenticated: true,
    isLoading: false,
    ...authValue,
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={defaultAuth}>
        <ToastProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            {ui}
          </MemoryRouter>
        </ToastProvider>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe("Citizen Portal Feature Tests", () => {
  it("validates Mysuru geofence boundaries accurately", () => {
    // Inside Mysuru
    expect(isInsideMysuruBoundary(12.305, 76.655)).toBe(true);
    expect(isInsideMysuruBoundary(12.332, 76.626)).toBe(true); // Gokulam

    // Outside Mysuru (Bengaluru / Hassan)
    expect(isInsideMysuruBoundary(12.9716, 77.5946)).toBe(false);
    expect(isInsideMysuruBoundary(13.0068, 76.1004)).toBe(false);
    expect(isInsideMysuruBoundary(null, null)).toBe(false);
  });

  it("renders CategoryPicker and triggers selection callback", () => {
    const handleCategoryChange = vi.fn();
    renderWithProviders(
      <CategoryPicker value="" onChange={handleCategoryChange} />
    );

    expect(screen.getByText(/Pothole \/ Road Damage/i)).toBeInTheDocument();
    expect(screen.getByText(/Garbage \/ Solid Waste/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Pothole \/ Road Damage/i));
    expect(handleCategoryChange).toHaveBeenCalledWith("pothole");
  });

  it("renders LocationPicker with Mysuru search combobox and prefilled locality/pincode", () => {
    const handleLocationChange = vi.fn();
    renderWithProviders(
      <LocationPicker
        lat={12.332}
        lng={76.626}
        locality="Gokulam 3rd Stage"
        pincode="570002"
        onChange={handleLocationChange}
      />
    );

    expect(screen.getByRole("combobox")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Gokulam 3rd Stage")).toBeInTheDocument();
    expect(screen.getByDisplayValue("570002")).toBeInTheDocument();
  });

  it("submits FeedbackModal with rating and comment", async () => {
    const handleFeedback = vi.fn().mockResolvedValue({});
    const handleClose = vi.fn();

    renderWithProviders(
      <FeedbackModal
        isOpen={true}
        onClose={handleClose}
        trackingId="GO24-MYS-RD0001"
        onFeedbackSubmitted={handleFeedback}
      />
    );

    expect(screen.getByText(/Rate Grievance Resolution/i)).toBeInTheDocument();
    const commentInput = screen.getByPlaceholderText(/The asphalt is level/i);
    fireEvent.change(commentInput, { target: { value: "Fixed cleanly." } });

    const submitBtn = screen.getByText(/Submit & Close/i);
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(handleFeedback).toHaveBeenCalledWith({
        rating: 5,
        comment: "Fixed cleanly.",
      });
      expect(handleClose).toHaveBeenCalled();
    });
  });

  it("enforces minimum 10-char reason in ReopenModal", async () => {
    const handleReopen = vi.fn().mockResolvedValue({});
    const handleClose = vi.fn();

    renderWithProviders(
      <ReopenModal
        isOpen={true}
        onClose={handleClose}
        trackingId="GO24-MYS-RD0001"
        onReopenSubmitted={handleReopen}
      />
    );

    expect(screen.getByText(/Reopen Grievance/i)).toBeInTheDocument();
    const textarea = screen.getByPlaceholderText(/loose gravel/i);

    // Too short (less than 10 characters)
    fireEvent.change(textarea, { target: { value: "Short" } });
    const submitBtn = screen.getByRole("button", { name: /Confirm Reopen/i });
    expect(submitBtn).toBeDisabled();

    // Valid length >= 10 characters
    fireEvent.change(textarea, {
      target: { value: "The pothole opened up again after yesterday's rain." },
    });
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(handleReopen).toHaveBeenCalledWith({
        reason: "The pothole opened up again after yesterday's rain.",
      });
      expect(handleClose).toHaveBeenCalled();
    });
  });

  it("renders citizen dashboard with reports and unread update indicators", async () => {
    vi.spyOn(citizenApi, "listMyComplaints").mockResolvedValue({
      total: 1,
      page: 1,
      page_size: 20,
      total_pages: 1,
      items: [
        {
          tracking_id: "GO24-MYS-RD0001",
          category: "pothole",
          department_code: "ROADS",
          locality: "Gokulam 3rd Stage",
          pincode: "570002",
          status: "in_progress",
          has_unread_update: true,
          created_at: new Date().toISOString(),
        },
      ],
    });

    renderWithProviders(<CitizenDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("GO24-MYS-RD0001")).toBeInTheDocument();
      expect(screen.getByText("NEW UPDATE")).toBeInTheDocument();
    });
  });

  it("displays user.name returned by /api/v1/me in the dashboard greeting instead of raw email", async () => {
    vi.spyOn(citizenApi, "listMyComplaints").mockResolvedValue({
      total: 0,
      page: 1,
      page_size: 20,
      total_pages: 0,
      items: [],
    });

    renderWithProviders(<CitizenDashboardPage />, {
      authValue: {
        user: {
          id: "citizen_999",
          name: "Farhan Pasha",
          email: "farhan@gmail.com",
          role: "citizen",
        },
        isAuthenticated: true,
        isLoading: false,
      },
    });

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Farhan Pasha");
    });
    expect(screen.queryByText("farhan@gmail.com")).toBeNull();
  });

  it("renders analytics charts, KPI breakdown, status filter, and table/cards view toggle", async () => {
    const nowIso = new Date().toISOString();
    const listSpy = vi.spyOn(citizenApi, "listMyComplaints").mockResolvedValue({
      total: 3,
      page: 1,
      page_size: 20,
      total_pages: 1,
      items: [
        {
          tracking_id: "GO24-MYS-SAN001",
          category: "garbage",
          locality: "Vijayanagar 2nd Stage",
          status: "submitted",
          created_at: nowIso,
        },
        {
          tracking_id: "GO24-MYS-RD0002",
          category: "pothole",
          locality: "Jayalakshmipuram",
          status: "in_progress",
          created_at: nowIso,
        },
        {
          tracking_id: "GO24-MYS-RD0003",
          category: "pothole",
          locality: "Kuvempunagar",
          status: "resolved",
          created_at: nowIso,
        },
      ],
    });

    renderWithProviders(<CitizenDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("GO24-MYS-SAN001")).toBeInTheDocument();
      expect(screen.getByText("Grievance Status Overview")).toBeInTheDocument();
      expect(screen.getByText("Grievances by Category")).toBeInTheDocument();
    });

    // Table view renders View Complaint action links and omits Quick Actions card
    expect(screen.getAllByRole("link", { name: /View Complaint/i }).length).toBe(3);
    expect(screen.queryByText("Quick Actions")).toBeNull();

    // Switch to Cards view and back to Table view
    fireEvent.click(screen.getByRole("button", { name: /^Cards$/i }));
    await waitFor(() => {
      expect(screen.getAllByRole("link", { name: /View Complaint/i }).length).toBe(3);
    });
    fireEvent.click(screen.getByRole("button", { name: /^Table$/i }));
    expect(screen.getByRole("columnheader", { name: /Tracking ID/i })).toBeInTheDocument();

    // Filter by In Progress status tab
    fireEvent.click(screen.getAllByRole("button", { name: /In Progress/i }).find((btn) => btn.textContent?.trim() === "In Progress"));
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, page_size: 20, status: "in_progress" })
      );
    });
  });

  it("validates empty Track Your Complaint form and navigates on valid tracking ID", async () => {
    vi.spyOn(citizenApi, "listMyComplaints").mockResolvedValue({
      total: 0,
      page: 1,
      page_size: 20,
      total_pages: 0,
      items: [],
    });

    const queryClient = createTestQueryClient();
    const defaultAuth = {
      user: { id: "citizen_123", name: "Farhan Pasha", role: "citizen" },
      isAuthenticated: true,
      isLoading: false,
    };

    render(
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={defaultAuth}>
          <ToastProvider>
            <MemoryRouter initialEntries={["/citizen/dashboard"]}>
              <Routes>
                <Route path="/citizen/dashboard" element={<CitizenDashboardPage />} />
                <Route
                  path="/citizen/complaints/:trackingId"
                  element={<div data-testid="tracked-route">Tracking Target Page</div>}
                />
              </Routes>
            </MemoryRouter>
          </ToastProvider>
        </AuthContext.Provider>
      </QueryClientProvider>
    );

    const trackBtn = await screen.findByRole("button", { name: /Track Now/i });
    fireEvent.click(trackBtn);
    expect(screen.getByRole("alert")).toHaveTextContent("Please enter your Go-24 Tracking ID.");

    const trackInput = screen.getByLabelText(/Track Your Complaint/i);
    fireEvent.change(trackInput, { target: { value: "  go24-mys-rd0001  " } });
    fireEvent.click(trackBtn);

    await waitFor(() => {
      expect(screen.getByTestId("tracked-route")).toBeInTheDocument();
    });
  });

  it("checks for nearby duplicates in NewComplaintPage and supports upvoting", async () => {
    vi.spyOn(citizenApi, "getNearbyComplaints").mockResolvedValue({
      count: 1,
      items: [
        {
          opaque_id: "upv_test_token_123",
          category: "pothole",
          status: "submitted",
          distance_bucket: "under_25m",
          upvotes: 3,
          public_photo_url: "http://test/photo.jpg",
          created_at: new Date().toISOString(),
        },
      ],
    });

    const upvoteSpy = vi.spyOn(citizenApi, "upvoteComplaint").mockResolvedValue({
      opaque_id: "upv_test_token_123",
      upvotes: 4,
      message: "Upvote recorded successfully",
    });

    renderWithProviders(<NewComplaintPage />);

    // Step 1: Select Category
    const potholeCard = screen.getByText(/Pothole \/ Road Damage/i);
    fireEvent.click(potholeCard);
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    // Step 2: Set Location via Place Search Combobox
    vi.spyOn(citizenApi, "searchPlaces").mockResolvedValue({
      query: "Kuvempunagar",
      places: [
        {
          id: "node/103",
          name: "Kuvempunagar",
          name_kn: "ಕುವೆಂಪುನಗರ",
          type: "locality",
          locality: "Kuvempunagar",
          pincode: "570023",
          lat: 12.2889,
          lng: 76.6297,
        },
      ],
      total: 1,
      outside_service_area_hint: false,
    });
    const searchInput = screen.getByRole("combobox");
    fireEvent.change(searchInput, { target: { value: "Kuvempunagar" } });
    const suggestion = await screen.findByRole("option", { name: /Kuvempunagar/i });
    fireEvent.mouseDown(suggestion);

    // Click Continue from Step 2
    const step2Continue = screen.getByRole("button", { name: /Continue/i });
    expect(step2Continue).not.toBeDisabled();
    fireEvent.click(step2Continue);

    // Verify Duplicate Prompt appears
    await waitFor(() => {
      expect(screen.getByText(/Already Reported Nearby/i)).toBeInTheDocument();
      expect(screen.getByText(/Within 25m/i)).toBeInTheDocument();
      expect(screen.getByText(/3 citizen support/i)).toBeInTheDocument();
    });

    // Click "Same Problem - Add My Support"
    const upvoteBtn = screen.getByRole("button", { name: /Same Problem - Add My Support/i });
    fireEvent.click(upvoteBtn);

    await waitFor(() => {
      expect(upvoteSpy).toHaveBeenCalledWith("upv_test_token_123");
      expect(screen.getByText(/Support Added!/i)).toBeInTheDocument();
    });
  });

  it("renders redesigned CitizenTrackingPage with glassmorphism cards, SLA banner, 4-stage timeline, division, jurisdiction, and photo proof", async () => {
    vi.spyOn(featureCitizenApi, "getComplaintDetail").mockResolvedValue({
      tracking_id: "GO24-MYS-X73VQ3",
      category: "pothole",
      department_code: "ROADS",
      description: "Large pothole near Quba Masjid Road",
      locality: "Quba Masjid Road, Udayagiri",
      pincode: "570019",
      status: "submitted",
      location: { type: "Point", coordinates: [76.67513, 12.33256] },
      public_photo_url: "/api/v1/complaints/media/public/2026/12/sample.jpg?exp=9999&sig=abc",
      after_photo_url: null,
      status_history: [
        {
          to: "submitted",
          role: "citizen",
          note: "Complaint filed by citizen",
          at: new Date().toISOString(),
        },
      ],
      messages: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    renderWithProviders(
      <Routes>
        <Route path="/citizen/complaints/:trackingId" element={<CitizenTrackingPage />} />
      </Routes>,
      { initialPath: "/citizen/complaints/GO24-MYS-X73VQ3" }
    );

    await waitFor(() => {
      expect(screen.getByText(/Grievance Details/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Quba Masjid Road, Udayagiri \(570019\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Grievance Timeline/i)).toBeInTheDocument();
    expect(screen.getByText(/Evidence & Verification/i)).toBeInTheDocument();
    expect(screen.getByText(/Assigned MCC Division/i)).toBeInTheDocument();
    expect(screen.getByText(/SEC-DIV-ROADS/i)).toBeInTheDocument();
    expect(screen.getByText(/Location Confirmed Inside MCC Statutory Jurisdiction/i)).toBeInTheDocument();
    const img = screen.getByAltText("Original civic defect");
    expect(img).toHaveAttribute(
      "src",
      "/api/v1/complaints/media/public/2026/12/sample.jpg?exp=9999&sig=abc"
    );

    fireEvent.click(screen.getByRole("button", { name: /View on Map/i }));
    await waitFor(() => {
      expect(screen.getByText(/View on OpenStreetMap/i)).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Feedback rating and reopen appeal activate once/i)
    ).toBeInTheDocument();
  });
});
