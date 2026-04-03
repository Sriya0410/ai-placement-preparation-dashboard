import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import "../../styles/pages/profile.css";

export default function ProfileLayout() {
  const navClass = ({ isActive }) =>
    `profileTabLink ${isActive ? "active" : ""}`;

  return (
    <div className="profilePage">
      <div className="profileHero profileHeroCompact">
        <div>
          <p className="profileEyebrow">Student Account</p>
          <h1>Profile Settings</h1>
          <p className="profileSubtext">
            Manage your profile information, update your details, and secure
            your account from one place.
          </p>
        </div>
      </div>

      <div className="profileTabsBar">
        <NavLink end to="/student/profile" className={navClass}>
          Overview
        </NavLink>
        <NavLink to="/student/profile/edit" className={navClass}>
          Edit Profile
        </NavLink>
        <NavLink to="/student/profile/password" className={navClass}>
          Change Password
        </NavLink>
      </div>

      <Outlet />
    </div>
  );
}