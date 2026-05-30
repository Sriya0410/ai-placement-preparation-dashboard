export default function AppRoutes() {
  return (
    <Routes>
      {/* Landing pages */}
      <Route path="/" element={<AdminLanding />} />
      <Route path="/admin" element={<AdminLanding />} />

      {/* Login pages */}
      <Route path="/login" element={<AdminLogin />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      <Route path="/admin" element={<AdminProtectedRoute />}>
        <Route index element={<Navigate to="/admin/dashboard" replace />} />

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

      {/* Unknown route should go to landing page */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}