import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthContext } from "../src/app/auth-context";
import { ToastProvider } from "../src/components/ui/Toast";
import { AdminDashboardPage } from "../src/features/admin/pages/AdminDashboardPage";
import { AdminOfficersPage } from "../src/features/admin/pages/AdminOfficersPage";
import { AdminDepartmentsPage } from "../src/features/admin/pages/AdminDepartmentsPage";
import { AdminComplaintsPage } from "../src/features/admin/pages/AdminComplaintsPage";
import { AdminAuditLogsPage } from "../src/features/admin/pages/AdminAuditLogsPage";
import { adminApi } from "../src/api/adminApi";

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
}

function renderWithProviders(ui, { authValue = {}, initialPath = "/" } = {}) {
  const queryClient = createTestQueryClient();
  const defaultAuth = {
    user: {
      id: "admin_123",
      full_name: "MCC Admin",
      role: "admin",
      department: "MCC_HQ",
    },
    isAuthenticated: true,
    isLoading: false,
    ...authValue,
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={defaultAuth}>
        <ToastProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            {ui}
          </MemoryRouter>
        </ToastProvider>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe("Admin Portal Feature Tests", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Admin Dashboard with metrics and unassigned queue alert", async () => {
    vi.spyOn(adminApi, "getStats").mockResolvedValue({
      total_complaints: 120,
      unassigned_complaints: 5,
      active_officers: 14,
      avg_resolution_hours: 36.5,
      status_counts: { submitted: 20, in_progress: 30, resolved: 70 },
      department_breakdown: { ROADS: 50, SOLID_WASTE: 70 },
    });

    renderWithProviders(<AdminDashboardPage />);

    expect(screen.getByText("MCC Operations Command Center")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("120")).toBeInTheDocument();
      expect(screen.getByText("5")).toBeInTheDocument();
      expect(screen.getByText("14")).toBeInTheDocument();
    });
  });

  it("renders Officers Directory and lists officers", async () => {
    vi.spyOn(adminApi, "listOfficers").mockResolvedValue({
      items: [
        {
          id: "off_1",
          email: "officer1@mysurucity.gov.in",
          name: "Suresh Gowda",
          phone: "9876543210",
          department_id: "ROADS",
          role: "officer",
          status: "active",
          created_at: "2026-11-01T10:00:00Z",
        },
      ],
      total: 1,
    });
    vi.spyOn(adminApi, "listDepartments").mockResolvedValue([
      { code: "ROADS", name: "Roads & Infrastructure", email: "roads@mysuru.gov.in", active: true },
    ]);

    renderWithProviders(<AdminOfficersPage />);

    expect(screen.getByText("Municipal Officers Directory")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("Suresh Gowda")).toBeInTheDocument();
      expect(screen.getByText("officer1@mysurucity.gov.in")).toBeInTheDocument();
    });
  });

  it("renders Departments Configuration page", async () => {
    vi.spyOn(adminApi, "listDepartments").mockResolvedValue([
      {
        code: "ROADS",
        name: "Roads & Infrastructure",
        email: "roads@mysuru.gov.in",
        active: true,
      },
    ]);

    renderWithProviders(<AdminDepartmentsPage />);

    expect(screen.getByText("Municipal Departments Configuration")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("Roads & Infrastructure")).toBeInTheDocument();
      expect(screen.getByText("roads@mysuru.gov.in")).toBeInTheDocument();
    });
  });

  it("renders Admin Complaints page with unassigned and all complaints tabs", async () => {
    vi.spyOn(adminApi, "listComplaints").mockResolvedValue({
      items: [
        {
          id: "673752e3e56c8d2345678901",
          tracking_id: "GO24-MYS-UN0001",
          category: "other",
          department_code: null,
          locality: "KRS Road",
          pincode: "570020",
          status: "submitted",
          created_at: "2026-11-18T08:00:00Z",
        },
      ],
      total: 1,
      page: 1,
      page_size: 20,
    });
    vi.spyOn(adminApi, "listDepartments").mockResolvedValue([
      { code: "ROADS", name: "Roads & Infrastructure", email: "roads@mysuru.gov.in", active: true },
    ]);

    renderWithProviders(<AdminComplaintsPage />);

    expect(screen.getByText("City-wide Grievance Inventory")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("GO24-MYS-UN0001")).toBeInTheDocument();
      expect(screen.getByText("KRS Road")).toBeInTheDocument();
    });
  });

  it("renders Security Audit Logs page", async () => {
    vi.spyOn(adminApi, "listAuditLogs").mockResolvedValue({
      items: [
        {
          id: "log_1",
          created_at: "2026-11-18T09:00:00Z",
          actor_email: "admin@mysurucity.gov.in",
          actor_role: "admin",
          action: "officer_status_update",
          target_type: "officer",
          target_id: "off_1",
          details: { is_active: false },
        },
      ],
      total: 1,
    });

    renderWithProviders(<AdminAuditLogsPage />);

    expect(screen.getByText("Security & Administrative Audit Trail")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("officer_status_update")).toBeInTheDocument();
      expect(screen.getByText("admin@mysurucity.gov.in")).toBeInTheDocument();
    });
  });
});
