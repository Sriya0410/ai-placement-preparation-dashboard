import React, { useEffect, useMemo, useState } from "react";
import {
  updateStudentProfile,
  getStudentProfile,
} from "../../services/studentService";
import "../../styles/pages/profile.css";

const safeValue = (value) => {
  if (value === null || value === undefined) return "";
  return value;
};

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
    name: safeValue(storedUser?.name),
    email: safeValue(storedUser?.email),
    phone: safeValue(storedUser?.phone),
    college: safeValue(storedUser?.college),
    branch: safeValue(storedUser?.branch),
    cgpa: safeValue(storedUser?.cgpa),
  });

  const [fetchingProfile, setFetchingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const completionScore = useMemo(() => {
    const fields = [
      form.name,
      form.email,
      form.phone,
      form.college,
      form.branch,
      form.cgpa,
    ];

    const filled = fields.filter((item) => String(item || "").trim()).length;
    return Math.round((filled / fields.length) * 100);
  }, [form]);

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        if (!resolvedUserId) {
          if (isMounted) {
            setError("User ID not found. Please login again.");
            setFetchingProfile(false);
          }
          return;
        }

        const res = await getStudentProfile(resolvedUserId);

        if (!isMounted) return;

        if (res?.success && res?.data) {
          const latestProfile = {
            name: safeValue(res.data.name),
            email: safeValue(res.data.email),
            phone: safeValue(res.data.phone),
            college: safeValue(res.data.college),
            branch: safeValue(res.data.branch),
            cgpa: safeValue(res.data.cgpa),
          };

          setForm(latestProfile);

          const updatedUser = {
            ...storedUser,
            ...res.data,
            id: res.data.id || resolvedUserId,
            name: latestProfile.name,
            email: latestProfile.email,
            phone: latestProfile.phone,
            college: latestProfile.college,
            branch: latestProfile.branch,
            cgpa: latestProfile.cgpa,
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
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value ?? "",
    }));

    setMessage("");
    setError("");
  };

  const validate = () => {
    if (!String(form.name || "").trim()) return "Name is required";
    if (!String(form.phone || "").trim()) return "Phone is required";

    if (!/^[0-9]{10}$/.test(String(form.phone || "").trim())) {
      return "Phone must be 10 digits";
    }

    if (!String(form.college || "").trim()) return "College is required";
    if (!String(form.branch || "").trim()) return "Branch is required";
    if (form.cgpa === "" || form.cgpa === null || form.cgpa === undefined) {
      return "CGPA is required";
    }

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
      setMessage("");
      setError("");

      const payload = {
        name: String(form.name || "").trim(),
        phone: String(form.phone || "").trim(),
        college: String(form.college || "").trim(),
        branch: String(form.branch || "").trim(),
        cgpa: Number(form.cgpa),
      };

      const res = await updateStudentProfile(resolvedUserId, payload);

      if (res?.success && res?.data) {
        const latestProfile = {
          name: safeValue(res.data.name),
          email: safeValue(res.data.email),
          phone: safeValue(res.data.phone),
          college: safeValue(res.data.college),
          branch: safeValue(res.data.branch),
          cgpa: safeValue(res.data.cgpa),
        };

        const updatedUser = {
          ...storedUser,
          ...res.data,
          id: res.data.id || resolvedUserId,
          name: latestProfile.name,
          email: latestProfile.email,
          phone: latestProfile.phone,
          college: latestProfile.college,
          branch: latestProfile.branch,
          cgpa: latestProfile.cgpa,
        };

        localStorage.setItem("user", JSON.stringify(updatedUser));
        setForm(latestProfile);

        setMessage(res.message || "Profile updated successfully");
      } else {
        setError(res?.message || "Failed to update profile");
      }
    } catch (err) {
      console.error("PROFILE UPDATE ERROR:", err);
      setError(err?.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profilePage">
      <section className="profileHero">
        <div className="profileHeroContent">
          <p className="profileEyebrow">Student Account</p>
          <h1>My Profile</h1>
          <p className="profileSubtext">
            Manage your academic and personal details in one place. These details
            help improve your dashboard insights and placement readiness.
          </p>
        </div>

        <div className="profileHeroScore">
          <span>Profile Completion</span>
          <strong>{completionScore}%</strong>
          <small>{completionScore >= 80 ? "Almost ready" : "Update pending"}</small>
        </div>
      </section>

      {fetchingProfile ? (
        <div className="profileInfoBanner">Fetching latest profile...</div>
      ) : null}

      {message ? <div className="profileSuccess">{message}</div> : null}
      {error ? <div className="profileError">{error}</div> : null}

      <section className="profileMiniStats">
        <div className="profileMiniCard">
          <span>Current User</span>
          <strong>{form.name || "Student"}</strong>
          <p>{form.email || "No email available"}</p>
        </div>

        <div className="profileMiniCard">
          <span>Branch</span>
          <strong>{form.branch || "--"}</strong>
          <p>Academic department</p>
        </div>

        <div className="profileMiniCard">
          <span>CGPA</span>
          <strong>{form.cgpa || "--"}</strong>
          <p>Current academic score</p>
        </div>
      </section>

      <div className="profileGrid">
        <section className="profileCard">
          <div className="profileCardHeader">
            <div>
              <h2>Edit Profile</h2>
              <p>Update your latest student information.</p>
            </div>
          </div>

          <form className="profileForm" onSubmit={handleSubmit}>
            <div className="profileFormGrid">
              <label>
                <span>Full Name</span>
                <input
                  type="text"
                  name="name"
                  value={form.name ?? ""}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                />
              </label>

              <label>
                <span>Email</span>
                <input
                  type="email"
                  name="email"
                  value={form.email ?? ""}
                  disabled
                  placeholder="Email"
                />
              </label>

              <label>
                <span>Phone Number</span>
                <input
                  type="text"
                  name="phone"
                  value={form.phone ?? ""}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                />
              </label>

              <label>
                <span>College</span>
                <input
                  type="text"
                  name="college"
                  value={form.college ?? ""}
                  onChange={handleChange}
                  placeholder="Enter college name"
                />
              </label>

              <label>
                <span>Branch</span>
                <input
                  type="text"
                  name="branch"
                  value={form.branch ?? ""}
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
                  value={form.cgpa ?? ""}
                  onChange={handleChange}
                  placeholder="Enter CGPA"
                />
              </label>
            </div>

            <div className="profileActions">
              <button
                type="submit"
                className="profilePrimaryBtn"
                disabled={saving}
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