import React, { useEffect, useMemo, useState } from "react";
import {
  updateStudentProfile,
  getStudentProfile,
} from "../../services/studentService";
import "../../styles/pages/profile.css";

const Profile = () => {
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  }, []);

  const resolvedUserId = useMemo(() => {
    return storedUser?.id || storedUser?.userId || storedUser?.user_id || null;
  }, [storedUser]);

  const [form, setForm] = useState({
    name: storedUser?.name || "",
    email: storedUser?.email || "",
    phone: storedUser?.phone || "",
    college: storedUser?.college || "",
    branch: storedUser?.branch || "",
    cgpa: storedUser?.cgpa ?? "",
  });

  const [loading, setLoading] = useState(false);
  const [fetchingProfile, setFetchingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        console.log("STORED USER:", storedUser);
        console.log("RESOLVED USER ID:", resolvedUserId);

        if (!resolvedUserId) {
          if (isMounted) {
            setError("User ID not found. Please login again.");
            setFetchingProfile(false);
          }
          return;
        }

        const res = await getStudentProfile(resolvedUserId);
        console.log("PROFILE RESPONSE:", res);

        if (!isMounted) return;

        if (res?.success && res?.data) {
          setForm({
            name: res.data.name || "",
            email: res.data.email || "",
            phone: res.data.phone || "",
            college: res.data.college || "",
            branch: res.data.branch || "",
            cgpa: res.data.cgpa ?? "",
          });

          const updatedUser = {
            ...storedUser,
            ...res.data,
            id: res.data.id || resolvedUserId,
          };

          localStorage.setItem("user", JSON.stringify(updatedUser));
        } else {
          setError(res?.message || "Failed to load latest profile");
        }
      } catch (err) {
        console.error("PROFILE FETCH ERROR:", err);

        if (!isMounted) return;

        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to load latest profile"
        );
      } finally {
        if (isMounted) {
          setFetchingProfile(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [resolvedUserId, storedUser]);

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    setMessage("");
    setError("");
  };

  const validate = () => {
    if (!form.name.trim()) return "Name is required";
    if (!form.phone.trim()) return "Phone is required";
    if (!/^[0-9]{10}$/.test(form.phone)) return "Phone must be 10 digits";
    if (!form.college.trim()) return "College is required";
    if (!form.branch.trim()) return "Branch is required";
    if (form.cgpa === "") return "CGPA is required";

    const cgpaValue = Number(form.cgpa);
    if (Number.isNaN(cgpaValue) || cgpaValue < 0 || cgpaValue > 10) {
      return "CGPA must be between 0 and 10";
    }

    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!resolvedUserId) {
      setError("User ID not found. Please login again.");
      return;
    }

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);
      setLoading(true);
      setMessage("");
      setError("");

      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        college: form.college.trim(),
        branch: form.branch.trim(),
        cgpa: Number(form.cgpa),
      };

      const res = await updateStudentProfile(resolvedUserId, payload);
      console.log("PROFILE UPDATE RESPONSE:", res);

      if (res?.success && res?.data) {
        const updatedUser = {
          ...storedUser,
          ...res.data,
          id: res.data.id || resolvedUserId,
        };

        localStorage.setItem("user", JSON.stringify(updatedUser));

        setForm({
          name: res.data.name || "",
          email: res.data.email || "",
          phone: res.data.phone || "",
          college: res.data.college || "",
          branch: res.data.branch || "",
          cgpa: res.data.cgpa ?? "",
        });

        setMessage(res.message || "Profile updated successfully");
      } else {
        setError(res?.message || "Failed to update profile");
      }
    } catch (err) {
      console.error("PROFILE UPDATE ERROR:", err);
      setError(err?.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
      setLoading(false);
    }
  };

  return (
    <div className="profilePage">
      <div className="profileHero">
        <div>
          <p className="profileEyebrow">Student Account</p>
          <h1>My Profile</h1>
          <p className="profileSubtext">
            Keep your academic and personal details updated for better dashboard
            insights and placement readiness analysis.
          </p>
        </div>

        <div className="profileMiniCard">
          <span className="miniLabel">Current User</span>
          <strong>{form.name || "Student"}</strong>
          <small>{form.email || "No email available"}</small>
        </div>
      </div>

      {fetchingProfile ? (
        <div className="profileInfoBanner">Fetching latest profile...</div>
      ) : null}

      <div className="profileGrid">
        <section className="profileCard">
          <div className="profileCardHeader">
            <div>
              <h2>Edit Profile</h2>
              <p>Update your latest details here.</p>
            </div>
          </div>

          <form className="profileForm" onSubmit={handleSubmit}>
            <div className="profileFormGrid">
              <label>
                <span>Full Name</span>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                />
              </label>

              <label>
                <span>Email</span>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  disabled
                  placeholder="Email"
                />
              </label>

              <label>
                <span>Phone Number</span>
                <input
                  type="text"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                />
              </label>

              <label>
                <span>College</span>
                <input
                  type="text"
                  name="college"
                  value={form.college}
                  onChange={handleChange}
                  placeholder="Enter college name"
                />
              </label>

              <label>
                <span>Branch</span>
                <input
                  type="text"
                  name="branch"
                  value={form.branch}
                  onChange={handleChange}
                  placeholder="Enter branch"
                />
              </label>

              <label>
                <span>CGPA</span>
                <input
                  type="number"
                  step="0.01"
                  name="cgpa"
                  value={form.cgpa}
                  onChange={handleChange}
                  placeholder="Enter CGPA"
                />
              </label>
            </div>

            {message ? <div className="profileSuccess">{message}</div> : null}
            {error ? <div className="profileError">{error}</div> : null}

            <div className="profileActions">
              <button
                type="submit"
                className="profilePrimaryBtn"
                disabled={saving || loading}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </section>

        <section className="profileCard">
          <div className="profileCardHeader">
            <div>
              <h2>Profile Summary</h2>
              <p>Your current registered information.</p>
            </div>
          </div>

          <div className="profileSummary">
            <div className="summaryItem">
              <span>Name</span>
              <strong>{form.name || "--"}</strong>
            </div>
            <div className="summaryItem">
              <span>Email</span>
              <strong>{form.email || "--"}</strong>
            </div>
            <div className="summaryItem">
              <span>Phone</span>
              <strong>{form.phone || "--"}</strong>
            </div>
            <div className="summaryItem">
              <span>College</span>
              <strong>{form.college || "--"}</strong>
            </div>
            <div className="summaryItem">
              <span>Branch</span>
              <strong>{form.branch || "--"}</strong>
            </div>
            <div className="summaryItem">
              <span>CGPA</span>
              <strong>{form.cgpa || "--"}</strong>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Profile;