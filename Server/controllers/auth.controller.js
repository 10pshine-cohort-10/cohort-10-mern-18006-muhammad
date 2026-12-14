import crypto from "crypto";
import bcrypt from "bcryptjs";

import User from "../models/user.model.js";
import OtpChallenge from "../models/otp.model.js";
import generateToken from "../utils/generateToken.js";
import { sendEmail } from "../services/email.services.js";
import { generateOtp, getOtpHtml } from "../utils/utils.js";

const MAX_OTP_ATTEMPTS = 5;

const createAndSendOTP = async (email, purpose) => {
    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);

    // Remove previous challenge for same purpose
    await OtpChallenge.deleteMany({
        email,
        purpose,
    });

    // Save new OTP challenge
    await OtpChallenge.create({
        email,
        otpHash,
        purpose,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    // Send OTP through email
    const html = getOtpHtml(otp);
    const emailResult = await sendEmail(
        email,
        `AuthFlow - ${purpose} verification code`,
        `Your OTP Code is ${otp}`,
        html
    );

    const devOtp =
        emailResult?.devFallback && process.env.NODE_ENV !== "production"
            ? otp
            : undefined;

    return { emailResult, devOtp };
};

const createAuthResponse = (user) => {
    return {
        token: generateToken(user._id),
        user: {
            id: user._id,
            name: user.name,
            username: user.name,
            email: user.email,
            avatar: user.avatar,
            isEmailVerified: user.isEmailVerified,
            preferences: user.preferences,
        },
    };
};



export const registerUser = async (req, res) => {
    try {
        const { name, username, email, password } = req.body || {};
        const displayName = (name || username || "").trim();

        // Validate required fields
        if (!displayName || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide name, email and password",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: displayName,
            email: normalizedEmail,
            password: hashedPassword,
        });

        let otpDispatch;
        try {
            otpDispatch = await createAndSendOTP(
                normalizedEmail,
                "email-verification"
            );
        } catch (emailError) {
            console.error("OTP email delivery failed:", emailError.message);

            return res.status(201).json({
                success: true,
                message:
                    "Account created, but OTP delivery failed. Please request another OTP.",
                data: {
                    id: user._id,
                    name: user.name,
                    username: user.name,
                    email: user.email,
                    isEmailVerified: user.isEmailVerified,
                },
            });
        }

        return res.status(201).json({
            success: true,
            message: otpDispatch.devOtp
                ? "Account created! Email delivery failed in dev mode — use the development OTP displayed below."
                : "Account created. Please verify your email with the OTP.",
            user: {
                id: user._id,
                name: user.name,
                username: user.name,
                email: user.email,
                isEmailVerified: user.isEmailVerified,
            },
            data: {
                id: user._id,
                name: user.name,
                username: user.name,
                email: user.email,
                isEmailVerified: user.isEmailVerified,
            },
            ...(otpDispatch.devOtp ? { devOtp: otpDispatch.devOtp } : {}),
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }
        console.error("registerUser error:", error);
        return res.status(500).json({
            success: false,
            message: "Registration failed. Please try again.",
        });
    }
};

export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase(),
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (!user.isEmailVerified) {
            return res.status(403).json({
                success: false,
                message: "Please verify your email before logging in",
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account is disabled",
            });
        }

        const authData = createAuthResponse(user);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token: authData.token,
            accessToken: authData.token,
            user: authData.user,
            data: authData,
        });
    } catch (error) {
        console.error("loginUser error:", error);
        return res.status(500).json({
            success: false,
            message: "Login failed. Please try again.",
        });
    }
};

export const sendEmailOTP = async (req, res) => {
    try {
        const { email, purpose = "email-verification" } = req.body || {};

        if (!email || !purpose) {
            return res.status(400).json({
                success: false,
                message: "Email and purpose are required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const allowedPurposes = [
            "email-verification",
            "login",
            "password-reset",
        ];

        if (!allowedPurposes.includes(purpose)) {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP purpose",
            });
        }

        const user = await User.findOne({
            email: normalizedEmail,
        });

        if (purpose === "password-reset" && !user) {
            return res.status(200).json({
                success: true,
                message: "If the account exists, an OTP will be sent.",
            });
        }

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found",
            });
        }

        if (purpose === "email-verification" && user.isEmailVerified) {
            return res.status(400).json({
                success: false,
                message: "Email is already verified",
            });
        }

        if (purpose === "login" && !user.isEmailVerified) {
            return res.status(403).json({
                success: false,
                message: "Please verify your email first",
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Account is disabled",
            });
        }

        const otpDispatch = await createAndSendOTP(normalizedEmail, purpose);

        return res.status(200).json({
            success: true,
            message: otpDispatch.devOtp
                ? "Email delivery failed in dev mode — use the development OTP displayed below."
                : "OTP sent successfully",
            ...(otpDispatch.devOtp ? { devOtp: otpDispatch.devOtp } : {}),
        });
    } catch (error) {
        console.error("sendEmailOTP error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to send OTP. Please try again.",
        });
    }
};

