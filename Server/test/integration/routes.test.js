import { after, before, describe, it } from "mocha";
import { expect } from "chai";
import app from "../../src/app.js";

const testId = "64b000000000000000000002";

const protectedRoutes = [
    ["GET", "/api/auth/profile"],
    ["GET", "/api/auth/me"],
    ["GET", "/api/auth/get-me"],
    ["PUT", "/api/auth/profile"],
    ["PUT", "/api/auth/change-password"],

    ["GET", "/api/notes/stats"],
    ["POST", "/api/notes"],
    ["GET", "/api/notes"],
    ["GET", `/api/notes/${testId}`],
    ["PUT", `/api/notes/${testId}`],
    ["PATCH", `/api/notes/${testId}`],
    ["PATCH", `/api/notes/${testId}/pin`],
    ["PATCH", `/api/notes/${testId}/archive`],
    ["PATCH", `/api/notes/${testId}/move`],
    ["PATCH", `/api/notes/${testId}/restore`],
    ["DELETE", `/api/notes/${testId}/permanent`],
    ["DELETE", `/api/notes/${testId}`],

    ...["folders", "notebooks"].flatMap((resource) => [
        ["POST", `/api/${resource}`],
        ["GET", `/api/${resource}`],
        ["GET", `/api/${resource}/${testId}/stats`],
        ["GET", `/api/${resource}/${testId}/notes`],
        ["GET", `/api/${resource}/${testId}`],
        ["PUT", `/api/${resource}/${testId}`],
        ["DELETE", `/api/${resource}/${testId}`],
    ]),

    ["POST", "/api/tags"],
    ["GET", "/api/tags"],
    ["GET", `/api/tags/${testId}/stats`],
    ["GET", `/api/tags/${testId}/notes`],
    ["GET", `/api/tags/${testId}`],
    ["PUT", `/api/tags/${testId}`],
    ["DELETE", `/api/tags/${testId}`],

    ["POST", "/api/tasks"],
    ["GET", "/api/tasks"],
    ["GET", "/api/tasks/stats"],
    ["PATCH", `/api/tasks/${testId}/complete`],
    ["PATCH", `/api/tasks/${testId}/reopen`],
    ["GET", `/api/tasks/${testId}`],
    ["PUT", `/api/tasks/${testId}`],
    ["DELETE", `/api/tasks/${testId}`],

    ["POST", "/api/uploads"],
];

const invalidPublicAuthRequests = [
    ["/api/auth/register", {}],
    ["/api/auth/login", {}],
    ["/api/auth/send-otp", {}],
    ["/api/auth/resend-otp", {}],
    ["/api/auth/verify-otp", {}],
    ["/api/auth/verify-email", {}],
    ["/api/auth/forgot-password", {}],
    ["/api/auth/reset-password", {}],
];

describe("mounted HTTP routes", function () {
    let server;
    let baseUrl;

    before(async function () {
        server = app.listen(0, "127.0.0.1");
        await new Promise((resolve) => server.once("listening", resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    after(async function () {
        if (server?.listening) {
            await new Promise((resolve, reject) => {
                server.close((error) => error ? reject(error) : resolve());
            });
        }
    });

    it("serves the health route", async function () {
        const response = await fetch(`${baseUrl}/`);
        const body = await response.json();

        expect(response.status).to.equal(200);
        expect(body.success).to.equal(true);
    });

    for (const [method, path] of protectedRoutes) {
        it(`requires authentication for ${method} ${path}`, async function () {
            const hasBody = ["POST", "PUT", "PATCH"].includes(method);
            const response = await fetch(`${baseUrl}${path}`, {
                method,
                headers: { "Content-Type": "application/json" },
                ...(hasBody ? { body: "{}" } : {}),
            });
            const body = await response.json();

            expect(response.status).to.equal(401);
            expect(body.success).to.equal(false);
            expect(body.message).to.match(/login first/i);
        });
    }

    for (const [path, body] of invalidPublicAuthRequests) {
        it(`mounts public POST ${path} and rejects invalid input`, async function () {
            const response = await fetch(`${baseUrl}${path}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });

            expect(response.status).to.equal(400);
            expect((await response.json()).success).to.equal(false);
        });
    }

    for (const path of ["/api/auth/logout", "/api/auth/logout-all"]) {
        it(`allows public logout endpoint ${path}`, async function () {
            const response = await fetch(`${baseUrl}${path}`);

            expect(response.status).to.equal(200);
            expect((await response.json()).success).to.equal(true);
        });
    }

    it("returns the standard not-found response for unregistered routes", async function () {
        const response = await fetch(`${baseUrl}/api/not-registered?token=private`);
        const body = await response.json();

        expect(response.status).to.equal(404);
        expect(body.message).to.equal("Route not found: GET /api/not-registered");
        expect(JSON.stringify(body)).not.to.include("private");
    });
});
