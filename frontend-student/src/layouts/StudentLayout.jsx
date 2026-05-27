import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import StudentSidebar from "../components/student/StudentSidebar";
import StudentTopbar from "../components/student/StudentTopbar";
import "../styles/layouts/student-layout.css";

export default function StudentLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const getTitle = () => {
    const path = location.pathname;

    if (path === "/student" || path.includes("/student/dashboard")) {
      return "AI Placement Dashboard";
    }
    if (path.includes("/student/coding-practice")) {
      return "Coding Practice";
    }
    if (path.includes("/student/communication")) {
      return "Communication";
    }
    if (path.includes("/student/interview-preparation")) {
      return "Interview Preparation";
    }
    if (path.includes("/student/profile")) {
      return "Profile";
    }
    if (path.includes("/student/aptitude")) {
      return "Aptitude";
    }
    if (path.includes("/student/resume")) {
      return "Resume Builder";
    }
    if (path.includes("/student/mock-tests")) {
      return "Mock Tests";
    }
    if (path.includes("/student/analytics")) {
      return "Analytics";
    }
    if (path.includes("/student/assessment")) {
      return "Assessment";
    }
    if (path.includes("/student/problems")) {
      return "Problems";
    }
    if (path.includes("/student/skill-gap")) {
      return "Skill Gap Analysis";
    }

    return "AI Placement Dashboard";
  };

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="studentShell">
      <StudentSidebar open={sidebarOpen} onClose={closeSidebar} />

      <div className="studentShellLayout">
        <div className="studentTopbarWrap">
          <StudentTopbar title={getTitle()} onMenuClick={toggleSidebar} />
        </div>

        <main className="studentPageBody">
          <Outlet />
        </main>
      </div>
    </div>
  );
}