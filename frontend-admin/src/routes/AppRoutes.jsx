import React from "react";
import { Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";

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
  const location = useLocation();
  const token =
    localStorage.getItem("admin_token") || localStorage.getItem("token");

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  if (!token) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (!user || (user.role !== "ADMIN" && user.role !== "admin")) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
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
      {/* Public admin pages */}
      <Route path="/admin" element={<AdminLanding />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Protected admin pages */}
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

      {/* Optional shortcuts */}
      <Route
        path="/dashboard"
        element={<Navigate to="/admin/dashboard" replace />}
      />
      <Route
        path="/analytics"
        element={<Navigate to="/admin/analytics" replace />}
      />
      <Route
        path="/problems"
        element={<Navigate to="/admin/problems" replace />}
      />
      <Route
        path="/problems/create"
        element={<Navigate to="/admin/problems/create" replace />}
      />
      <Route
        path="/problems/edit/:id"
        element={<Navigate to="/admin/problems" replace />}
      />
      <Route
        path="/interview-questions"
        element={<Navigate to="/admin/interview-questions" replace />}
      />
      <Route
        path="/interview-results"
        element={<Navigate to="/admin/interview-results" replace />}
      />
      <Route
        path="/resumes"
        element={<Navigate to="/admin/resumes" replace />}
      />
      <Route
        path="/resume-analytics"
        element={<Navigate to="/admin/resume-analytics" replace />}
      />
      <Route
        path="/aptitude"
        element={<Navigate to="/admin/aptitude" replace />}
      />
      <Route
        path="/skill-gap"
        element={<Navigate to="/admin/skill-gap" replace />}
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}