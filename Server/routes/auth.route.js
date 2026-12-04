import express from "express";

import {
    registerUser,
    loginUser,
    sendEmailOTP,
    verifyEmailOTP,
    forgotPassword,
    resetPassword,
    getProfile,
    updateProfile,
    changePassword,
} from "../controllers/auth.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// PUBLIC AUTHENTICATION ROUTES

// Register
router.post("/register", registerUser);

// Login with email and password
router.post("/login", loginUser);

// Send / Resend OTP
router.post("/send-otp", sendEmailOTP);
router.post("/resend-otp", (req, res, next) => {
    if (!req.body) req.body = {};
    if (!req.body.purpose) req.body.purpose = "email-verification";
    return sendEmailOTP(req, res, next);
});

// Verify OTP
router.post("/verify-otp", verifyEmailOTP);
router.post("/verify-email", (req, res, next) => {
    if (!req.body) req.body = {};
    if (!req.body.purpose) req.body.purpose = "email-verification";
    return verifyEmailOTP(req, res, next);
});

// Forgot password
router.post("/forgot-password", forgotPassword);

// Reset password
router.post("/reset-password", resetPassword);

// ===================================
// PROTECTED AUTHENTICATION ROUTES
// ===================================

// Get profile
router.get("/profile", protect, getProfile);
router.get("/me", protect, getProfile);
router.get("/get-me", protect, getProfile);

// Update profile
router.put("/profile", protect, updateProfile);

// Change password
router.put("/change-password", protect, changePassword);

// Logout
router.all("/logout", (req, res) => {
    res.clearCookie("token");
    res.clearCookie("refreshToken");
    res.status(200).json({ success: true, message: "Logged out successfully" });
});

router.all("/logout-all", (req, res) => {
    res.clearCookie("token");
    res.clearCookie("refreshToken");
    res.status(200).json({
        success: true,
        message: "Logged out from all devices",
    });
});

export default router;
