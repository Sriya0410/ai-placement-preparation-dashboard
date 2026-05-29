import { NavLink, useNavigate } from "react-router-dom";
import "../../styles/admin-layout.css";

export default function AdminSidebar({ open, onClose }) {
  const navigate = useNavigate();

  const handleClose = () => {
    if (onClose) onClose();
  };

  const doLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("admin_token");
    localStorage.removeItem("token");

    handleClose();
    navigate("/admin", { replace: true });
  };

  const navClass = ({ isActive }) =>
    `adminNavItem ${isActive ? "active" : ""}`;

  return (
    <>
      <aside className={`adminSidebar ${open ? "open" : ""}`}>
        <div className="adminSidebarHeader">
          <div className="adminSidebarBrand">
            <div className="adminBrandDot" />
            <span>Admin Panel</span>
          </div>

          <button
            type="button"
            className="adminCloseBtn"
            onClick={handleClose}
            aria-label="Close menu"
          >
            ✕
          </button>
        </div>

        <nav className="adminSidebarNav">
          <div className="adminNavSectionLabel">Overview</div>

          <NavLink
            to="/admin/dashboard"
            end
            className={navClass}
            onClick={handleClose}
          >
            Dashboard
          </NavLink>

          <NavLink
            to="/admin/analytics"
            className={navClass}
            onClick={handleClose}
          >
            Overall Analytics
          </NavLink>

          <NavLink
            to="/admin/skill-gap"
            className={navClass}
            onClick={handleClose}
          >
            Skill Gap Analytics
          </NavLink>

          <div className="adminNavDivider" />
          <div className="adminNavSectionLabel">Coding</div>

          <NavLink
            to="/admin/problems"
            className={navClass}
            onClick={handleClose}
          >
            Coding Problems
          </NavLink>

          <NavLink
            to="/admin/code-submissions"
            className={navClass}
            onClick={handleClose}
          >
            Code Submissions
          </NavLink>

          <div className="adminNavDivider" />
          <div className="adminNavSectionLabel">Interview</div>

          <NavLink
            to="/admin/interview-questions"
            className={navClass}
            onClick={handleClose}
          >
            Interview Questions
          </NavLink>

          <NavLink
            to="/admin/communication-submissions"
            className={navClass}
            onClick={handleClose}
          >
            Communication Submissions
          </NavLink>

          <NavLink
            to="/admin/mock-submissions"
            className={navClass}
            onClick={handleClose}
          >
            Mock Interview Submissions
          </NavLink>

          <div className="adminNavDivider" />
          <div className="adminNavSectionLabel">Resume</div>

          <NavLink
            to="/admin/resumes"
            className={navClass}
            onClick={handleClose}
          >
            Student Resumes
          </NavLink>

          <NavLink
            to="/admin/resume-analytics"
            className={navClass}
            onClick={handleClose}
          >
            Resume Analytics
          </NavLink>

          <div className="adminNavDivider" />
          <div className="adminNavSectionLabel">Aptitude</div>

          <NavLink
            to="/admin/aptitude"
            className={navClass}
            onClick={handleClose}
          >
            Aptitude Questions
          </NavLink>

          <NavLink
            to="/admin/aptitude-submissions"
            className={navClass}
            onClick={handleClose}
          >
            Aptitude Submissions
          </NavLink>

          <div className="adminNavDivider" />
          <div className="adminNavSectionLabel">Account</div>

          <button
            type="button"
            className="adminSidebarLogout"
            onClick={doLogout}
          >
            Logout
          </button>
        </nav>
      </aside>

      <div
        className={`adminBackdrop ${open ? "show" : ""}`}
        onClick={handleClose}
      />
    </>
  );
}