import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import i18n from "../src/i18n/i18n";
import { AuthContext } from "../src/app/auth-context";
import { Header } from "../src/components/layout/Header";

function renderHeader({
  initialPath = "/citizen/dashboard",
  isAuthenticated = false,
  user = null,
  logout = vi.fn(),
} = {}) {
  return render(
    <I18nextProvider i18n={i18n}>
      <AuthContext.Provider value={{ isAuthenticated, user, logout, isLoading: false }}>
        <MemoryRouter initialEntries={[initialPath]}>
          <Header />
        </MemoryRouter>
      </AuthContext.Provider>
    </I18nextProvider>
  );
}

describe("Authenticated Header Navigation Bar", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  it("renders Citizen navigation pills, Report Issue CTA, user identity chip, and marks active route", () => {
    renderHeader({
      initialPath: "/citizen/dashboard",
      isAuthenticated: true,
      user: { name: "Farhan Pasha", role: "citizen" },
    });

    expect(screen.getByText("MYSURU MCC")).toBeInTheDocument();
    expect(screen.getByText("Farhan Pasha")).toBeInTheDocument();
    expect(screen.getByText("Citizen")).toBeInTheDocument();

    const dashboardLink = screen.getByRole("link", { name: "Dashboard" });
    expect(dashboardLink).toHaveAttribute("href", "/citizen/dashboard");
    expect(dashboardLink).toHaveAttribute("aria-current", "page");

    const reportLink = screen.getByRole("link", { name: "Report Issue" });
    expect(reportLink).toHaveAttribute("href", "/citizen/complaints/new");
    expect(reportLink).not.toHaveAttribute("aria-current");
  });

  it("highlights Officer Dashboard link on complaint detail routes and shows Officer role badge", () => {
    renderHeader({
      initialPath: "/officer/complaints/GO24-MYS-X73VQ3",
      isAuthenticated: true,
      user: { name: "Officer Rajesh", role: "officer" },
    });

    expect(screen.getByText("Officer Rajesh")).toBeInTheDocument();
    expect(screen.getByText("Officer")).toBeInTheDocument();

    const dashboardLink = screen.getByRole("link", { name: "Dashboard" });
    expect(dashboardLink).toHaveAttribute("href", "/officer/dashboard");
    expect(dashboardLink).toHaveAttribute("aria-current", "page");
  });

  it("renders Admin Command Center and Grievance Console links for admin role", () => {
    renderHeader({
      initialPath: "/admin/dashboard",
      isAuthenticated: true,
      user: { name: "MCC Admin", role: "admin" },
    });

    const commandLink = screen.getByRole("link", { name: "Command Center" });
    expect(commandLink).toHaveAttribute("href", "/admin/dashboard");
    expect(commandLink).toHaveAttribute("aria-current", "page");

    const officerLink = screen.getByRole("link", { name: "Grievance Console" });
    expect(officerLink).toHaveAttribute("href", "/officer/dashboard");
  });

  it("renders Login and Register actions when unauthenticated and toggles mobile drawer", () => {
    renderHeader({
      initialPath: "/login",
      isAuthenticated: false,
      user: null,
    });

    expect(screen.getByRole("link", { name: "Citizen Login" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Officer Login" })).toHaveAttribute("href", "/officer/login");
    expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute("href", "/register");

    const toggle = screen.getByRole("button", { name: "Open navigation menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
  });
});
