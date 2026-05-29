const express = require("express");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const studentSubmissionRoutes = require("./routes/studentSubmission.routes");

const adminRoutes = require("./routes/adminRoutes");
const adminAuthRoutes = require("./routes/adminAuthRoutes");
const adminProblemRoutes = require("./routes/adminProblemRoutes");
const adminAptitudeRoutes = require("./routes/adminAptitudeRoutes");
const adminCodingSubmissionRoutes = require("./routes/adminCodingSubmissionRoutes");

const predictionRoutes = require("./routes/predictionRoutes");
const judgeRoutes = require("./routes/judge.routes");
const problemRoutes = require("./routes/problem.routes");
const communicationRoutes = require("./routes/communicationRoutes");
const interviewQuestionRoutes = require("./routes/interviewQuestionRoutes");
const mockInterviewRoutes = require("./routes/mockInterviewRoutes");
const resumeRoutes = require("./routes/resumeRoutes");
const aptitudeRoutes = require("./routes/aptitudeRoutes");
const skillGapRoutes = require("./routes/skillGapRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const assessmentRoutes = require("./routes/assessmentRoutes");

const app = express();

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:5173",
];

const addOriginsFromEnv = (value) => {
  if (!value) return;

  value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .forEach((origin) => {
      if (!allowedOrigins.includes(origin)) {
        allowedOrigins.push(origin);
      }
    });
};

addOriginsFromEnv(process.env.CLIENT_ORIGIN);
addOriginsFromEnv(process.env.ADMIN_ORIGIN);
addOriginsFromEnv(process.env.STUDENT_ORIGIN);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.log("Blocked by CORS:", origin);
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.send("Placement Dashboard Backend Running");
});

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "Server is running",
  });
});

/*
|--------------------------------------------------------------------------
| Auth + Student Routes
|--------------------------------------------------------------------------
*/

app.use("/api/auth", authRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/student", studentSubmissionRoutes);

/*
|--------------------------------------------------------------------------
| Admin Routes
|--------------------------------------------------------------------------
*/

app.use("/api/admin/auth", adminAuthRoutes);
app.use("/api/admin/problems", adminProblemRoutes);
app.use("/api/admin/aptitude", adminAptitudeRoutes);
app.use("/api/admin/coding-submissions", adminCodingSubmissionRoutes);
app.use("/api/admin", adminRoutes);

/*
|--------------------------------------------------------------------------
| Coding Routes
|--------------------------------------------------------------------------
*/

app.use("/api/code", judgeRoutes);
app.use("/api/judge", judgeRoutes);
app.use("/api/problems", problemRoutes);

/*
|--------------------------------------------------------------------------
| Preparation Module Routes
|--------------------------------------------------------------------------
*/

app.use("/api/aptitude", aptitudeRoutes);
app.use("/api/communication", communicationRoutes);
app.use("/api/interview-questions", interviewQuestionRoutes);
app.use("/api/mock-interviews", mockInterviewRoutes);
app.use("/api/assessment", assessmentRoutes);

/*
|--------------------------------------------------------------------------
| Resume + Analytics Routes
|--------------------------------------------------------------------------
*/

app.use("/api/resume", resumeRoutes);
app.use("/api/skill-gap", skillGapRoutes);
app.use("/api/analytics", analyticsRoutes);

/*
|--------------------------------------------------------------------------
| Prediction Routes
|--------------------------------------------------------------------------
*/

app.use("/api", predictionRoutes);

/*
|--------------------------------------------------------------------------
| 404 Handler
|--------------------------------------------------------------------------
*/

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

/*
|--------------------------------------------------------------------------
| Global Error Handler
|--------------------------------------------------------------------------
*/

app.use((err, _req, res, _next) => {
  console.error("GLOBAL ERROR:", err);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

module.exports = app;