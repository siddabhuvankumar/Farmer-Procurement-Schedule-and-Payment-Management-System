import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";

import Home from "./pages/Home";
import About from "./pages/About";
import Features from "./pages/Features";
import Login from "./pages/Login";
import Register from "./pages/Register";
import FarmerDash from "./pages/FarmerDash";
import OfficerDash from "./pages/OfficerDash";
import AdminDash from "./pages/AdminDash";
import DashboardLayout from "./components/DashboardLayout";
import SuperAdminDash from "./pages/SuperAdminDash";
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" />;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-50">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/features" element={<Features />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Super Admin Route */}
            <Route
              path="/superadmin"
              element={
                <ProtectedRoute allowedRoles={["super_admin"]}>
                  <SuperAdminDash />
                </ProtectedRoute>
              }
            />

            {/* Admin Route */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminDash />
                </ProtectedRoute>
              }
            />

            {/* Farmer Route */}
            <Route
              path="/farmer"
              element={
                <ProtectedRoute allowedRoles={["farmer"]}>
                  <FarmerDash />
                </ProtectedRoute>
              }
            />

            {/* Specialized Officer Routes */}
            <Route
              path="/officer"
              element={
                <ProtectedRoute
                  allowedRoles={[
                    "procurement_officer",
                    "reporting_officer",
                    "weighing_officer",
                    "grade_officer",
                    "payment_officer",
                  ]}
                >
                  <OfficerDash />
                </ProtectedRoute>
              }
            />

            <Route path="/" element={<Navigate to="/login" />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
