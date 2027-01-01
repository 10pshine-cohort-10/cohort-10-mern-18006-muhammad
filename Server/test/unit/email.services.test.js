import { expect } from "chai";
import nodemailer from "nodemailer";
import sinon from "sinon";
import config from "../../config/config.js";
import { sendEmail } from "../../services/email.services.js";

const credentialKeys = [
    "EMAIL_USER",
    "EMAIL_PASS",
    "GOOGLE_USER",
    "GOOGLE_APP_PASSWORD",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "GOOGLE_REFRESH_TOKEN",
];

describe("email service", () => {
    let originalCredentials;
    let originalNodeEnvironment;
    let transportStub;

    beforeEach(() => {
        originalCredentials = Object.fromEntries(
            credentialKeys.map((key) => [key, config[key]])
        );
        originalNodeEnvironment = process.env.NODE_ENV;
        for (const key of credentialKeys) config[key] = "";
    });

    afterEach(() => {
        transportStub?.restore();
        for (const [key, value] of Object.entries(originalCredentials)) {
            config[key] = value;
        }
        process.env.NODE_ENV = originalNodeEnvironment;
    });

    it("simulates email delivery when no SMTP credentials are configured", async () => {
        const result = await sendEmail(
            "test@example.com",
            "Test subject",
            "Test body",
            "<p>Test body</p>"
        );

        expect(result.devFallback).to.equal(true);
        expect(result.messageId).to.match(/^simulated_dev_email_/);
    });

    it("propagates production delivery failures instead of hiding them", async () => {
        const deliveryError = new Error("SMTP delivery rejected");
        const sendMail = sinon.stub().rejects(deliveryError);
        transportStub = sinon.stub(nodemailer, "createTransport").returns({ sendMail });
        config.EMAIL_USER = "unit-test@example.com";
        config.EMAIL_PASS = "not-a-real-password";
        process.env.NODE_ENV = "production";

        let caughtError;
        try {
            await sendEmail("recipient@example.com", "subject", "text", "<p>text</p>");
        } catch (error) {
            caughtError = error;
        }

        expect(caughtError).to.equal(deliveryError);
        expect(transportStub.calledOnce).to.equal(true);
        expect(sendMail.calledOnce).to.equal(true);
    });
});