export const verifyEmailOTP = async (req, res) => {
    try {
        const { email, otp } = req.body || {};
        const purpose = req.body?.purpose || "email-verification";

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: "Email and OTP are required",
            });
        }

        const trimmedOtp = String(otp).trim();
        if (!/^\d{6}$/.test(trimmedOtp)) {
            return res.status(400).json({
                success: false,
                message: "OTP must contain six digits",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const challenge = await OtpChallenge.findOne({
            email: normalizedEmail,
            purpose,
        }).select("+otpHash");

        if (!challenge) {
            return res.status(400).json({
                success: false,
                message: "OTP not found or expired",
            });
        }

        if (challenge.expiresAt <= new Date()) {
            await challenge.deleteOne();

            return res.status(400).json({
                success: false,
                message: "OTP has expired",
            });
        }

        const updatedChallenge = await OtpChallenge.findOneAndUpdate(
            {
                _id: challenge._id,
                attempts: { $lt: MAX_OTP_ATTEMPTS },
            },
            { $inc: { attempts: 1 } },
            { new: true }
        ).select("+otpHash");

        if (!updatedChallenge) {
            await challenge.deleteOne();

            return res.status(429).json({
                success: false,
                message: "Too many incorrect attempts",
            });
        }

        const isValid = await bcrypt.compare(
            trimmedOtp,
            updatedChallenge.otpHash
        );

        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP",
                attemptsRemaining: Math.max(
                    0,
                    MAX_OTP_ATTEMPTS - updatedChallenge.attempts
                ),
            });
        }

        const user = await User.findOne({
            email: normalizedEmail,
        });

        if (!user || !user.isActive) {
            return res.status(404).json({
                success: false,
                message: "Account not found or disabled",
            });
        }

        if (purpose === "email-verification") {
            if (user.isEmailVerified) {
                await updatedChallenge.deleteOne();

                return res.status(400).json({
                    success: false,
                    message: "Email is already verified",
                });
            }

            user.isEmailVerified = true;
            await user.save();

            await updatedChallenge.deleteOne();

            return res.status(200).json({
                success: true,
                message: "Email verified successfully",
            });
        }

        if (purpose === "password-reset") {
            updatedChallenge.verifiedAt = new Date();
            await updatedChallenge.save();

            return res.status(200).json({
                success: true,
                message: "OTP verified. You can now reset your password.",
            });
        }

        if (purpose === "login") {
            if (!user.isEmailVerified) {
                return res.status(403).json({
                    success: false,
                    message: "Please verify your email first",
                });
            }

            await updatedChallenge.deleteOne();

            const authData = createAuthResponse(user);

            return res.status(200).json({
                success: true,
                message: "Login successful",
                data: authData,
            });
        }

        return res.status(400).json({
            success: false,
            message: "Unsupported OTP purpose",
        });
    } catch (error) {
        console.error("verifyEmailOTP error:", error);
        return res.status(500).json({
            success: false,
            message: "OTP verification failed. Please try again.",
        });
    }
};

export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body || {};

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail,
        });

        if (!user || !user.isActive) {
            return res.status(200).json({
                success: true,
                message: "If the account exists, an OTP will be sent.",
            });
        }

        await createAndSendOTP(normalizedEmail, "password-reset");

        return res.status(200).json({
            success: true,
            message: "If the account exists, an OTP will be sent.",
        });
    } catch (error) {
        console.error("forgotPassword error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to process password reset request.",
        });
    }
};

export const resetPassword = async (req, res) => {
    try {
        const { email, newPassword } = req.body || {};

        if (!email || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Email and new password are required",
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const challenge = await OtpChallenge.findOne({
            email: normalizedEmail,
            purpose: "password-reset",
            verifiedAt: { $ne: null },
            expiresAt: { $gt: new Date() },
        });

        if (!challenge) {
            return res.status(403).json({
                success: false,
                message: "Please verify your password reset OTP first",
            });
        }

        const user = await User.findOne({
            email: normalizedEmail,
            isActive: true,
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found",
            });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        await user.save();
        await challenge.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Password reset successfully",
        });
    } catch (error) {
        console.error("resetPassword error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to reset password.",
        });
    }
};

export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body || {};

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Both passwords are required",
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must contain at least 8 characters",
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "New password must be different",
            });
        }

        const user = await User.findById(req.user._id).select("+password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        const isPasswordValid = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect",
            });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password changed successfully",
        });
    } catch (error) {
        console.error("changePassword error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to change password.",
        });
    }
};

export const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        const profileData = {
            id: user._id,
            name: user.name,
            username: user.name,
            email: user.email,
            avatar: user.avatar,
            isEmailVerified: user.isEmailVerified,
            preferences: user.preferences,
            createdAt: user.createdAt,
        };

        return res.status(200).json({
            success: true,
            user: profileData,
            data: profileData,
        });
    } catch (error) {
        console.error("getProfile error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to load profile.",
        });
    }
};

export const updateProfile = async (req, res) => {
    try {
        const { name, avatar, preferences } = req.body || {};
        const updates = {};

        if (name !== undefined) {
            if (typeof name !== "string" || name.trim().length < 2) {
                return res.status(400).json({
                    success: false,
                    message: "Name must contain at least 2 characters",
                });
            }

            updates.name = name.trim();
        }

        if (avatar !== undefined) {
            updates.avatar = avatar;
        }

        if (preferences !== undefined) {
            const allowedThemes = ["light", "dark", "system"];
            const allowedViews = ["notes", "tasks"];

            if (
                preferences.theme !== undefined &&
                !allowedThemes.includes(preferences.theme)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid theme",
                });
            }

            if (
                preferences.defaultView !== undefined &&
                !allowedViews.includes(preferences.defaultView)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid default view",
                });
            }

            if (preferences.theme !== undefined) {
                updates["preferences.theme"] = preferences.theme;
            }

            if (preferences.defaultView !== undefined) {
                updates["preferences.defaultView"] = preferences.defaultView;
            }
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: updates },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: {
                id: user._id,
                name: user.name,
                username: user.name,
                email: user.email,
                avatar: user.avatar,
                preferences: user.preferences,
            },
        });
    } catch (error) {
        console.error("updateProfile error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update profile.",
        });
    }
};
