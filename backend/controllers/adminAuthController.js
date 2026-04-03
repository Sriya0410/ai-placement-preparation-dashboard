const db = require("../config/db");
const jwt = require("jsonwebtoken");

exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log("ADMIN LOGIN BODY:", req.body);
    console.log("EMAIL RECEIVED:", email);
    console.log("PASSWORD RECEIVED:", password);

    const [rows] = await db.execute(
      "SELECT * FROM admins WHERE email = ?",
      [email]
    );

    console.log("ADMIN QUERY RESULT:", rows);

    if (rows.length === 0) {
      return res.status(401).json({ message: "Admin not found" });
    }

    const admin = rows[0];

    console.log("DB ADMIN:", admin);
    console.log("DB PASSWORD:", admin.password);

    if (password !== admin.password) {
      return res.status(401).json({ message: "Invalid password" });
    }

    const token = jwt.sign(
      { id: admin.id, role: "ADMIN" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({
      token,
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: "ADMIN"
      }
    });
  } catch (error) {
    console.error("Admin login error:", error);
    return res.status(500).json({ message: "Admin login failed" });
  }
};