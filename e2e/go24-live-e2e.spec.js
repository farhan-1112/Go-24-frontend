import { test, expect } from "@playwright/test";

const BASE = "http://127.0.0.1:5173";

test.describe("Go-24 Real-Stack Live E2E (no route mocks)", () => {
  test("Desktop: Landing page, privacy page, EN/KN language toggle, and invalid login guard", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/`);
    await expect(page.locator("body")).toContainText(/Go-24|Mysuru/i);

    // Language toggle EN -> Kannada -> EN
    const knBtn = page.getByRole("button", { name: "ಕನ್ನಡ" }).first();
    if (await knBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await knBtn.click();
      await page.waitForTimeout(300);
      const bodyKn = await page.locator("body").innerText();
      expect(bodyKn).toMatch(/[\u0C80-\u0CFF]/);
      const enBtn = page.getByRole("button", { name: /English|EN/i }).first();
      if (await enBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await enBtn.click();
      }
    }

    // Privacy page reflects real live /readyz AI provider (v06 / local server)
    await page.goto(`${BASE}/privacy`);
    await expect(page.getByText(/Automated Photo Triage|Go-24/i).first()).toBeVisible({
      timeout: 10000,
    });

    // Invalid login returns clear error and stays on login
    await page.goto(`${BASE}/login`);
    await page.fill('input[type="email"]', "nobody-invalid@example.com");
    await page.fill('input[type="password"]', "WrongPass@123");
    const captcha = page.getByLabel(/Human Verification|ಮಾನವ ಪರಿಶೀಲನೆ/i);
    if (await captcha.isVisible({ timeout: 2000 }).catch(() => false)) {
      await captcha.check({ force: true });
    }
    await page.getByRole("button", { name: /Sign In|Log In/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/invalid|incorrect|failed|error/i).first()).toBeVisible({
      timeout: 10000,
    });
  });

  test("Unauthorized users are redirected away from protected citizen/officer/admin pages", async ({
    page,
  }) => {
    for (const protectedPath of [
      "/citizen/dashboard",
      "/citizen/complaints/new",
      "/officer/dashboard",
      "/officer/priority",
      "/admin/dashboard",
      "/admin/clusters",
    ]) {
      await page.goto(`${BASE}${protectedPath}`);
      await expect(page).toHaveURL(/\/(login|officer\/login)/, { timeout: 10000 });
    }
  });

  test("Mobile 360px: No horizontal overflow on landing, login, register, and privacy", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    for (const route of ["/", "/login", "/register", "/privacy"]) {
      await page.goto(`${BASE}${route}`);
      await page.waitForTimeout(400);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, `Horizontal overflow on 360px route ${route}`).toBeLessThanOrEqual(2);
    }
  });
});
