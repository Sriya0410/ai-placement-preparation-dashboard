import React, { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import AdminSidebar from "../components/admin/AdminSidebar";
import AdminTopbar from "../components/admin/AdminTopbar";
import "../styles/admin-layout.css";

export default function AdminLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const getTitle = () => {
    if (location.pathname === "/admin/dashboard") return "Admin Dashboard";
    if (location.pathname === "/admin/analytics") return "Analytics Overview";
    if (location.pathname === "/admin/problems") return "Problem Management";
    if (location.pathname === "/admin/problems/create") return "Create Problem";
    if (location.pathname.startsWith("/admin/problems/edit/")) {
      return "Edit Problem";
    }
    if (location.pathname.includes("/test-cases")) {
      return "Problem Test Cases";
    }
    if (location.pathname === "/admin/interview-questions") {
      return "Interview Questions";
    }
    if (location.pathname === "/admin/interview-results") {
      return "Interview Performance";
    }
    if (location.pathname === "/admin/resumes") {
      return "Resume Reviews";
    }
    if (location.pathname === "/admin/resume-analytics") {
      return "Resume Analytics";
    }
    if (location.pathname === "/admin/aptitude") {
      return "Aptitude Management";
    }
    if (location.pathname === "/admin/skill-gap") {
      return "Skill Gap Analysis";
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
            {children || <Outlet />}
          </main>
        </div>
      </div>
    </div>
  );
}