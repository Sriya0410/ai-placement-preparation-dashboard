const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "secret123";
const JWT_EXPIRES_IN = "7d";

// ================= REGISTER =================
exports.register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      college,
      branch,
      cgpa,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    const trimmedName = String(name).trim();
    const trimmedEmail = String(email).trim().toLowerCase();
    const trimmedPhone = phone ? String(phone).trim() : null;
    const trimmedCollege = college ? String(college).trim() : null;
    const trimmedBranch = branch ? String(branch).trim() : null;
    const parsedCgpa =
      cgpa !== undefined && cgpa !== null && String(cgpa).trim() !== ""
        ? Number(cgpa)
        : null;

    if (!/\S+@\S+\.\S+/.test(trimmedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email",
      });
    }

    if (
      parsedCgpa !== null &&
      (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 10)
    ) {
      return res.status(400).json({
        success: false,
        message: "CGPA must be between 0 and 10",
      });
    }

    const [existingUsers] = await db.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [trimmedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [insertResult] = await db.query(
      `
        INSERT INTO users
        (name, email, password, role, phone, college, branch, cgpa)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        trimmedName,
        trimmedEmail,
        hashedPassword,
        "STUDENT",
        trimmedPhone,
        trimmedCollege,
        trimmedBranch,
        parsedCgpa,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      userId: insertResult.insertId,
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({
      success: false,
      message: "Error registering user",
    });
  }
};

// ================= LOGIN =================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log("Login API HIT");

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const trimmedEmail = String(email).trim().toLowerCase();

    const [users] = await db.query(
      "SELECT * FROM users WHERE email = ? LIMIT 1",
      [trimmedEmail]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    const user = users[0];

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Wrong password",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
        email: user.email,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        college: user.college,
        branch: user.branch,
        cgpa: user.cgpa,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: "Login error",
    });
  }
};