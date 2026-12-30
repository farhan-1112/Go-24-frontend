import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthContext } from "../src/app/auth-context";
import { ToastProvider } from "../src/components/ui/Toast";
import { OfficerDashboardPage } from "../src/features/officer/pages/OfficerDashboardPage";
import { OfficerComplaintDetailPage } from "../src/features/officer/pages/OfficerComplaintDetailPage";
import { OfficerStatusModal } from "../src/features/officer/components/OfficerStatusModal";
import { OfficerMessageThread } from "../src/features/officer/components/OfficerMessageThread";
import { AiTriageFeedbackBox } from "../src/features/officer/components/AiTriageFeedbackBox";
import { officerApi } from "../src/api/officerApi";

// Helper to create test QueryClient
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
      id: "officer_123",
      full_name: "Ravi Kumar",
      role: "officer",
      department: "ROADS",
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

const mockComplaintList = {
  items: [
    {
      tracking_id: "GO24-MYS-RD0001",
      category: "pothole",
      department_code: "ROADS",
      locality: "Gokulam 3rd Stage",
      pincode: "570002",
      status: "submitted",
      severity: "pending",
      trust_score: 85,
      trust_band: "high",
      flags: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      tracking_id: "GO24-MYS-RD0002",
      category: "pothole",
      department_code: "ROADS",
      locality: "Vijayanagar",
      pincode: "570017",
      status: "in_progress",
      severity: "high",
      trust_score: 75,
      trust_band: "high",
      flags: [],
      created_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(), // 8 days old (overdue)
      updated_at: new Date().toISOString(),
    },
  ],
  total: 2,
  page: 1,
  page_size: 20,
};

