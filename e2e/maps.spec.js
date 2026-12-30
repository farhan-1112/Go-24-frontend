import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Valid 1x1 transparent PNG stub returned for intercepted OSM tile requests during CI/E2E
const TRANSPARENT_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

function createNetworkMonitor(page) {
  const googleRequests = [];
  const osmTileReferers = [];

  page.on("request", (req) => {
    const url = req.url();
    if (/maps\.googleapis\.com|maps\.gstatic\.com|google\.com\/maps|maps\.google/i.test(url)) {
      googleRequests.push(url);
    }
    if (/tile\.openstreetmap\.org/i.test(url)) {
      osmTileReferers.push(req.headers()["referer"] || "");
    }
  });

  return { googleRequests, osmTileReferers };
}

async function setupTileStub(page) {
  await page.route("**/*tile.openstreetmap.org/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/png",
      body: TRANSPARENT_PNG,
    })
  );
}

async function mockAuthenticatedSession(page, role = "citizen") {
  await page.route("**/api/v1/auth/refresh", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        access_token: "e2e-test-access-token",
        token_type: "bearer",
      }),
    })
  );

  await page.route("**/api/v1/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: role === "officer" ? "off-1" : "cit-1",
        full_name: role === "officer" ? "Roads Officer" : "Test Citizen",
        email: role === "officer" ? "roads.officer@mysuru.gov.in" : "citizen@example.com",
        role,
        language: "en",
        pincode: "570001",
      }),
    })
  );
}

