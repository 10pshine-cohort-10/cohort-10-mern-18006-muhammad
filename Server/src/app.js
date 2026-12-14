import express from "express";
import morgan from "morgan";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRouter from "../routes/auth.route.js";
import noteRouter from "../routes/note.route.js";
import notebookRouter from "../routes/notebook.route.js";

const app = express();

const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
    : ["http://localhost:5173", "http://127.0.0.1:5173"];

app.use(morgan("dev"));
app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error("Not allowed by CORS"));
        },
        credentials: true,
    })
);
app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Auth API is running successfully!",
    });
});

app.use("/api/auth", authRouter);
app.use("/api/notes", noteRouter);
app.use("/api/folders", notebookRouter);
app.use("/api/notebooks", notebookRouter);

export default app;
