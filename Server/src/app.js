import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from "dotenv";

import authRoutes from "../routes/auth.route.js";
import noteRoutes from "../routes/note.route.js";
import notebookRoutes from "../routes/notebook.route.js";
import tagRoutes from "../routes/tag.route.js";
import taskRoutes from "../routes/task.route.js";

import { errorHandler } from "../middleware/error.middleware.js";

const app = express();
dotenv.config();

app.use(morgan("dev"));
app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps, curl, or Postman)
        if (!origin) return callback(null, true);
        if (
            origin.includes("localhost") ||
            origin.includes("127.0.0.1")
        ) {
            return callback(null, true);
        }
        return callback(null, true);
    },
    credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

// Base Route & Health Check
app.get("/", (req, res) => {
    res.json({ message: "NoteCraft API is running successfully!" });
});

app.get("/health", (req, res) => {
    res.status(200).json({ status: "OK", timestamp: new Date().toISOString() });
});

// Mount API routes
app.use("/api/auth", authRoutes);
app.use("/api/notes", noteRoutes);
app.use("/api/notebooks", notebookRoutes);
app.use("/api/tags", tagRoutes);
app.use("/api/tasks", taskRoutes);

// 404 Route handler (must be after all routes)
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
});

// Global error handling middleware
app.use(errorHandler);

export default app;