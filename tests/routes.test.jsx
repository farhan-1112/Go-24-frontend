import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "../src/components/auth/ProtectedRoute";
import { RoleRoute } from "../src/components/auth/RoleRoute";
import { AuthContext } from "../src/app/auth-context";

function renderRouteWithAuth(initialPath, authValue) {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/unauthorized" element={<div>Access Denied</div>} />
          <Route
            path="/citizen/dashboard"
            element={
              <ProtectedRoute>
                <RoleRoute allowedRoles={["citizen"]}>
                  <div>Citizen Protected Dashboard</div>
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/dashboard"
            element={
              <ProtectedRoute>
                <RoleRoute allowedRoles={["officer", "admin"]}>
                  <div>Officer Protected Dashboard</div>
                </RoleRoute>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe("Route Guards and Role Enforcement", () => {
  it("redirects unauthenticated user to /login", () => {
    renderRouteWithAuth("/citizen/dashboard", {
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });

    expect(screen.getByText("Login Page")).toBeInTheDocument();
  });

  it("redirects citizen attempting to access officer dashboard to /unauthorized", () => {
    renderRouteWithAuth("/officer/dashboard", {
      user: { id: "123", email: "citizen@example.com", role: "citizen" },
      isAuthenticated: true,
      isLoading: false,
    });

    expect(screen.getByText("Access Denied")).toBeInTheDocument();
  });

  it("permits officer to access officer dashboard", () => {
    renderRouteWithAuth("/officer/dashboard", {
      user: {
        id: "456",
        email: "officer@mysurucity.gov.in",
        role: "officer",
        department: "ROADS",
      },
      isAuthenticated: true,
      isLoading: false,
    });

    expect(screen.getByText("Officer Protected Dashboard")).toBeInTheDocument();
  });
});

