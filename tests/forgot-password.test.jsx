import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { ForgotPasswordPage } from "../src/features/auth/ForgotPasswordPage";
import * as authApi from "../src/api/auth";

vi.mock("../src/api/auth", () => ({
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}));

describe("Forgot Password Two-Stage Flow", () => {
  it("starts at Stage 1 asking for email, then moves to Stage 2 after sending OTP", async () => {
    authApi.requestPasswordReset.mockResolvedValueOnce({ status: "ok" });

    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>
    );

    // Stage 1 checks
    expect(
      screen.getByRole("heading", { name: /Forgot Password|ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ/i })
    ).toBeInTheDocument();
    const emailInput = screen.getByLabelText(/Email Address|ಇಮೇಲ್ ವಿಳಾಸ/i);
    const sendOtpButton = screen.getByRole("button", {
      name: /Send OTP Code|OTP ಕೋಡ್ ಕಳುಹಿಸಿ/i,
    });

    fireEvent.change(emailInput, { target: { value: "citizen@example.com" } });
    fireEvent.click(sendOtpButton);

    // Stage 2 checks
    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: /Reset Your Password|ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸಿ/i,
        })
      ).toBeInTheDocument();
    });

    expect(
      screen.getByLabelText(/6-Digit OTP Code|6-ಅಂಕಿಯ OTP ಕೋಡ್/i)
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/New Password|ಹೊಸ ಪಾಸ್‌ವರ್ಡ್/i)
    ).toBeInTheDocument();

    authApi.resetPassword.mockResolvedValueOnce({ message: "Password reset successfully" });
    fireEvent.change(screen.getByLabelText(/6-Digit OTP Code|6-ಅಂಕಿಯ OTP ಕೋಡ್/i), {
      target: { value: "123456" },
    });
    fireEvent.change(screen.getByLabelText(/New Password|ಹೊಸ ಪಾಸ್‌ವರ್ಡ್/i), {
      target: { value: "StrongPass@123" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Update Password|ಪಾಸ್‌ವರ್ಡ್ ಅಪ್‌ಡೇಟ್ ಮಾಡಿ/i })
    );

    await waitFor(() => {
      expect(authApi.resetPassword).toHaveBeenCalledWith({
        email: "citizen@example.com",
        otp: "123456",
        new_password: "StrongPass@123",
      });
    });
  });
});

