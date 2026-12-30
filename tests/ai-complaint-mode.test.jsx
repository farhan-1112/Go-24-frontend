import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { NewComplaintPage } from "../src/features/citizen/pages/NewComplaintPage";
import { citizenApi } from "../src/features/citizen/api/citizenApi";

describe("NewComplaintPage Manual vs Complaint with AI", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => "blob:mock-preview");
    } else {
      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-preview");
    }
  });

  it("switches to Complaint with AI, analyzes uploaded photo, and auto-selects category", async () => {
    const analyzeSpy = vi
      .spyOn(citizenApi, "analyzeComplaintPhoto")
      .mockResolvedValue({
        status: "completed",
        category: "pothole",
        suggested_form_category: "pothole",
        fine_category: "pothole",
        category_confidence: 0.87,
        is_civic_issue: true,
        severity: "high",
        recommended_department: "ROADS",
        visual_quality: { is_blurry: false, is_underexposed: false, is_overexposed: false },
        model_version: "v0.4.0-civic_ensemble",
      });

    render(
      <MemoryRouter>
        <NewComplaintPage />
      </MemoryRouter>
    );

    const aiModeBtn = screen.getByRole("button", {
      name: /Complaint with AI|AI ಸಹಾಯದಿಂದ ದೂರು/i,
    });
    fireEvent.click(aiModeBtn);

    const fileInput = document.querySelector('input[type="file"]');
    expect(fileInput).not.toBeNull();

    const file = new File(["fake-image-bytes"], "pothole.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(analyzeSpy).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(screen.getByText(/87%/)).toBeInTheDocument();
      expect(screen.getByText(/^ROADS$/)).toBeInTheDocument();
    });

    // Auto-selected category enables Continue button on Step 1
    const continueBtn = screen.getByRole("button", { name: /Continue|ಮುಂದುವರಿಸಿ/i });
    expect(continueBtn).not.toBeDisabled();
  });
});
