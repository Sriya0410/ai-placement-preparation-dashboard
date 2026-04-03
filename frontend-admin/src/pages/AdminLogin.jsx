import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/admin-login.css";
import API from "../services/api";

const AdminLogin = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const token =
      localStorage.getItem("admin_token") || localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");

    if (!token || !rawUser) return;

    try {
      const parsedUser = JSON.parse(rawUser);
      const role = String(parsedUser?.role || "").toUpperCase();

      if (role === "ADMIN") {
        navigate("/admin/dashboard", { replace: true });
      }
    } catch (error) {
      console.error("Invalid user data in localStorage", error);
      localStorage.removeItem("admin_token");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      localStorage.removeItem("admin_token");
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      const res = await API.post("/admin/auth/login", form);
      console.log("LOGIN RESPONSE:", res.data);

      const loggedInUser = res?.data?.user;
      const token = res?.data?.token;

      if (!loggedInUser) {
        alert("User data not received from backend");
        return;
      }

      const role = String(loggedInUser?.role || "").toUpperCase();

      if (role !== "ADMIN") {
        alert("Only admin can login here");
        return;
      }

      if (!token) {
        alert("Token not received from backend");
        return;
      }

      localStorage.setItem("admin_token", token);
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(loggedInUser));

      navigate("/admin/dashboard", { replace: true });
    } catch (error) {
      console.error("LOGIN ERROR:", error);
      console.error("LOGIN ERROR RESPONSE:", error?.response?.data);
      alert(error?.response?.data?.message || "Admin login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-auth-container">
      <div className="admin-bg-orb admin-orb-1"></div>
      <div className="admin-bg-orb admin-orb-2"></div>
      <div className="admin-bg-orb admin-orb-3"></div>

      <button
        type="button"
        className="admin-back-btn"
        onClick={() => navigate("/admin")}
      >
        ← Back
      </button>

      <div className="admin-auth-wrapper">
        <div className="admin-auth-page-header">
          <div className="admin-auth-icon">🛡</div>
          <h1>Admin Login</h1>
          <p>Securely access the admin dashboard</p>
        </div>

        <div className="admin-auth-box">
          <div className="admin-glass-shine"></div>

          <form onSubmit={handleSubmit}>
            <div className="admin-input-group">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="Enter admin email"
                value={form.email}
                onChange={handleChange}
                autoComplete="username"
                required
              />
            </div>

            <div className="admin-input-group admin-password-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter admin password"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
              />
              <span
                className="admin-toggle-password"
                onClick={() => setShowPassword((prev) => !prev)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    setShowPassword((prev) => !prev);
                  }
                }}
              >
                {showPassword ? "🙈" : "👁"}
              </span>
            </div>

            <button
              type="submit"
              className="admin-submit-btn"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Admin Login"}
            </button>
          </form>

          <p className="admin-auth-footer">
            Back to <Link to="/admin">Admin Landing</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;