import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, it, expect, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import i18n from "../src/i18n/i18n";
import { Footer } from "../src/components/layout/Footer";
import { PublicFooter } from "../src/components/layout/PublicFooter";

describe("Footer & PublicFooter", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  it("renders Footer without Track Status while preserving Privacy Policy, Officer Login, and helpline", () => {
    render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <Footer />
        </MemoryRouter>
      </I18nextProvider>
    );

    expect(screen.queryByRole("link", { name: /Track Status/i })).toBeNull();
    expect(screen.queryByText(/Track Status/i)).toBeNull();

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "Officer Login" })).toHaveAttribute("href", "/officer/login");
    expect(screen.getByRole("link", { name: "1800-425-5000" })).toHaveAttribute("href", "tel:18004255000");
  });

  it("renders PublicFooter cleanly without Track Status and preserves verified landing links", () => {
    render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <PublicFooter />
        </MemoryRouter>
      </I18nextProvider>
    );

    expect(screen.queryByRole("link", { name: /Track Status/i })).toBeNull();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "Officer Login" })).toHaveAttribute("href", "/officer/login");
  });
});
