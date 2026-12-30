import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import * as authApi from "../src/api/auth";
import {
  VerifyEmailPage,
  resetVerificationCacheForTests,
} from "../src/features/auth/VerifyEmailPage";

describe("VerifyEmailPage", () => {
  beforeEach(() => {
    resetVerificationCacheForTests();
    vi.restoreAllMocks();
  });

  it("calls verifyEmail only once under React.StrictMode and renders success", async () => {
    const verifySpy = vi
      .spyOn(authApi, "verifyEmail")
      .mockResolvedValue({ message: "Email verified successfully" });

    render(
      <React.StrictMode>
        <MemoryRouter initialEntries={["/verify-email?token=valid_test_token_123456"]}>
          <VerifyEmailPage />
        </MemoryRouter>
      </React.StrictMode>
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Email Verified Successfully!/i })
      ).toBeInTheDocument();
    });

    expect(verifySpy).toHaveBeenCalledTimes(1);
    expect(verifySpy).toHaveBeenCalledWith("valid_test_token_123456");
  });

  it("renders error state when token query param is missing", async () => {
    const verifySpy = vi.spyOn(authApi, "verifyEmail");

    render(
      <MemoryRouter initialEntries={["/verify-email"]}>
        <VerifyEmailPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Verification Failed/i })
      ).toBeInTheDocument();
    });

    expect(verifySpy).not.toHaveBeenCalled();
    expect(screen.getByText(/This link or OTP is invalid\./i)).toBeInTheDocument();
  });

  it("maps backend INVALID_TOKEN error to localized TOKEN_INVALID message", async () => {
    vi.spyOn(authApi, "verifyEmail").mockRejectedValue({
      code: "INVALID_TOKEN",
      message: "Verification token is invalid or has already been used",
    });

    render(
      <MemoryRouter initialEntries={["/verify-email?token=expired_token_123456"]}>
        <VerifyEmailPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Verification Failed/i })
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/This link or OTP is invalid\./i)).toBeInTheDocument();
  });
});
