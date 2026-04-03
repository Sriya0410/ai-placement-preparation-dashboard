import { useMemo } from "react";
import "../../styles/layouts/student-layout.css";

export default function StudentTopbar({ title, onMenuClick }) {
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  }, []);

  const username = user?.name || "Student";

  return (
    <header className="studentTopbar">
      <div className="topbarRow">
        <button
          type="button"
          className="hamburger"
          onClick={onMenuClick}
          aria-label="Toggle menu"
        >
          <span />
          <span />
          <span />
        </button>

        <div className="topTitle">
          {title || "AI Placement Dashboard"}
        </div>

        <div className="topRight">
          <span className="welcomeText">Welcome,</span>
          <span className="welcomeName">{username}</span>
        </div>
      </div>
    </header>
  );
}