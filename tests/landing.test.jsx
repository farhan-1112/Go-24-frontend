import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import i18n from "../src/i18n/i18n";
import { AuthContext } from "../src/app/auth-context";
import { PublicHeader } from "../src/components/layout/PublicHeader";
import { PublicFooter } from "../src/components/layout/PublicFooter";
import { HomePage } from "../src/pages/HomePage";
import { StatsBand } from "../src/components/landing/StatsBand";
import * as metaApi from "../src/api/metaApi";

function renderLanding({ authValue, initialPath = "/" } = {}) {
  const defaultAuth = {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    logout: vi.fn(),
  };

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authValue || defaultAuth}>
        <MemoryRouter initialEntries={[initialPath]}>
          <PublicHeader />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<div>Login View</div>} />
          </Routes>
          <PublicFooter />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe("Go-24 Redesigned Public Landing Page", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
    vi.spyOn(metaApi, "getPublicStats").mockResolvedValue({
      visible: false,
      total_complaints: null,
      resolved_complaints: null,
      avg_first_response_days: null,
      avg_rating: null,
      rating_count: null,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders truthful sections, Trans green highlight, single h1, and zero fabricated claims in English", async () => {
    const { container } = renderLanding();

    // Single primary H1 with green accent highlight on the final word
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Report. Track. Resolve.");

    const highlighted = headings[0].querySelector(".text-landing-green");
    expect(highlighted).not.toBeNull();
    expect(highlighted).toHaveTextContent("Resolve.");

    // Categories: 2 active cards + 1 muted coming-soon card
    expect(screen.getByText("Potholes & Roads")).toBeInTheDocument();
    expect(screen.getByText("Garbage & Sanitation")).toBeInTheDocument();
    expect(screen.getByText("More categories coming soon")).toBeInTheDocument();
    expect(screen.getByText("Not available yet")).toBeInTheDocument();

    // How It Works: 5 numbered steps
    expect(screen.getByText("How It Works")).toBeInTheDocument();
    expect(screen.getByText("Evidence check")).toBeInTheDocument();
    expect(screen.getByText("Officer notified")).toBeInTheDocument();

    // No unverified claims or unapproved footer links
    const text = container.textContent;
    expect(text).not.toMatch(/AI-Powered/i);
    expect(text).not.toMatch(/Verified Government Officers/i);
    expect(text).not.toMatch(/Email\/SMS/i);
    expect(text).not.toMatch(/Terms of Use/i);

    // Dynamic year + privacy route
    const year = new Date().getFullYear();
    expect(screen.getByText(`© ${year} Go-24`)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");

    // Public StatsBand metrics removed from HomePage
    expect(screen.queryByText(/Complaints filed/i)).toBeNull();
    expect(screen.queryByText(/Avg days to first response/i)).toBeNull();
  });

  it("switches cleanly to Kannada with highlighted action word inside Trans", async () => {
    await i18n.changeLanguage("kn");
    renderLanding();

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveTextContent("ವರದಿ ಮಾಡಿ. ಟ್ರ್ಯಾಕ್ ಮಾಡಿ. ಪರಿಹರಿಸಿ.");
    const highlighted = h1.querySelector(".text-landing-green");
    expect(highlighted).toHaveTextContent("ಪರಿಹರಿಸಿ.");
    expect(screen.getByText("ರಸ್ತೆ ಗುಂಡಿಗಳು ಮತ್ತು ರಸ್ತೆಗಳು")).toBeInTheDocument();
    expect(screen.getByText("ಇನ್ನೂ ಲಭ್ಯವಿಲ್ಲ")).toBeInTheDocument();
  });

  it("adapts header and CTAs across logged-out, citizen, officer, and admin roles", () => {
    // 1. Logged out
    const unauth = renderLanding();
    expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Sign Up" })).toHaveAttribute("href", "/register");
    expect(screen.getByRole("link", { name: "Login to track your complaint" })).toHaveAttribute(
      "href",
      "/login"
    );
    unauth.unmount();

    // 2. Citizen
    const citizen = renderLanding({
      authValue: {
        user: { id: "c1", role: "citizen" },
        isAuthenticated: true,
        isLoading: false,
        logout: vi.fn(),
      },
    });
    expect(screen.getByRole("link", { name: "My complaints" })).toHaveAttribute(
      "href",
      "/citizen/dashboard"
    );
    expect(screen.getByRole("button", { name: "Log Out" })).toBeInTheDocument();
    citizen.unmount();

    // 3. Officer
    const officer = renderLanding({
      authValue: {
        user: { id: "o1", role: "officer" },
        isAuthenticated: true,
        isLoading: false,
        logout: vi.fn(),
      },
    });
    expect(
      screen.getAllByRole("link", { name: "Officer Dashboard" })[0]
    ).toHaveAttribute("href", "/officer/dashboard");
    officer.unmount();

    // 4. Admin
    const admin = renderLanding({
      authValue: {
        user: { id: "a1", role: "admin" },
        isAuthenticated: true,
        isLoading: false,
        logout: vi.fn(),
      },
    });
    expect(
      screen.getAllByRole("link", { name: "Admin Dashboard" })[0]
    ).toHaveAttribute("href", "/admin/dashboard");
    admin.unmount();
  });

  it("hides StatsBand when below threshold and hides rating column when feedback is null", () => {
    const { rerender } = render(
      <StatsBand stats={{ visible: false }} />
    );
    expect(screen.queryByRole("heading", { name: "Platform activity" })).toBeNull();

    rerender(
      <StatsBand
        stats={{
          visible: true,
          total_complaints: 42,
          resolved_complaints: 18,
          avg_first_response_days: 1.5,
          avg_rating: null,
          rating_count: null,
        }}
      />
    );
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("18")).toBeInTheDocument();
    expect(screen.getByText("1.5 d")).toBeInTheDocument();
    expect(screen.queryByText("Citizen satisfaction")).toBeNull();

    rerender(
      <StatsBand
        stats={{
          visible: true,
          total_complaints: 42,
          resolved_complaints: 18,
          avg_first_response_days: 1.5,
          avg_rating: 4.5,
          rating_count: 12,
        }}
      />
    );
    expect(screen.getByText("4.5/5")).toBeInTheDocument();
    expect(screen.getByText("Citizen satisfaction")).toBeInTheDocument();
  });

  it("handles mobile drawer toggle, Escape close restoring focus, and route change closing", async () => {
    renderLanding();

    const menuButton = screen.getByRole("button", { name: "Open navigation menu" });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: "Mobile navigation" })).toBeInTheDocument();

    // Pressing Escape closes drawer and returns focus to toggle button
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(menuButton).toHaveAttribute("aria-expanded", "false");
    });
    expect(document.activeElement).toBe(menuButton);

    // Re-open then navigate to /login -> drawer closes automatically
    fireEvent.click(menuButton);
    const mobileMenu = screen.getByRole("region", { name: "Mobile navigation" });
    const loginLink = mobileMenu.querySelector('a[href="/login"]');
    fireEvent.click(loginLink);

    await waitFor(() => {
      expect(screen.getByText("Login View")).toBeInTheDocument();
      expect(screen.queryByRole("region", { name: "Mobile navigation" })).toBeNull();
    });
  });
});
