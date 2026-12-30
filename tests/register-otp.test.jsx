import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import * as authApi from "../src/api/auth";
import { RegisterPage } from "../src/features/auth/RegisterPage";

describe("RegisterPage Signup OTP Verification", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows 6-digit OTP verification after signup and verifies citizen email", async () => {
    vi.spyOn(authApi, "registerCitizen").mockResolvedValue({
      message: "Verification email sent",
    });
    const verifyOtpSpy = vi
      .spyOn(authApi, "verifySignupOtp")
      .mockResolvedValue({ message: "Email verified successfully" });

    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Full Name|ಪೂರ್ಣ ಹೆಸರು/i), {
      target: { value: "Mysuru Citizen" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address|ಇಮೇಲ್ ವಿಳಾಸ/i), {
      target: { value: "citizen.otp@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^Password|ಪಾಸ್‌ವರ್ಡ್/i), {
      target: { value: "StrongPass@123" },
    });
    fireEvent.change(screen.getByLabelText(/Street Address \/ Landmark|ವಿಳಾಸ/i), {
      target: { value: "Kuvempunagar, Mysuru" },
    });
    fireEvent.change(screen.getByLabelText(/Pincode|ಪಿನ್‌ಕೋಡ್/i), {
      target: { value: "570023" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.submit(document.querySelector("form"));

    await waitFor(() => {
      expect(authApi.registerCitizen).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(
        screen.getByLabelText(/6-Digit OTP Code|6-ಅಂಕಿಯ OTP ಕೋಡ್/i)
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/6-Digit OTP Code|6-ಅಂಕಿಯ OTP ಕೋಡ್/i), {
      target: { value: "654321" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Verify OTP|OTP ಪರಿಶೀಲಿಸಿ/i })
    );

    await waitFor(() => {
      expect(verifyOtpSpy).toHaveBeenCalledWith({
        email: "citizen.otp@example.com",
        otp: "654321",
      });
    });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Email Verified Successfully!/i })
      ).toBeInTheDocument();
    });
  });
});
