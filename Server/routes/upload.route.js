import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import multer from "multer";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();
const uploadsDirectory = fileURLToPath(new URL("../uploads/", import.meta.url));
const imageExtensions = new Map([
    ["image/png", ".png"],
    ["image/jpeg", ".jpg"],
    ["image/gif", ".gif"],
    ["image/webp", ".webp"],
]);

const upload = multer({
    storage: multer.diskStorage({
        destination: (req, file, callback) => {
            mkdir(uploadsDirectory, { recursive: true }).then(
                () => callback(null, uploadsDirectory),
                callback
            );
        },
        filename: (req, file, callback) => {
            callback(null, `${randomUUID()}${imageExtensions.get(file.mimetype)}`);
        },
    }),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
    },
    fileFilter: (req, file, callback) => {
        if (!imageExtensions.has(file.mimetype)) {
            callback(new Error("Only PNG, JPEG, GIF, or WebP images are allowed."));
            return;
        }
        callback(null, true);
    },
});

router.post("/", protect, (req, res, next) => {
    upload.single("image")(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        const isTooLarge =
            error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
        res.status(isTooLarge ? 413 : 400).json({
            success: false,
            message: isTooLarge
                ? "Image must be 5 MB or smaller."
                : error.message,
        });
    });
}, (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "Choose an image to upload.",
        });
    }

    return res.status(201).json({
        success: true,
        data: {
            url: `/uploads/${path.basename(req.file.filename)}`,
        },
    });
});

export default router;