test.describe("Go-24 OpenStreetMap & Leaflet E2E Flows", () => {
  test("Complaint Location Step: Mysuru search, out-of-city empty state, map tap, keyboard nudge, geolocation inside/outside Mysuru, Kannada, mobile layout, zero Google requests, axe clean", async ({
    page,
    context,
  }) => {
    const monitor = createNetworkMonitor(page);
    await setupTileStub(page);
    await mockAuthenticatedSession(page, "citizen");

    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 12.2889, longitude: 76.6297, accuracy: 25 });

    await page.goto("/citizen/complaints/new");

    // Step 1: Select category & advance
    await page.getByText(/Pothole \/ Road Damage/i).click();
    await page.getByRole("button", { name: /Continue/i }).click();

    // Wait for lazy-loaded Leaflet container & OpenStreetMap attribution
    await expect(page.locator(".leaflet-container")).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".leaflet-control-attribution")).toContainText(
      /OpenStreetMap contributors/i
    );

    // Search "Bengaluru" -> hits real FastAPI + MongoDB places/search, must show outside-Mysuru state
    const combobox = page.getByRole("combobox");
    await combobox.fill("Bengaluru");
    await expect(
      page.getByText(/Go-24 only covers Mysuru\. Places outside Mysuru are not listed\./i)
    ).toBeVisible();

    // Search "Udayagiri" -> hits real FastAPI + MongoDB places/search & keyboard ArrowDown+Enter
    await combobox.fill("Udayagiri");
    const udayOption = page.getByRole("option", { name: /Udayagiri/i }).first();
    await expect(udayOption).toBeVisible();
    await combobox.press("ArrowDown");
    await combobox.press("Enter");

    await expect(page.locator("#location-locality")).toHaveValue(/Udayagiri/i);
    await expect(page.locator("#location-pincode")).toHaveValue("570019");

    // Keyboard pin nudge North (~50m)
    await page.getByRole("button", { name: /Move pin north 50 meters/i }).click();

    // Geolocation INSIDE Mysuru -> moves pin & draws accuracy circle
    await page.getByRole("button", { name: /Use My Current Location/i }).click();
    await expect(page.locator("#location-locality")).toHaveValue(/Kuvempunagar|Road/i, {
      timeout: 8000,
    });

    // Geolocation OUTSIDE Mysuru (Bengaluru) -> warning shown and pin does NOT move there
    const pinBeforeOutside = await page.locator("text=/12\\.\\d{5}, 76\\.\\d{5}/").textContent();
    await context.setGeolocation({ latitude: 12.9716, longitude: 77.5946, accuracy: 15 });
    await page.getByRole("button", { name: /Use My Current Location/i }).click();
    await expect(page.getByText(/Outside Service Area:/i)).toBeVisible();
    const pinAfterOutside = await page.locator("text=/12\\.\\d{5}, 76\\.\\d{5}/").textContent();
    expect(pinAfterOutside).toBe(pinBeforeOutside);

    // Tap directly on Leaflet map inside Mysuru
    const mapBox = await page.locator(".leaflet-container").boundingBox();
    expect(mapBox).not.toBeNull();
    await page.mouse.click(mapBox.x + mapBox.width / 2, mapBox.y + mapBox.height / 2);

    // Run axe-core WCAG check on Step 2 Location screen (desktop)
    const axeResults = await new AxeBuilder({ page })
      .disableRules(["color-contrast"]) // contrast audited separately for gradient glass backgrounds
      .analyze();
    const criticalOrSerious = axeResults.violations.filter((v) =>
      ["critical", "serious"].includes(v.impact)
    );
    expect(criticalOrSerious).toEqual([]);

    // Switch to Kannada and confirm combobox & attribution remain functional
    await page.getByRole("button", { name: "ಕನ್ನಡ" }).click();
    await expect(page.getByRole("combobox")).toBeVisible();

    // Mobile 360px layout check (no horizontal overflow)
    await page.setViewportSize({ width: 360, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);

    expect(monitor.googleRequests).toEqual([]);
    expect(monitor.osmTileReferers.length).toBeGreaterThan(0);
    for (const ref of monitor.osmTileReferers) {
      expect(ref).toBe("http://localhost:5173/");
    }
  });

  test("Citizen Tracking & Officer Detail pages render Leaflet maps and send origin-only Referer without tracking IDs", async ({
    page,
  }) => {
    const monitor = createNetworkMonitor(page);
    await setupTileStub(page);

    // 1. Citizen Tracking Page (/citizen/complaints/GO24-MYS-SECRET99)
    await mockAuthenticatedSession(page, "citizen");
    await page.route("**/api/v1/complaints/GO24-MYS-SECRET99", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          tracking_id: "GO24-MYS-SECRET99",
          category: "pothole",
          department_code: "roads",
          description: "Large pothole near Udayagiri circle.",
          location: { type: "Point", coordinates: [76.6782, 12.3264] },
          locality: "Udayagiri",
          pincode: "570019",
          status: "submitted",
          public_photo_url: "",
          status_history: [],
          messages: [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      })
    );

    await page.goto("/citizen/complaints/GO24-MYS-SECRET99");
    await page.getByRole("button", { name: /View on Map/i }).click();
    await expect(page.locator(".leaflet-container")).toBeVisible({ timeout: 15000 });
    const citizenOsmLink = page.getByRole("link", { name: /View on OpenStreetMap/i });
    await expect(citizenOsmLink).toHaveAttribute(
      "href",
      /openstreetmap\.org\/\?mlat=12\.326400&mlon=76\.678200/
    );

    // Verify no tracking ID leaked in any tile Referer header
    expect(monitor.osmTileReferers.length).toBeGreaterThan(0);
    for (const ref of monitor.osmTileReferers) {
      expect(ref).toBe("http://localhost:5173/");
      expect(ref).not.toContain("GO24-MYS-SECRET99");
    }

    // 2. Officer Detail Page (/officer/complaints/GO24-MYS-OFF777)
    await mockAuthenticatedSession(page, "officer");
    await page.route("**/api/v1/officer/complaints/GO24-MYS-OFF777", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          tracking_id: "GO24-MYS-OFF777",
          category: "pothole",
          department_code: "roads",
          description: "Collapsed kerb near Saraswathipuram.",
          location: { type: "Point", coordinates: [76.632, 12.299] },
          locality: "Saraswathipuram",
          pincode: "570009",
          status: "under_review",
          citizen: { name: "Citizen One", language: "en" },
          evidence: { trust_score: 82, trust_band: "high", active_flags: [], checks: [] },
          public_photo_url: "",
          status_history: [],
          messages: [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      })
    );

    await page.goto("/officer/complaints/GO24-MYS-OFF777");
    await expect(page.locator(".leaflet-container")).toBeVisible({ timeout: 15000 });
    const officerOsmLink = page.getByRole("link", { name: /View on OpenStreetMap/i });
    await expect(officerOsmLink).toHaveAttribute(
      "href",
      /openstreetmap\.org\/\?mlat=12\.299000&mlon=76\.632000/
    );

    expect(monitor.googleRequests).toEqual([]);
    for (const ref of monitor.osmTileReferers) {
      expect(ref).toBe("http://localhost:5173/");
      expect(ref).not.toContain("GO24-MYS-OFF777");
    }
  });
});
