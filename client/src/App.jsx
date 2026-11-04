import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import FarmerDash from "./pages/FarmerDash";
import OfficerDash from "./pages/OfficerDash";
import AdminDash from "./pages/AdminDash";
import DashboardLayout from "./components/DashboardLayout";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;

  // Superadmin can access everything
  if (user.role === "super_admin")
    return <DashboardLayout>{children}</DashboardLayout>;

  // Check if user's role is in the allowed list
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
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Farmer Route */}
            <Route
              path="/farmer"
              element={
                <ProtectedRoute allowedRoles={["farmer"]}>
                  <FarmerDash />
                </ProtectedRoute>
              }
            />

            {/* Specialized Officer Routes - All map to OfficerDash for now, but we will split them soon */}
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

            {/* Admin Route */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminDash />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
            {/* <Route path="/" element={<Navigate to="/login" />} /> */}
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
