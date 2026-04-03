import React, { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import AdminSidebar from "../components/admin/AdminSidebar";
import AdminTopbar from "../components/admin/AdminTopbar";
import "../styles/admin-layout.css";

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const token =
    localStorage.getItem("admin_token") || localStorage.getItem("token");

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  if (!token) return <Navigate to="/admin/login" replace />;
  if (!user || (user.role !== "ADMIN" && user.role !== "admin")) {
    return <Navigate to="/admin/login" replace />;
  }

  const getTitle = () => {
    if (location.pathname === "/admin/dashboard") return "Admin Dashboard";
    if (location.pathname === "/admin/problems") return "Problem Management";
    if (location.pathname === "/admin/problems/create") return "Create Problem";
    if (location.pathname.startsWith("/admin/problems/edit/")) {
      return "Edit Problem";
    }
    if (location.pathname.includes("/test-cases")) {
      return "Problem Test Cases";
    }
    return "AI Placement Admin Dashboard";
  };

  return (
    <div className="adminShell">
      <div className="adminShellLayout">
        <AdminSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="adminTopbarWrap">
          <AdminTopbar
            title={getTitle()}
            onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          />
        </div>

        <div className="adminPageBody">
          <main className="adminContentWrap">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}