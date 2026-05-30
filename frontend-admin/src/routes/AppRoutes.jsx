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
import AdminCodeSubmissions from "../pages/AdminCodeSubmissions";
import AdminCodeSubmissionView from "../pages/AdminCodeSubmissionView";

import AdminInterviewQuestions from "../pages/AdminInterviewQuestions";
import AdminInterviewResults from "../pages/AdminInterviewResults";
import AdminCommunicationSubmissions from "../pages/AdminCommunicationSubmissions";
import AdminMockInterviewSubmissions from "../pages/AdminMockInterviewSubmissions";

import AdminResumes from "../pages/AdminResumes";
import AdminResumeAnalytics from "../pages/AdminResumeAnalytics";
import AdminResumeView from "../pages/AdminResumeView";

import AdminAptitude from "../pages/AdminAptitude";
import AdminAptitudeSubmissions from "../pages/AdminAptitudeSubmissions";
import AdminAptitudeSubmissionView from "../pages/AdminAptitudeSubmissionView";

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

  const role = String(user?.role || "").toLowerCase();

  if (!token) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (!user || role !== "admin") {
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
      {/* Landing page should open first */}
      <Route path="/" element={<AdminLanding />} />
      <Route path="/admin" element={<AdminLanding />} />

      {/* Login routes */}
      <Route path="/login" element={<Navigate to="/admin/login" replace />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Protected admin routes */}
      <Route path="/admin" element={<AdminProtectedRoute />}>
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="skill-gap" element={<AdminSkillGap />} />

        <Route path="problems" element={<AdminProblems />} />
        <Route path="problems/create" element={<AdminProblemCreate />} />
        <Route path="problems/edit/:id" element={<AdminEditProblem />} />
        <Route
          path="problems/:id/test-cases"
          element={<AdminProblemTestCases />}
        />

        <Route path="code-submissions" element={<AdminCodeSubmissions />} />
        <Route
          path="code-submissions/:id"
          element={<AdminCodeSubmissionView />}
        />

        <Route
          path="interview-questions"
          element={<AdminInterviewQuestions />}
        />

        <Route path="interview-results" element={<AdminInterviewResults />} />

        <Route
          path="communication-submissions"
          element={<AdminCommunicationSubmissions />}
        />

        <Route
          path="mock-submissions"
          element={<AdminMockInterviewSubmissions />}
        />

        <Route path="resumes" element={<AdminResumes />} />
        <Route path="resume/:id" element={<AdminResumeView />} />
        <Route path="resumes/:id" element={<AdminResumeView />} />
        <Route path="resume-analytics" element={<AdminResumeAnalytics />} />

        <Route path="aptitude" element={<AdminAptitude />} />
        <Route
          path="aptitude-submissions"
          element={<AdminAptitudeSubmissions />}
        />
        <Route
          path="aptitude-submissions/:id"
          element={<AdminAptitudeSubmissionView />}
        />
      </Route>

      {/* Old direct routes redirect to admin protected routes */}
      <Route
        path="/dashboard"
        element={<Navigate to="/admin/dashboard" replace />}
      />

      <Route
        path="/analytics"
        element={<Navigate to="/admin/analytics" replace />}
      />

      <Route
        path="/skill-gap"
        element={<Navigate to="/admin/skill-gap" replace />}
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
        path="/code-submissions"
        element={<Navigate to="/admin/code-submissions" replace />}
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
        path="/communication-submissions"
        element={<Navigate to="/admin/communication-submissions" replace />}
      />

      <Route
        path="/mock-submissions"
        element={<Navigate to="/admin/mock-submissions" replace />}
      />

      <Route
        path="/resumes"
        element={<Navigate to="/admin/resumes" replace />}
      />

      <Route path="/resume/:id" element={<NavigateToAdminResume />} />

      <Route
        path="/resume-analytics"
        element={<Navigate to="/admin/resume-analytics" replace />}
      />

      <Route
        path="/aptitude"
        element={<Navigate to="/admin/aptitude" replace />}
      />

      <Route
        path="/aptitude-submissions"
        element={<Navigate to="/admin/aptitude-submissions" replace />}
      />

      {/* Unknown routes go to landing page */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function NavigateToAdminResume() {
  const location = useLocation();
  const resumeId = location.pathname.split("/").filter(Boolean).pop();

  return <Navigate to={`/admin/resume/${resumeId}`} replace />;
}