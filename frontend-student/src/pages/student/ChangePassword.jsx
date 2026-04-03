import React, { useState } from "react";
import { changeStudentPassword } from "../../services/studentService";
import "../../styles/pages/profile.css";

export default function ChangePassword() {
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    setMessage("");
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.currentPassword.trim()) {
      setError("Current password is required");
      return;
    }

    if (!form.newPassword.trim()) {
      setError("New password is required");
      return;
    }

    if (form.newPassword.length < 6) {
      setError("New password must be at least 6 characters");
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      setError("New password and confirm password do not match");
      return;
    }

    try {
      setSaving(true);
      setMessage("");
      setError("");

      const res = await changeStudentPassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });

      if (res?.success) {
        setMessage(res.message || "Password changed successfully");
        setForm({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        setError(res?.message || "Failed to change password");
      }
    } catch (err) {
      console.error("CHANGE PASSWORD ERROR:", err);
      setError(err?.response?.data?.message || "Failed to change password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profileGrid profileGridSingle">
      <section className="profileCard">
        <div className="profileCardHeader">
          <div>
            <h2>Change Password</h2>
            <p>Update your account password securely.</p>
          </div>
        </div>

        <form className="profileForm" onSubmit={handleSubmit}>
          <div className="profileFormGrid profilePasswordGrid">
            <label>
              <span>Current Password</span>
              <input
                type="password"
                name="currentPassword"
                value={form.currentPassword}
                onChange={handleChange}
                placeholder="Enter current password"
              />
            </label>

            <label>
              <span>New Password</span>
              <input
                type="password"
                name="newPassword"
                value={form.newPassword}
                onChange={handleChange}
                placeholder="Enter new password"
              />
            </label>

            <label>
              <span>Confirm New Password</span>
              <input
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm new password"
              />
            </label>
          </div>

          {message ? <div className="profileSuccess">{message}</div> : null}
          {error ? <div className="profileError">{error}</div> : null}

          <div className="profileActions">
            <button
              type="submit"
              className="profilePrimaryBtn"
              disabled={saving}
            >
              {saving ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}