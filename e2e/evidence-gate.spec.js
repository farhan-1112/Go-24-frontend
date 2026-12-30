import { test, expect, chromium } from "@playwright/test";

const CITIZEN_EMAIL = process.env.E2E_CITIZEN_EMAIL;
const CITIZEN_PASSWORD = process.env.E2E_CITIZEN_PASSWORD;
const OFFICER_EMAIL = process.env.E2E_OFFICER_EMAIL;
const OFFICER_PASSWORD = process.env.E2E_OFFICER_PASSWORD;

test.describe("Real-Stack Pre-Create Evidence Gate & Live Camera E2E", () => {
  test.skip(
    !CITIZEN_EMAIL || !CITIZEN_PASSWORD || !OFFICER_EMAIL || !OFFICER_PASSWORD,
    "Set E2E_CITIZEN_EMAIL/PASSWORD and E2E_OFFICER_EMAIL/PASSWORD to run real-stack E2E"
  );

  test("submits complaint via live camera capture session and verifies officer detail card", async () => {
    const browser = await chromium.launch({
      channel: "chrome",
      headless: true,
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
    });

    try {
      const context = await browser.newContext({
        permissions: ["camera", "geolocation"],
        geolocation: { latitude: 12.285, longitude: 76.635, accuracy: 15 },
        viewport: { width: 1280, height: 850 },
      });
      const page = await context.newPage();

      // 1. Citizen real login
      await page.goto("http://localhost:5173/login");
      await page.fill('input[type="email"]', CITIZEN_EMAIL);
      await page.fill('input[type="password"]', CITIZEN_PASSWORD);
      await page.getByLabel(/Human Verification|ಮಾನವ ಪರಿಶೀಲನೆ/i).check();
      await page.getByRole("button", { name: /Sign In|Log In/i }).click();
      await page.waitForURL(/\/citizen/, { timeout: 15000 });

      // 2. Navigate to New Complaint wizard
      await page.goto("http://localhost:5173/citizen/complaints/new");

      // Step 1: Select Category
      await page.getByRole("button", { name: /Pothole \/ Road Damage/i }).click();
      await page.getByRole("button", { name: /Continue/i }).click();

      // Step 2: Pin inside Mysuru via place search or map + fill locality/pincode
      const searchInput = page.getByPlaceholder(/Search Mysuru street/i);
      await searchInput.fill("Kuvempunagar");
      const suggestion = page.locator('[role="listbox"] button, ul li button').first();
      if (await suggestion.isVisible({ timeout: 4000 }).catch(() => false)) {
        await suggestion.click();
      } else {
        await page.locator(".leaflet-container").click({ position: { x: 180, y: 120 } });
      }
      const localityInput = page.getByLabel(/Locality \/ Street Name/i);
      if (!(await localityInput.inputValue())) {
        await localityInput.fill("Kuvempunagar 2nd Stage");
      }
      const pincodeInput = page.getByLabel(/Pincode/i);
      if (!(await pincodeInput.inputValue())) {
        await pincodeInput.fill("570023");
      }

      // Advance to Step 3 (if nearby duplicate prompt appears, choose Different Problem)
      await page.getByRole("button", { name: /Continue/i }).click();
      const diffBtn = page.getByRole("button", { name: /This is a Different Problem/i });
      if (await diffBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await diffBtn.click();
      }

      // Step 3: Verify Gallery button removed & Capture via live camera stream
      await expect(page.getByRole("button", { name: /Choose from Gallery/i })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /Use phone camera app/i })).toBeVisible();
      await page.getByRole("button", { name: /Take photo now/i }).click();

      await expect(page.getByRole("dialog", { name: /Live Camera Viewfinder/i })).toBeVisible({
        timeout: 10000,
      });
      // Wait briefly for fake video stream frames before capturing
      await page.waitForTimeout(600);
      await page.getByRole("button", { name: /Capture Photo/i }).click();

      await expect(page.getByAltText(/Grievance evidence preview/i)).toBeVisible({ timeout: 10000 });
      await page.getByRole("button", { name: /Continue/i }).click();

      // Step 4: Submit real complaint to FastAPI + MongoDB Atlas
      await page.getByLabel(/Additional Description/i).fill("Automated real-stack Chromium live camera check");
      await page.getByRole("button", { name: /Submit Grievance/i }).click();

      await expect(page.getByText(/Grievance Lodged Successfully!/i)).toBeVisible({ timeout: 20000 });
      const bodyText = await page.locator("body").innerText();
      const match = bodyText.match(/GO24-MYS-[A-Z0-9]+/);
      expect(match).not.toBeNull();
      const trackingId = match[0];

      // 3. Log in as real officer and verify Evidence Integrity & AI cards
      const officerContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const officerPage = await officerContext.newPage();
      await officerPage.goto("http://localhost:5173/officer/login");
      await officerPage.fill('input[type="email"]', OFFICER_EMAIL);
      await officerPage.fill('input[type="password"]', OFFICER_PASSWORD);
      await officerPage.getByLabel(/Human Verification|ಮಾನವ ಪರಿಶೀಲನೆ/i).check();
      await officerPage.getByRole("button", { name: /Sign In|Log In/i }).click();
      await officerPage.waitForURL(/\/officer\/dashboard/, { timeout: 15000 });

      await officerPage.goto(`http://localhost:5173/officer/complaints/${trackingId}`);
      await expect(officerPage.getByText(/Evidence Integrity/i)).toBeVisible({ timeout: 15000 });
      await expect(officerPage.getByText(/Verified Live Session/i)).toBeVisible();
      await expect(officerPage.locator("body")).not.toContainText("Image authenticity check");
      await expect(officerPage.locator("body")).not.toContainText(/Automated test detection/i);

      await officerContext.close();
      await context.close();
    } finally {
      await browser.close();
    }
  });
});
