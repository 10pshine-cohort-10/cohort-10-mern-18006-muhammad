import nodemailer from "nodemailer";
import config from "../config/config.js";

let transporter = null;

function getTransporter() {
    if (transporter) return transporter;

    const hasEmailPass =
        config.EMAIL_USER &&
        config.EMAIL_PASS &&
        config.EMAIL_USER !== "your-email@gmail.com" &&
        config.EMAIL_PASS !== "your-google-app-password";

    const hasGoogleAppPass = Boolean(
        config.GOOGLE_USER && config.GOOGLE_APP_PASSWORD
    );

    const hasOAuth2 = Boolean(
        config.GOOGLE_USER &&
            config.GOOGLE_CLIENT_ID &&
            config.GOOGLE_CLIENT_SECRET &&
            config.GOOGLE_REFRESH_TOKEN
    );

    if (hasEmailPass) {
        transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: config.EMAIL_USER,
                pass: config.EMAIL_PASS,
            },
        });
        return transporter;
    }

    if (hasGoogleAppPass) {
        transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: config.GOOGLE_USER,
                pass: config.GOOGLE_APP_PASSWORD,
            },
        });
        return transporter;
    }

    if (hasOAuth2) {
        transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                type: "OAuth2",
                user: config.GOOGLE_USER,
                clientId: config.GOOGLE_CLIENT_ID,
                clientSecret: config.GOOGLE_CLIENT_SECRET,
                refreshToken: config.GOOGLE_REFRESH_TOKEN,
            },
        });
        return transporter;
    }

    return null;
}

export const sendEmail = async (to, subject, text, html) => {
    const currentTransporter = getTransporter();
    const validEmailUser =
        config.EMAIL_USER && config.EMAIL_USER !== "your-email@gmail.com"
            ? config.EMAIL_USER
            : "";
    const sender =
        validEmailUser || config.GOOGLE_USER || "no-reply@notecraft.io";

    if (!currentTransporter) {
        console.log(`\n========================================`);
        console.log(`[EMAIL SERVICE] SMTP Credentials not configured in .env`);
        console.log(`To: ${to}`);
        console.log(`Subject: ${subject}`);
        console.log(`Content: ${text}`);
        console.log(`========================================\n`);
        return {
            devFallback: true,
            messageId: "simulated_dev_email_" + Date.now(),
        };
    }

    try {
        const info = await currentTransporter.sendMail({
            from: `"AuthFlow" <${sender}>`,
            to,
            subject,
            text,
            html,
        });
        console.log("Email dispatched successfully: %s", info.messageId);
        return info;
    } catch (error) {
        if (process.env.NODE_ENV === "production") {
            console.error("Error sending email:", error);
            throw error;
        }

        console.warn(
            `[EMAIL WARNING] Could not send email via SMTP (${error.message}).`
        );
        console.log(`\n========================================`);
        console.log(`[EMAIL SERVICE FALLBACK - OTP VISIBILITY]`);
        console.log(`To: ${to}`);
        console.log(`Subject: ${subject}`);
        console.log(`Content: ${text}`);
        console.log(`========================================\n`);
        return {
            devFallback: true,
            messageId: "fallback_logged_email_" + Date.now(),
        };
    }
};
