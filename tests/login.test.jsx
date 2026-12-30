import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { LoginPage } from "../src/features/auth/LoginPage";
import { OfficerLoginPage } from "../src/features/auth/OfficerLoginPage";
import { AuthContext } from "../src/app/auth-context";

function renderWithProviders(ui, { authValue = {} } = {}) {
  const defaultAuth = {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    loginUser: vi.fn(),
    logout: vi.fn(),
    ...authValue,
  };

  return render(
    <AuthContext.Provider value={defaultAuth}>
      <MemoryRouter>{ui}</MemoryRouter>
    </AuthContext.Provider>
  );
}

describe("Login Screens", () => {
  it("renders citizen login screen with required inputs and submit button", () => {
    renderWithProviders(<LoginPage />);

    expect(
      screen.getByRole("heading", { name: /Citizen Sign In|ನಾಗರಿಕ ಲಾಗಿನ್/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address|ಇಮೇಲ್ ವಿಳಾಸ/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password|ಪಾಸ್‌ವರ್ಡ್/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Sign In|ಲಾಗಿನ್ ಮಾಡಿ/i })
    ).toBeInTheDocument();
  });

  it("renders municipal officer login screen with municipal badge", () => {
    renderWithProviders(<OfficerLoginPage />);

    expect(
      screen.getByRole("heading", {
        name: /Municipal Officer Sign In|ಮಹಾನಗರ ಪಾಲಿಕೆ ಅಧಿಕಾರಿಗಳ ಪ್ರವೇಶ/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Mysuru City Corporation")
    ).toBeInTheDocument();
  });

  it("blocks login when Human Verification is unchecked and allows login once checked", async () => {
    const loginUser = vi.fn().mockResolvedValue({});
    renderWithProviders(<LoginPage />, { authValue: { loginUser } });

    fireEvent.change(screen.getByLabelText(/Email Address|ಇಮೇಲ್ ವಿಳಾಸ/i), {
      target: { value: "citizen@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Password|ಪಾಸ್‌ವರ್ಡ್/i), {
      target: { value: "Pass@1234" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In|ಲಾಗಿನ್ ಮಾಡಿ/i }));

    expect(
      await screen.findByText(/complete the human verification/i)
    ).toBeInTheDocument();
    expect(loginUser).not.toHaveBeenCalled();

    fireEvent.click(screen.getByLabelText(/Human Verification|ಮಾನವ ಪರಿಶೀಲನೆ/i));
    fireEvent.click(screen.getByRole("button", { name: /Sign In|ಲಾಗಿನ್ ಮಾಡಿ/i }));

    await waitFor(() => {
      expect(loginUser).toHaveBeenCalledWith(
        expect.objectContaining({
          email: "citizen@example.com",
          captcha_token: "dev_mock_captcha_token",
        })
      );
    });
  });
});