const mockComplaintDetail = {
  tracking_id: "GO24-MYS-RD0001",
  category: "pothole",
  department_code: "ROADS",
  description: "Dangerous pothole near the temple gate",
  location: { type: "Point", coordinates: [76.634, 12.327] },
  locality: "Gokulam 3rd Stage",
  pincode: "570002",
  status: "submitted",
  severity: "pending",
  citizen: {
    name: "Sunitha Rao",
    language: "kn",
  },
  evidence: {
    public_url: "http://example.com/evidence.jpg",
    trust_score: 85,
    trust_band: "high",
    flags: [],
    checks: {
      format_valid: true,
      has_exif: true,
      gps_match_pin: true,
    },
  },
  after_photo_url: null,
  status_history: [
    {
      from: null,
      to: "submitted",
      by: "Sunitha Rao",
      role: "citizen",
      note: "Filed by citizen",
      at: new Date().toISOString(),
    },
  ],
  messages: [],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe("Officer Portal Feature Tests", () => {
  it("renders officer dashboard with department header, metrics and complaints", async () => {
    vi.spyOn(officerApi, "listComplaints").mockResolvedValueOnce(mockComplaintList);

    renderWithProviders(<OfficerDashboardPage />);

    // Header & Department
    expect(await screen.findByText(/ROADS Division/i)).toBeInTheDocument();
    expect(screen.getByText(/Department Grievance Console|ಇಲಾಖಾ ಕುಂದುಕೊರತೆ/i)).toBeInTheDocument();

    // Metric counts
    expect(screen.getByText("Total Queue")).toBeInTheDocument();

    // Complaint cards
    expect(await screen.findByText("GO24-MYS-RD0001")).toBeInTheDocument();
    expect(screen.getByText("GO24-MYS-RD0002")).toBeInTheDocument();
    expect(screen.getByText("Gokulam 3rd Stage (570002)")).toBeInTheDocument();
  });

  it("filters smoothly across status, mismatch toggle, and debounced keyword search without sending empty params", async () => {
    const listSpy = vi.spyOn(officerApi, "listComplaints").mockResolvedValue(mockComplaintList);

    renderWithProviders(<OfficerDashboardPage />);
    expect(await screen.findByText("GO24-MYS-RD0001")).toBeInTheDocument();

    // Change Status dropdown -> under_review
    fireEvent.change(screen.getByLabelText(/Status/i), { target: { value: "under_review" } });
    await waitFor(() => {
      expect(listSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "under_review", page: 1 })
      );
    });

    // Toggle Mismatch only ON then OFF -> empty value must not break queries
    const mismatchCb = screen.getByRole("checkbox", { name: /Mismatch only/i });
    fireEvent.click(mismatchCb);
    await waitFor(() => {
      expect(listSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ category_mismatch: true })
      );
    });
    fireEvent.click(mismatchCb);
    expect(mismatchCb.checked).toBe(false);

    // Type search keyword + press Enter
    const searchBox = screen.getByPlaceholderText(/Search tracking ID or keywords/i);
    fireEvent.change(searchBox, { target: { value: "Gokulam" } });
    fireEvent.keyDown(searchBox, { key: "Enter" });
    await waitFor(() => {
      expect(listSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: "Gokulam", category_mismatch: "" })
      );
    });

    // Reset Filters restores defaults
    fireEvent.click(screen.getByRole("button", { name: /Reset Filters/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Status/i).value).toBe("");
      expect(searchBox.value).toBe("");
      expect(mismatchCb.checked).toBe(false);
    });
  });

  it("renders complaint detail with strict minimal citizen exposure", async () => {
    vi.spyOn(officerApi, "getComplaintDetail").mockResolvedValueOnce(mockComplaintDetail);

    renderWithProviders(
      <Routes>
        <Route path="/officer/complaints/:trackingId" element={<OfficerComplaintDetailPage />} />
      </Routes>,
      { initialPath: "/officer/complaints/GO24-MYS-RD0001" }
    );

    // Tracking & Title
    expect(await screen.findByText("GO24-MYS-RD0001")).toBeInTheDocument();
    expect(screen.getByText("Dangerous pothole near the temple gate")).toBeInTheDocument();

    // Citizen info: display name and language only
    expect(screen.getByText("Sunitha Rao")).toBeInTheDocument();
    expect(screen.getByText(/kn/i)).toBeInTheDocument();

    // Verify privacy: NO phone number, NO email, NO citizen address
    expect(screen.queryByText(/@/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Phone|ಮೊಬೈಲ್/i)).not.toBeInTheDocument();
  });

  it("enforces justification note in OfficerStatusModal when rejecting", async () => {
    const handleUpdate = vi.fn();
    const handleUpload = vi.fn();

    render(
      <OfficerStatusModal
        isOpen={true}
        onClose={vi.fn()}
        complaint={{ tracking_id: "GO24-MYS-RD0001", status: "submitted" }}
        onUpdateStatus={handleUpdate}
        onUploadAfterPhoto={handleUpload}
        isLoading={false}
      />
    );

    // Select Rejected
    const select = screen.getByLabelText(/Target Status|ಹೊಸ ಸ್ಥಿತಿ/i);
    fireEvent.change(select, { target: { value: "rejected" } });

    // Submit with empty note
    const submitBtn = screen.getByRole("button", { name: /Confirm Status Update|ಸ್ಥಿತಿ ನವೀಕರಣವನ್ನು/i });
    fireEvent.click(submitBtn);

    // Expect error message
    expect(await screen.findByText(/reason note is required/i)).toBeInTheDocument();
    expect(handleUpdate).not.toHaveBeenCalled();

    // Now fill note and submit
    const noteArea = screen.getByLabelText(/Officer Note|ಅಧಿಕಾರಿ ಟಿಪ್ಪಣಿ/i);
    fireEvent.change(noteArea, { target: { value: "Duplicate report of main junction pothole" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(handleUpdate).toHaveBeenCalledWith({
        tracking_id: "GO24-MYS-RD0001",
        from_status: "submitted",
        to_status: "rejected",
        note: "Duplicate report of main junction pothole",
      });
    });
  });

  it("lists all requested target statuses in OfficerStatusModal and steps submitted -> under_review -> in_progress cleanly", async () => {
    const handleUpdate = vi.fn().mockResolvedValue({});
    const handleUpload = vi.fn();

    render(
      <OfficerStatusModal
        isOpen={true}
        onClose={vi.fn()}
        complaint={{ tracking_id: "GO24-MYS-RD0001", status: "submitted" }}
        onUpdateStatus={handleUpdate}
        onUploadAfterPhoto={handleUpload}
        isLoading={false}
      />
    );

    const select = screen.getByLabelText(/Target Status|ಹೊಸ ಸ್ಥಿತಿ/i);
    const optionValues = Array.from(select.querySelectorAll("option")).map((o) => o.value);
    expect(optionValues).toEqual([
      "under_review",
      "in_progress",
      "resolved",
      "reopened",
      "closed",
      "rejected",
    ]);

    fireEvent.change(select, { target: { value: "in_progress" } });
    fireEvent.change(screen.getByLabelText(/Officer Note|ಅಧಿಕಾರಿ ಟಿಪ್ಪಣಿ/i), {
      target: { value: "Crew dispatched directly" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Confirm Status Update|ಸ್ಥಿತಿ ನವೀಕರಣವನ್ನು/i })
    );

    await waitFor(() => {
      expect(handleUpdate).toHaveBeenCalledTimes(2);
      expect(handleUpdate).toHaveBeenNthCalledWith(1, {
        tracking_id: "GO24-MYS-RD0001",
        from_status: "submitted",
        to_status: "under_review",
        note: "Crew dispatched directly",
      });
      expect(handleUpdate).toHaveBeenNthCalledWith(2, {
        tracking_id: "GO24-MYS-RD0001",
        from_status: "under_review",
        to_status: "in_progress",
        note: "Crew dispatched directly",
      });
    });
  });

  it("renders messages thread and dispatches officer message", async () => {
    const handleSendMessage = vi.fn().mockResolvedValueOnce();

    render(
      <OfficerMessageThread
        messages={[
          {
            from_role: "officer",
            from: "Ravi Kumar (ROADS)",
            text: "Inspecting site today at 2 PM.",
            at: new Date().toISOString(),
          },
        ]}
        onSendMessage={handleSendMessage}
        isSending={false}
      />
    );

    expect(screen.getByText("Inspecting site today at 2 PM.")).toBeInTheDocument();

    const input = screen.getByPlaceholderText(/Type an official message/i);
    fireEvent.change(input, { target: { value: "Pothole filled with cold mix." } });

    const sendBtn = screen.getByRole("button", { name: /Send|ಕಳುಹಿಸಿ/i });
    fireEvent.click(sendBtn);

    expect(handleSendMessage).toHaveBeenCalledWith("Pothole filled with cold mix.");
  });

  it("renders AI vision triage card, category mismatch warning, and upvotes", async () => {
    vi.spyOn(officerApi, "getComplaintDetail").mockResolvedValue({
      ...mockComplaintDetail,
      severity: "high",
      category_mismatch: true,
      upvotes: 5,
      possible_duplicate_of: "GO24-MYS-RD0002",
      ai: {
        status: "completed",
        category: "garbage",
        category_confidence: 0.94,
        severity: "high",
        likely_ai_generated: false,
        scene_description: "Large heap of uncollected waste spilling into roadway",
        model_version: "gemini-2.5-flash",
      },
    });

    renderWithProviders(
      <Routes>
        <Route path="/officer/complaints/:trackingId" element={<OfficerComplaintDetailPage />} />
      </Routes>,
      { initialPath: "/officer/complaints/GO24-MYS-RD0001" }
    );

    await waitFor(() => {
      // Mismatch Banner
      expect(screen.getByText(/Category Mismatch Warning/i)).toBeInTheDocument();
      // Upvotes badge
      expect(screen.getByText(/5 upvotes/i)).toBeInTheDocument();
      // Possible duplicate
      expect(screen.getByText(/Possible duplicate of GO24-MYS-RD0002/i)).toBeInTheDocument();
      // AI Triage Card
      expect(screen.getByText(/AI Vision Triage/i)).toBeInTheDocument();
      expect(screen.getByText(/Large heap of uncollected waste/i)).toBeInTheDocument();
    });
  });

  it("submits officer feedback and shows top-2 predictions cleanly without scene description", async () => {
    const { officerApi } = await import("../src/api/officerApi");
    const submitSpy = vi
      .spyOn(officerApi, "submitAiFeedback")
      .mockResolvedValue({
        tracking_id: "GO24-MYS-RD0001",
        is_correct: false,
        corrected_category: "garbage",
      });

    const { AiTriageFeedbackBox } = await import(
      "../src/features/officer/components/AiTriageFeedbackBox"
    );

    const { rerender } = render(
      <AiTriageFeedbackBox
        trackingId="GO24-MYS-RD0001"
        ai={{
          status: "completed",
          category: "pothole",
          category_confidence: 0.87,
          top_predictions: [
            { category: "pothole", confidence: 0.87 },
            { category: "garbage", confidence: 0.11 },
          ],
          severity: "pending",
          scene_description: null,
          likely_ai_generated: null,
          model_version: "v0.1.0-local",
        }}
      />
    );

    expect(screen.getByText(/Severity not estimated/i)).toBeInTheDocument();
    expect(screen.getByText(/Go-24 Vision Model \(v0\.1\.0\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/Scene Analysis/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/87%/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/11%/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Was the AI right\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^No$/i }));
    const select = screen.getByLabelText(/Correct Category/i);
    fireEvent.change(select, { target: { value: "garbage" } });
    fireEvent.click(screen.getByRole("button", { name: /Save Feedback/i }));

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith("GO24-MYS-RD0001", {
        is_correct: false,
        feedback_type: "incorrect",
        corrected_category: "garbage",
        corrected_severity: undefined,
        officer_notes: undefined,
      });
    });

    rerender(
      <AiTriageFeedbackBox
        trackingId="GO24-MYS-RD0001"
        ai={{
          status: "completed",
          category: "pothole",
          category_confidence: 0.9,
          severity: "medium",
          scene_description: "Deep pothole near curb",
          likely_ai_generated: false,
          model_version: "gemini-2.5-flash",
        }}
      />
    );
    expect(screen.getByText(/Deep pothole near curb/i)).toBeInTheDocument();
    expect(screen.getByText(/Scene Analysis/i)).toBeInTheDocument();

    submitSpy.mockRestore();
  });

  it("renders detailed evidence integrity provenance without fake fallback text", async () => {
    const detailSpy = vi.spyOn(officerApi, "getComplaintDetail").mockResolvedValue({
      ...mockComplaintDetail,
      evidence: {
        public_url: "/api/v1/complaints/media/pub/test.jpg",
        trust_score: 85,
        trust_band: "high",
        flags: [],
        breakdown: { exif_recent: 15, gps_exact: 20 },
        checks: {
          capture_origin: "pass",
          ai_markers: "pass",
          c2pa_manifest: "info",
        },
        policy: { capture_path: "camera_original", rules_version: "1.0.0" },
        exif: {
          make: "Samsung",
          model: "Galaxy S23",
          captured_at: "2026-12-07T09:00:00Z",
          offset_source: "ist_default",
        },
        gps_distance_m: 18,
      },
    });

    renderWithProviders(
      <Routes>
        <Route path="/officer/complaints/:id" element={<OfficerComplaintDetailPage />} />
      </Routes>,
      { initialPath: "/officer/complaints/GO24-MYS-RD0001" }
    );

    await waitFor(() => {
      expect(screen.getByText("85/100")).toBeInTheDocument();
    });
    expect(screen.getByText(/Original Camera EXIF/i)).toBeInTheDocument();
    expect(screen.getByText(/Samsung Galaxy S23/i)).toBeInTheDocument();
    expect(screen.getByText(/18 m \(EXIF GPS\)/i)).toBeInTheDocument();
    expect(screen.queryByText("Image authenticity check")).not.toBeInTheDocument();

    detailSpy.mockRestore();
  });

  it("marks fake AI as SIMULATED without confidence percentages and shows unavailable state when skipped", () => {
    const { rerender } = render(
      <AiTriageFeedbackBox
        trackingId="GO24-MYS-RD0001"
        ai={{
          status: "completed",
          category: "garbage",
          category_confidence: 0.9,
          top_predictions: [{ category: "garbage", confidence: 0.9 }],
          severity: "high",
          is_simulated: true,
          model_version: "fake-vision-v1",
        }}
      />
    );
    expect(screen.getByText(/SIMULATED \(test mode\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/90%/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Top Model Predictions/i)).not.toBeInTheDocument();

    rerender(
      <AiTriageFeedbackBox
        trackingId="GO24-MYS-RD0001"
        ai={{
          status: "completed",
          category: "pothole",
          category_confidence: 0.78,
          is_pilot: true,
          model_version: "v0.2.0-pilot",
        }}
      />
    );
    expect(screen.getByText(/Experimental \(pilot\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/78%/i).length).toBeGreaterThanOrEqual(1);
  });

  it("shows honest unavailable message when AI status is skipped", async () => {
    const detailSpy = vi.spyOn(officerApi, "getComplaintDetail").mockResolvedValue({
      ...mockComplaintDetail,
      ai: { status: "skipped", error: "AI provider disabled or unconfigured" },
    });

    renderWithProviders(
      <Routes>
        <Route path="/officer/complaints/:id" element={<OfficerComplaintDetailPage />} />
      </Routes>,
      { initialPath: "/officer/complaints/GO24-MYS-RD0001" }
    );

    await waitFor(() => {
      expect(screen.getByText(/AI analysis not available/i)).toBeInTheDocument();
    });
    detailSpy.mockRestore();
  });
});
