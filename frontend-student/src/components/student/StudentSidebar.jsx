import { NavLink, useNavigate } from "react-router-dom";
import "../../styles/layouts/student-layout.css";

export default function StudentSidebar({ open, onClose }) {
  const navigate = useNavigate();

  const handleClose = () => {
    if (onClose) onClose();
  };

  const doLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("admin_token");

    handleClose();
    navigate("/", { replace: true });
  };

  const navClass = ({ isActive }) => `navItem ${isActive ? "active" : ""}`;

  return (
    <>
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebarHeader">
          <div className="sidebarBrand">
            <div className="brandDot" />
            <span>Student Panel</span>
          </div>

          <button
            type="button"
            className="closeBtn"
            onClick={handleClose}
            aria-label="Close menu"
          >
            ✕
          </button>
        </div>

        <nav className="sidebarNav">
          <div className="sidebarMenuGroup">
            <div className="navSectionLabel">Overview</div>

            <NavLink
              to="/student/dashboard"
              className={navClass}
              onClick={handleClose}
            >
              Dashboard
            </NavLink>

            <NavLink
              to="/student/analytics"
              className={navClass}
              onClick={handleClose}
            >
              Analytics
            </NavLink>

            <NavLink
              to="/student/profile"
              className={navClass}
              onClick={handleClose}
            >
              Profile
            </NavLink>
          </div>

          <div className="navDivider" />

          <div className="sidebarMenuGroup">
            <div className="navSectionLabel">Preparation</div>

            <NavLink
              to="/student/assessment"
              className={navClass}
              onClick={handleClose}
            >
              Assessment
            </NavLink>

            <NavLink
              to="/student/coding-practice"
              className={navClass}
              onClick={handleClose}
            >
              Coding Practice
            </NavLink>

            <NavLink
              to="/student/communication"
              className={navClass}
              onClick={handleClose}
            >
              Communication
            </NavLink>

            <NavLink
              to="/student/interview-preparation"
              className={navClass}
              onClick={handleClose}
            >
              Interview Preparation
            </NavLink>

            <NavLink
              to="/student/aptitude"
              className={navClass}
              onClick={handleClose}
            >
              Aptitude
            </NavLink>
          </div>

          <div className="navDivider" />

          <div className="sidebarMenuGroup">
            <div className="navSectionLabel">Insights</div>

            <NavLink
              to="/student/skill-gap"
              className={navClass}
              onClick={handleClose}
            >
              Skill Gap
            </NavLink>

            <NavLink
              to="/student/resume-score"
              className={navClass}
              onClick={handleClose}
            >
              Resume Score
            </NavLink>
          </div>

          <div className="navDivider" />

          <div className="sidebarMenuGroup">
            <div className="navSectionLabel">Resume</div>

            <NavLink
              to="/student/resume"
              className={navClass}
              onClick={handleClose}
            >
              Resume Builder
            </NavLink>
          </div>

          <div className="navDivider" />

          <div className="sidebarMenuGroup">
            <div className="navSectionLabel">Account</div>

            <button
              type="button"
              className="sidebarLogout"
              onClick={doLogout}
            >
              Logout
            </button>
          </div>
        </nav>
      </aside>

      <div
        className={`backdrop ${open ? "show" : ""}`}
        onClick={handleClose}
      />
    </>
  );
}