import { test, expect } from "@playwright/test";

test.describe("Go-24 Local Vision Triage & Privacy E2E Flow", () => {
  test("Privacy page reflects local vision provider without naming Gemini", async ({ page }) => {
    await page.route("**/api/v1/readyz", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: "ok",
          ai: { provider: "local", model_loaded: true, model_version: "v0.1.0-local" },
        }),
      })
    );

    await page.goto("/privacy");
    await expect(page.getByText(/Automated Photo Triage & Model Improvement/i)).toBeVisible();
    await expect(page.getByText(/analyzed locally on Go-24 servers/i)).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/Gemini/i);
  });

  test("Officer portal renders local AI predictions, mismatch warning, no scene block, and submits feedback", async ({
    page,
  }) => {
    let feedbackPayload = null;

    await page.route("**/api/v1/auth/refresh", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ access_token: "e2e-officer-token", token_type: "bearer" }),
      })
    );

    await page.route("**/api/v1/me", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "off-1",
          full_name: "Roads Officer",
          email: "roads.officer@mysuru.gov.in",
          role: "officer",
          department_id: "ROADS",
          language: "en",
        }),
      })
    );

    await page.route("**/api/v1/officer/complaints/GO24-MYS-E2E01", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          tracking_id: "GO24-MYS-E2E01",
          category: "pothole",
          department_code: "ROADS",
          description: "Large pothole at junction",
          location: { type: "Point", coordinates: [76.64, 12.31] },
          locality: "Kuvempunagar",
          pincode: "570023",
          status: "submitted",
          severity: "pending",
          severity_rank: 0,
          category_mismatch: true,
          upvotes: 3,
          ai: {
            status: "completed",
            category: "garbage",
            category_confidence: 0.89,
            top_predictions: [
              { category: "garbage", confidence: 0.89 },
              { category: "pothole", confidence: 0.09 },
            ],
            severity: "pending",
            scene_description: null,
            likely_ai_generated: null,
            model_version: "v0.1.0-local-onnx-fixture",
          },
          ai_feedback: feedbackPayload,
          citizen: { name: "Test Citizen", language: "en" },
          evidence: {
            url: "/api/v1/complaints/media/dummy.jpg",
            trust_score: 80,
            trust_band: "high",
            flags: [],
            checks: { exif_present: true },
          },
          status_history: [],
          messages: [],
          created_at: "2026-12-07T06:00:00Z",
          updated_at: "2026-12-07T06:00:00Z",
        }),
      })
    );

    await page.route("**/api/v1/officer/complaints/GO24-MYS-E2E01/ai-feedback", async (route) => {
      const body = route.request().postDataJSON();
      feedbackPayload = {
        tracking_id: "GO24-MYS-E2E01",
        is_correct: body.is_correct,
        corrected_category: body.is_correct ? "garbage" : body.corrected_category,
        predicted_category: "garbage",
        predicted_confidence: 0.89,
        model_version: "v0.1.0-local-onnx-fixture",
        updated_at: "2026-12-07T06:05:00Z",
      };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(feedbackPayload),
      });
    });

    await page.goto("/officer/complaints/GO24-MYS-E2E01");

    await expect(page.getByText(/Category Mismatch Warning/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Severity not estimated/i)).toBeVisible();
    await expect(page.getByText(/Top Model Predictions/i)).toBeVisible();
    await expect(page.getByText(/Go-24 Vision Model \(v0\.1\.0\)/i)).toBeVisible();
    await expect(page.getByText(/Scene Analysis/i)).toHaveCount(0);

    await page.getByRole("button", { name: /^No$/i }).click();
    await page.getByLabel(/Correct Category/i).selectOption("pothole");
    await page.getByRole("button", { name: /Save Feedback/i }).click();

    await expect(page.getByText(/Feedback saved \(pothole\)/i)).toBeVisible();
    expect(feedbackPayload?.corrected_category).toBe("pothole");
  });

  test("Citizen complaint detail never exposes AI predictions, mismatch flags, or trust scores", async ({
    page,
  }) => {
    await page.route("**/api/v1/auth/refresh", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ access_token: "e2e-citizen-token", token_type: "bearer" }),
      })
    );
    await page.route("**/api/v1/me", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "cit-1",
          full_name: "Test Citizen",
          email: "citizen@example.com",
          role: "citizen",
          language: "en",
        }),
      })
    );
    await page.route("**/api/v1/complaints/GO24-MYS-E2E01", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          tracking_id: "GO24-MYS-E2E01",
          category: "pothole",
          department_code: "ROADS",
          description: "Large pothole",
          status: "submitted",
          locality: "Kuvempunagar",
          pincode: "570023",
          location: { type: "Point", coordinates: [76.64, 12.31] },
          status_history: [],
          messages: [],
          created_at: "2026-12-07T06:00:00Z",
          updated_at: "2026-12-07T06:00:00Z",
        }),
      })
    );

    await page.goto("/citizen/complaints/GO24-MYS-E2E01");
    await expect(page.getByText(/GO24-MYS-E2E01/i)).toBeVisible({ timeout: 15000 });
    await expect(page.locator("body")).not.toContainText(/Category Mismatch|Evidence Trust|Was the AI right/i);
  });
});
