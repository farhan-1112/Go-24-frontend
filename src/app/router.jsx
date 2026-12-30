import React from "react";
import { Routes, Route, Outlet, Navigate, useParams, useLocation } from "react-router-dom";
import { Header } from "../components/layout/Header";
import { Footer } from "../components/layout/Footer";
import { PublicHeader } from "../components/layout/PublicHeader";
import { PublicFooter } from "../components/layout/PublicFooter";
import { CivicAssistantWidget } from "../components/assistant/CivicAssistantWidget";
import { ProtectedRoute } from "../components/auth/ProtectedRoute";
import { RoleRoute } from "../components/auth/RoleRoute";

// Pages
import { HomePage } from "../pages/HomePage";
import { PrivacyPage } from "../pages/PrivacyPage";
import { UnauthorizedPage } from "../pages/UnauthorizedPage";
import { NotFoundPage } from "../pages/NotFoundPage";

// Auth Features
import { RegisterPage } from "../features/auth/RegisterPage";
import { VerifyEmailPage } from "../features/auth/VerifyEmailPage";
import { LoginPage } from "../features/auth/LoginPage";
import { OfficerLoginPage } from "../features/auth/OfficerLoginPage";
import { ForgotPasswordPage } from "../features/auth/ForgotPasswordPage";

// Citizen Features
import { CitizenDashboardPage } from "../features/citizen/pages/CitizenDashboardPage";
import { NewComplaintPage } from "../features/citizen/pages/NewComplaintPage";
import { CitizenTrackingPage } from "../features/citizen/pages/CitizenTrackingPage";

// Officer Features
import { OfficerDashboardPage } from "../features/officer/pages/OfficerDashboardPage";
import { OfficerComplaintDetailPage } from "../features/officer/pages/OfficerComplaintDetailPage";

// Admin Features
import { AdminDashboardPage } from "../features/admin/pages/AdminDashboardPage";
import { AdminOfficersPage } from "../features/admin/pages/AdminOfficersPage";
import { AdminDepartmentsPage } from "../features/admin/pages/AdminDepartmentsPage";
import { AdminComplaintsPage } from "../features/admin/pages/AdminComplaintsPage";
import { AdminAuditLogsPage } from "../features/admin/pages/AdminAuditLogsPage";
import { AdminSelfLearningPage } from "../features/admin/pages/AdminSelfLearningPage";
import { AdminClustersPage } from "../features/admin/pages/AdminClustersPage";
import { PriorityDashboardPage } from "../features/priority/pages/PriorityDashboardPage";

function PublicLayout() {
  const location = useLocation();
  const showAssistant = location.pathname === "/";

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 font-sans">
      <PublicHeader />
      <div className="flex-1 flex flex-col">
        <Outlet />
      </div>
      <PublicFooter />
      {showAssistant && <CivicAssistantWidget />}
    </div>
  );
}

function Layout() {
  const location = useLocation();
  const showAssistant = location.pathname.startsWith("/citizen");

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      <Header />
      <div className="flex-1 flex flex-col">
        <Outlet />
      </div>
      <Footer />
      {showAssistant && <CivicAssistantWidget />}
    </div>
  );
}

function LegacyTrackingRedirect() {
  const { trackingId } = useParams();
  return <Navigate to={`/citizen/complaints/${trackingId}`} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/officer/login" element={<OfficerLoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
      </Route>

      <Route element={<Layout />}>
        {/* Protected Citizen Routes */}
        <Route
          path="/citizen/dashboard"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["citizen"]}>
                <CitizenDashboardPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/citizen/complaints/new"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["citizen"]}>
                <NewComplaintPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/citizen/complaints/:trackingId"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["citizen"]}>
                <CitizenTrackingPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        {/* Backwards Compatibility Legacy Redirects */}
        <Route path="/dashboard" element={<Navigate to="/citizen/dashboard" replace />} />
        <Route path="/complaints/new" element={<Navigate to="/citizen/complaints/new" replace />} />
        <Route path="/complaints/:trackingId" element={<LegacyTrackingRedirect />} />

        {/* Protected Officer / Admin Routes */}
        <Route
          path="/officer/dashboard"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["officer", "admin"]}>
                <OfficerDashboardPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/officer/priority"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["officer", "admin"]}>
                <PriorityDashboardPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/officer/complaints/:trackingId"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["officer", "admin"]}>
                <OfficerComplaintDetailPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        {/* Protected Admin Routes */}
        <Route
          path="/admin"
          element={<Navigate to="/admin/dashboard" replace />}
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["admin"]}>
                <AdminDashboardPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/officers"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["admin"]}>
                <AdminOfficersPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/departments"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["admin"]}>
                <AdminDepartmentsPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/complaints"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["admin"]}>
                <AdminComplaintsPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/audit"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["admin"]}>
                <AdminAuditLogsPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/ai-learning"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["admin"]}>
                <AdminSelfLearningPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/clusters"
          element={
            <ProtectedRoute>
              <RoleRoute allowedRoles={["admin", "officer"]}>
                <AdminClustersPage />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

      </Route>

      {/* Fallback 404 Route */}
      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
