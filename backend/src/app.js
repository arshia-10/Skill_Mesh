
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { prisma } from "./lib/prisma.js";
import { isAllowedFrontendOrigin } from "./lib/origin.js";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/authRoutes.js";
import githubRoutes from "./routes/githubRoutes.js";
import challengeRoutes from "./routes/challengeRoutes.js";
import teamForgeRoutes from "./routes/teamForgeRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import plannerRoutes from "./routes/plannerRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import mentorRoutes from "./routes/mentorRoutes.js";
import codingPracticeRoutes from "./routes/codingPracticeRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";
import projectMentorRoutes from "./routes/projectMentorRoutes.js";

const app = express();

// Security middleware
app.use(
  helmet({
    crossOriginOpenerPolicy: {
      policy: "same-origin-allow-popups",
    },
    contentSecurityPolicy: {
      directives: {
        "script-src": [
          "'self'",
          "https://accounts.google.com",
        ],
        "frame-src": [
          "'self'",
          "https://accounts.google.com",
        ],
        "connect-src": [
          "'self'",
          "https://accounts.google.com",
        ],
      },
    },
  })
);

// CORS configuration
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || isAllowedFrontendOrigin(origin)) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true,
  })
);

// Request parsing middleware
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/planner", plannerRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/mentor", mentorRoutes);
app.use("/api/coding-practice", codingPracticeRoutes);
app.use("/api/resumes", resumeRoutes);
app.use("/api/project-mentor", projectMentorRoutes);
app.use("/api/github", githubRoutes);
app.use("/api/challenges", challengeRoutes);
app.use("/api/teamforge", teamForgeRoutes);

// Root API route
app.get("/", (req, res) => {
  res.status(200).json({
    message: "SkillMesh API is running",
  });
});

// Backend and database health check
app.get("/api/health", async (req, res) => {
  try {
    await prisma.user.count();

    res.status(200).json({
      status: "ok",
      database: "connected",
    });
  } catch (error) {
    console.error("Health check failed:", error.message);

    res.status(503).json({
      status: "error",
      database: "unavailable",
    });
  }
});

export default app;
