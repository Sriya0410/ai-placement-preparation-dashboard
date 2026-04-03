const db = require("../config/db");
const bcrypt = require("bcrypt");

// ================= GET STUDENT PROFILE =================
exports.getProfile = async (req, res) => {
  try {
    const userId = Number(req.params.userId);

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "Valid user ID is required",
        data: null,
      });
    }

    const [rows] = await db.query(
      `
      SELECT id, name, email, role, phone, college, branch, cgpa
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [userId]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      data: rows[0],
    });
  } catch (error) {
    console.error("Get profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Database error while fetching profile",
      data: null,
    });
  }
};

// ================= UPDATE STUDENT PROFILE =================
exports.updateProfile = async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    const { name, phone, college, branch, cgpa } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "Valid user ID is required",
        data: null,
      });
    }

    const trimmedName = String(name || "").trim();
    const trimmedPhone = String(phone || "").trim();
    const trimmedCollege = String(college || "").trim();
    const trimmedBranch = String(branch || "").trim();
    const cgpaValue = Number(cgpa);

    if (!trimmedName || !trimmedPhone || !trimmedCollege || !trimmedBranch) {
      return res.status(400).json({
        success: false,
        message: "Name, phone, college, and branch are required",
        data: null,
      });
    }

    if (!/^[0-9]{10}$/.test(trimmedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Phone must be exactly 10 digits",
        data: null,
      });
    }

    if (Number.isNaN(cgpaValue) || cgpaValue < 0 || cgpaValue > 10) {
      return res.status(400).json({
        success: false,
        message: "CGPA must be between 0 and 10",
        data: null,
      });
    }

    const [updateResult] = await db.query(
      `
      UPDATE users
      SET name = ?, phone = ?, college = ?, branch = ?, cgpa = ?
      WHERE id = ?
      `,
      [
        trimmedName,
        trimmedPhone,
        trimmedCollege,
        trimmedBranch,
        cgpaValue,
        userId,
      ]
    );

    if (!updateResult.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
        data: null,
      });
    }

    const [rows] = await db.query(
      `
      SELECT id, name, email, role, phone, college, branch, cgpa
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: rows[0],
    });
  } catch (error) {
    console.error("Update profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update profile",
      data: null,
    });
  }
};

// ================= CHANGE PASSWORD =================
exports.changePassword = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.user?.user_id;
    const { currentPassword, newPassword } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized user",
      });
    }

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required",
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters",
      });
    }

    const [rows] = await db.query(
      `
      SELECT id, password
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [userId]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await db.query(
      `
      UPDATE users
      SET password = ?
      WHERE id = ?
      `,
      [hashedPassword, userId]
    );

    return res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to change password",
    });
  }
};

// ================= ADD STUDENT SCORES =================
exports.addScores = async (req, res) => {
  try {
    const {
      user_id,
      cgpa,
      coding_score,
      aptitude_score,
      communication_score,
      projects,
      internships,
    } = req.body;

    const userId = Number(user_id);
    const cgpaValue = Number(cgpa);
    const codingScore = Number(coding_score);
    const aptitudeScore = Number(aptitude_score);
    const communicationScore = Number(communication_score);
    const projectsValue = Number(projects);
    const internshipsValue = Number(internships);

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "Valid user_id is required",
      });
    }

    if (
      [
        cgpaValue,
        codingScore,
        aptitudeScore,
        communicationScore,
        projectsValue,
        internshipsValue,
      ].some((value) => Number.isNaN(value))
    ) {
      return res.status(400).json({
        success: false,
        message: "All score fields must be valid numbers",
      });
    }

    await db.query(
      `
      INSERT INTO student_scores
      (user_id, cgpa, coding_score, aptitude_score, communication_score, projects, internships)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        userId,
        cgpaValue,
        codingScore,
        aptitudeScore,
        communicationScore,
        projectsValue,
        internshipsValue,
      ]
    );

    return res.status(200).json({
      success: true,
      message: "Scores saved successfully",
    });
  } catch (error) {
    console.error("Add scores error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save scores",
    });
  }
};