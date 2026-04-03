import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../../services/api";
import "../../styles/pages/register.css";

const Register = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    college: "",
    branch: "",
    cgpa: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");
    if (token && user) {
      navigate("/student/dashboard", { replace: true });
    }
  }, [navigate]);

  const passwordStrength = useMemo(() => {
    const password = form.password;
    let score = 0;

    if (password.length >= 6) score++;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    return score;
  }, [form.password]);

  const strengthWidth = `${(passwordStrength / 5) * 100}%`;

  const strengthColor = useMemo(() => {
    if (passwordStrength <= 1) return "#ef4444";
    if (passwordStrength <= 3) return "#f59e0b";
    return "#22c55e";
  }, [passwordStrength]);

  const validate = () => {
    const newErrors = {};

    if (!form.name.trim()) newErrors.name = "Name is required";

    if (!form.email.trim()) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) {
      newErrors.email = "Enter a valid email";
    }

    if (!form.phone.trim()) newErrors.phone = "Phone is required";
    else if (!/^[0-9]{10}$/.test(form.phone)) {
      newErrors.phone = "Phone must be 10 digits";
    }

    if (!form.college.trim()) newErrors.college = "College is required";
    if (!form.branch.trim()) newErrors.branch = "Branch is required";

    if (!String(form.cgpa).trim()) newErrors.cgpa = "CGPA is required";
    else if (Number(form.cgpa) < 0 || Number(form.cgpa) > 10) {
      newErrors.cgpa = "CGPA must be between 0 and 10";
    }

    if (!form.password) newErrors.password = "Password is required";
    else if (form.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    if (!form.confirmPassword) {
      newErrors.confirmPassword = "Confirm password is required";
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));

    setErrors((prev) => ({
      ...prev,
      [e.target.name]: "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim(),
        college: form.college.trim(),
        branch: form.branch.trim(),
        cgpa: form.cgpa,
      };

      const res = await API.post("/auth/register", payload);

      alert(res?.data?.message || "Registration successful");
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Register error:", error);
      alert(error?.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container register-page">
      <div className="bg-orb orb-1"></div>
      <div className="bg-orb orb-2"></div>
      <div className="bg-orb orb-3"></div>

      <button type="button" className="back-btn" onClick={() => navigate("/")}>
        ← Back
      </button>

      <div className="auth-wrapper register-wrapper">
        <div className="auth-page-header">
          <h1>Create Account</h1>
          <p>Register first, then login to access your dashboard</p>
        </div>

        <div className="auth-box register-box">
          <div className="glass-shine"></div>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="input-group">
                <label>Name</label>
                <input
                  type="text"
                  name="name"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={handleChange}
                />
                {errors.name && <span className="error">{errors.name}</span>}
              </div>

              <div className="input-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={handleChange}
                />
                {errors.email && <span className="error">{errors.email}</span>}
              </div>

              <div className="input-group">
                <label>Phone</label>
                <input
                  type="text"
                  name="phone"
                  placeholder="Enter your phone number"
                  value={form.phone}
                  onChange={handleChange}
                />
                {errors.phone && <span className="error">{errors.phone}</span>}
              </div>

              <div className="input-group">
                <label>College</label>
                <input
                  type="text"
                  name="college"
                  placeholder="Enter your college name"
                  value={form.college}
                  onChange={handleChange}
                />
                {errors.college && <span className="error">{errors.college}</span>}
              </div>

              <div className="input-group">
                <label>Branch</label>
                <input
                  type="text"
                  name="branch"
                  placeholder="Enter your branch"
                  value={form.branch}
                  onChange={handleChange}
                />
                {errors.branch && <span className="error">{errors.branch}</span>}
              </div>

              <div className="input-group">
                <label>CGPA</label>
                <input
                  type="number"
                  step="0.01"
                  name="cgpa"
                  placeholder="Enter your CGPA"
                  value={form.cgpa}
                  onChange={handleChange}
                />
                {errors.cgpa && <span className="error">{errors.cgpa}</span>}
              </div>

              <div className="input-group password-group">
                <label>Password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Create password"
                  value={form.password}
                  onChange={handleChange}
                />
                <span
                  className="toggle-password"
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

                <div
                  style={{
                    marginTop: "8px",
                    width: "100%",
                    height: "6px",
                    borderRadius: "999px",
                    background: "rgba(255,255,255,0.08)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: strengthWidth,
                      height: "100%",
                      background: strengthColor,
                      transition: "0.25s ease",
                    }}
                  />
                </div>

                {errors.password && <span className="error">{errors.password}</span>}
              </div>

              <div className="input-group password-group">
                <label>Confirm Password</label>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="Confirm password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                />
                <span
                  className="toggle-password"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setShowConfirmPassword((prev) => !prev);
                    }
                  }}
                >
                  {showConfirmPassword ? "🙈" : "👁"}
                </span>
                {errors.confirmPassword && (
                  <span className="error">{errors.confirmPassword}</span>
                )}
              </div>
            </div>

            <button type="submit" className="submit-btn register-submit" disabled={loading}>
              {loading ? "Creating Account..." : "Register"}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;