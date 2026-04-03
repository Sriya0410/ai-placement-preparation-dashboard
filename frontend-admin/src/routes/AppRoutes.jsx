import React from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";

import AdminLanding from "../pages/AdminLanding";
import AdminLogin from "../pages/AdminLogin";
import AdminDashboard from "../pages/AdminDashboard";
import AdminAnalytics from "../pages/AdminAnalytics";

import AdminProblems from "../pages/AdminProblems";
import AdminProblemCreate from "../pages/AdminProblemCreate";
import AdminEditProblem from "../pages/AdminEditProblem";
import AdminProblemTestCases from "../pages/AdminProblemTestCases";

import AdminInterviewQuestions from "../pages/AdminInterviewQuestions";
import AdminInterviewResults from "../pages/AdminInterviewResults";

import AdminResumes from "../pages/AdminResumes";
import AdminResumeAnalytics from "../pages/AdminResumeAnalytics";

import AdminAptitude from "../pages/AdminAptitude";
import AdminSkillGap from "../pages/AdminSkillGap";

import AdminLayout from "../layouts/AdminLayout";

function AdminProtectedRoute() {
  const token =
    localStorage.getItem("admin_token") || localStorage.getItem("token");

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!user || (user.role !== "ADMIN" && user.role !== "admin")) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/admin" element={<AdminLanding />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      <Route path="/admin" element={<AdminProtectedRoute />}>
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="analytics" element={<AdminAnalytics />} />

        <Route path="problems" element={<AdminProblems />} />
        <Route path="problems/create" element={<AdminProblemCreate />} />
        <Route path="problems/edit/:id" element={<AdminEditProblem />} />
        <Route
          path="problems/:id/test-cases"
          element={<AdminProblemTestCases />}
        />

        <Route
          path="interview-questions"
          element={<AdminInterviewQuestions />}
        />
        <Route
          path="interview-results"
          element={<AdminInterviewResults />}
        />

        <Route path="resumes" element={<AdminResumes />} />
        <Route
          path="resume-analytics"
          element={<AdminResumeAnalytics />}
        />

        <Route path="aptitude" element={<AdminAptitude />} />
        <Route path="skill-gap" element={<AdminSkillGap />} />
      </Route>

      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}