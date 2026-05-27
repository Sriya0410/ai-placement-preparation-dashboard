import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Landing from "../pages/public/Landing";
import Login from "../pages/public/Login";
import Register from "../pages/public/Register";

import StudentLayout from "../layouts/StudentLayout";
import ProtectedRoute from "../components/common/ProtectedRoute";

import Dashboard from "../pages/student/Dashboard";
import Analytics from "../pages/student/Analytics";
import Assessment from "../pages/student/Assessment";
import CodingPractice from "../pages/student/CodingPractice";
import CommunicationPractice from "../pages/student/CommunicationPractice";
import InterviewPreparation from "../pages/student/InterviewPreparation";
import Problems from "../pages/student/Problems";
import SolveProblem from "../pages/student/SolveProblem";
import SubmissionDetails from "../pages/student/SubmissionDetails";
import ResumeBuilder from "../pages/student/ResumeBuilder";
import ResumeScore from "../pages/student/ResumeScore";

import AptitudeHome from "../pages/student/AptitudeHome";
import AptitudeTest from "../pages/student/AptitudeTest";
import AptitudeResult from "../pages/student/AptitudeResult";
import AptitudeHistory from "../pages/student/AptitudeHistory";
import SkillGap from "../pages/student/SkillGap";

import ProfileLayout from "../pages/student/ProfileLayout";
import ProfileOverview from "../pages/student/ProfileOverview";
import ProfileEdit from "../pages/student/ProfileEdit";
import ChangePassword from "../pages/student/ChangePassword";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public pages */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected student pages */}
        <Route element={<ProtectedRoute />}>
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />

            <Route path="dashboard" element={<Dashboard />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="assessment" element={<Assessment />} />
            <Route path="coding-practice" element={<CodingPractice />} />

            <Route path="problems" element={<Problems />} />
            <Route path="problems/:id" element={<SolveProblem />} />
            <Route
              path="submission/:submissionId"
              element={<SubmissionDetails />}
            />

            <Route path="communication" element={<CommunicationPractice />} />
            <Route
              path="interview-preparation"
              element={<InterviewPreparation />}
            />

            <Route path="resume" element={<ResumeBuilder />} />
            <Route path="resume-score" element={<ResumeScore />} />

            <Route path="profile" element={<ProfileLayout />}>
              <Route index element={<ProfileOverview />} />
              <Route path="edit" element={<ProfileEdit />} />
              <Route path="password" element={<ChangePassword />} />
            </Route>

            <Route path="aptitude" element={<AptitudeHome />} />
            <Route path="aptitude/test/:testId" element={<AptitudeTest />} />
            <Route
              path="aptitude/result/:testId"
              element={<AptitudeResult />}
            />
            <Route path="aptitude/history" element={<AptitudeHistory />} />

            <Route path="skill-gap" element={<SkillGap />} />
          </Route>
        </Route>

        {/* Optional short aliases */}
        <Route
          path="/dashboard"
          element={<Navigate to="/student/dashboard" replace />}
        />
        <Route
          path="/analytics"
          element={<Navigate to="/student/analytics" replace />}
        />
        <Route
          path="/assessment"
          element={<Navigate to="/student/assessment" replace />}
        />
        <Route
          path="/coding-practice"
          element={<Navigate to="/student/coding-practice" replace />}
        />
        <Route
          path="/problems"
          element={<Navigate to="/student/problems" replace />}
        />
        <Route
          path="/problems/:id"
          element={<Navigate to="/student/problems" replace />}
        />
        <Route
          path="/submission/:submissionId"
          element={<Navigate to="/student/problems" replace />}
        />
        <Route
          path="/communication"
          element={<Navigate to="/student/communication" replace />}
        />
        <Route
          path="/interview-preparation"
          element={<Navigate to="/student/interview-preparation" replace />}
        />
        <Route
          path="/resume"
          element={<Navigate to="/student/resume" replace />}
        />
        <Route
          path="/resume-score"
          element={<Navigate to="/student/resume-score" replace />}
        />
        <Route
          path="/profile"
          element={<Navigate to="/student/profile" replace />}
        />
        <Route
          path="/profile/edit"
          element={<Navigate to="/student/profile/edit" replace />}
        />
        <Route
          path="/profile/password"
          element={<Navigate to="/student/profile/password" replace />}
        />
        <Route
          path="/aptitude"
          element={<Navigate to="/student/aptitude" replace />}
        />
        <Route
          path="/aptitude/test/:testId"
          element={<Navigate to="/student/aptitude" replace />}
        />
        <Route
          path="/aptitude/result/:testId"
          element={<Navigate to="/student/aptitude" replace />}
        />
        <Route
          path="/aptitude/history"
          element={<Navigate to="/student/aptitude/history" replace />}
        />
        <Route
          path="/skill-gap"
          element={<Navigate to="/student/skill-gap" replace />}
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}