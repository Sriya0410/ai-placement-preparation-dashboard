import { useMemo } from "react";
import "../../styles/admin-layout.css";

export default function AdminTopbar({ title, onToggleSidebar }) {
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null") || {};
    } catch {
      return {};
    }
  }, []);

  const username =
    user?.name ||
    user?.full_name ||
    user?.username ||
    user?.email?.split("@")?.[0] ||
    "Admin";

  return (
    <header className="adminTopbar">
      <div className="adminTopbarRow">
        <button
          type="button"
          className="adminHamburger"
          onClick={onToggleSidebar}
          aria-label="Toggle menu"
        >
          <span />
          <span />
          <span />
        </button>

        <div className="adminTopTitle">
          {title || "AI Placement Admin Dashboard"}
        </div>

        <div className="adminTopRight">
          <span className="adminWelcomeText">Welcome,</span>
          <span className="adminWelcomeName">{username}</span>
        </div>
      </div>
    </header>
  );
}