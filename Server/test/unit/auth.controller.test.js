import { expect } from "chai";
import sinon from "sinon";
import { loginUser, updateProfile } from "../../controllers/auth.controller.js";
import User from "../../models/user.model.js";
import { createRequest, createResponse } from "../helpers/http.js";

describe("authentication controllers", () => {
    afterEach(() => sinon.restore());

    describe("loginUser", () => {
        it("rejects missing credentials without querying the database", async () => {
            const findOne = sinon.stub(User, "findOne");
            const response = createResponse();

            await loginUser(createRequest({ body: { email: "user@example.com" } }), response);

            expect(response.statusCode).to.equal(400);
            expect(response.body.message).to.match(/required/i);
            expect(findOne.called).to.equal(false);
        });

        it("does not reveal whether an email exists", async () => {
            const select = sinon.stub().resolves(null);
            const findOne = sinon.stub(User, "findOne").returns({ select });
            const response = createResponse();

            await loginUser(
                createRequest({
                    body: { email: "  MISSING@example.com ", password: "wrong-password" },
                }),
                response
            );

            expect(findOne.firstCall.args[0]).to.deep.equal({
                email: "missing@example.com",
            });
            expect(select.calledWith("+password")).to.equal(true);
            expect(response.statusCode).to.equal(401);
            expect(response.body.message).to.equal("Invalid email or password");
        });
    });

    describe("updateProfile", () => {
        it("rejects unsafe website schemes before writing", async () => {
            const update = sinon.stub(User, "findByIdAndUpdate");
            const response = createResponse();

            await updateProfile(
                createRequest({
                    body: { profile: { website: "javascript:alert(1)" } },
                }),
                response
            );

            expect(response.statusCode).to.equal(400);
            expect(response.body.message).to.match(/HTTP or HTTPS/i);
            expect(update.called).to.equal(false);
        });

        it("rejects non-object profile details before writing", async () => {
            const update = sinon.stub(User, "findByIdAndUpdate");
            const response = createResponse();

            await updateProfile(createRequest({ body: { profile: ["bio"] } }), response);

            expect(response.statusCode).to.equal(400);
            expect(response.body.message).to.match(/object/i);
            expect(update.called).to.equal(false);
        });

        it("validates preferences before writing", async () => {
            const update = sinon.stub(User, "findByIdAndUpdate");
            const response = createResponse();

            await updateProfile(
                createRequest({ body: { preferences: { theme: "unknown" } } }),
                response
            );

            expect(response.statusCode).to.equal(400);
            expect(response.body.message).to.equal("Invalid theme");
            expect(update.called).to.equal(false);
        });

        it("trims and persists allowed profile fields for the authenticated user", async () => {
            const userId = "64b000000000000000000001";
            const updatedUser = {
                _id: userId,
                name: "Ada Lovelace",
                email: "ada@example.com",
                profile: { bio: "Mathematician", website: "https://example.com" },
                preferences: { theme: "light", defaultView: "notes" },
            };
            const update = sinon.stub(User, "findByIdAndUpdate").resolves(updatedUser);
            const response = createResponse();

            await updateProfile(
                createRequest({
                    user: { _id: userId },
                    body: {
                        name: "  Ada Lovelace  ",
                        profile: {
                            bio: "  Mathematician  ",
                            website: " https://example.com ",
                        },
                    },
                }),
                response
            );

            expect(update.firstCall.args).to.deep.equal([
                userId,
                {
                    $set: {
                        name: "Ada Lovelace",
                        "profile.bio": "Mathematician",
                        "profile.website": "https://example.com",
                    },
                },
                { new: true, runValidators: true },
            ]);
            expect(response.statusCode).to.equal(200);
            expect(response.body.data.email).to.equal("ada@example.com");
            expect(response.body.data).not.to.have.property("password");
        });

        it("does not expose database failures to the client", async () => {
            sinon.stub(User, "findByIdAndUpdate").rejects(
                new Error("private database detail")
            );
            const response = createResponse();

            await updateProfile(
                createRequest({ body: { profile: { bio: "Updated" } } }),
                response
            );

            expect(response.statusCode).to.equal(500);
            expect(response.body.message).to.equal("Failed to update profile.");
            expect(JSON.stringify(response.body)).not.to.include("private database detail");
        });
    });
});
