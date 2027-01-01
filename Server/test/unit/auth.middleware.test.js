import { expect } from "chai";
import jwt from "jsonwebtoken";
import sinon from "sinon";
import config from "../../config/config.js";
import { protect } from "../../middleware/auth.middleware.js";
import User from "../../models/user.model.js";
import { createRequest, createResponse } from "../helpers/http.js";

describe("authentication middleware", () => {
    afterEach(() => sinon.restore());

    it("rejects a request without a bearer token", async () => {
        const response = createResponse();
        const next = sinon.spy();
        const findById = sinon.stub(User, "findById");

        await protect(createRequest(), response, next);

        expect(response.statusCode).to.equal(401);
        expect(response.body.message).to.match(/login first/i);
        expect(findById.called).to.equal(false);
        expect(next.called).to.equal(false);
    });

    it("rejects malformed and expired tokens before looking up a user", async () => {
        const findById = sinon.stub(User, "findById");
        const next = sinon.spy();
        const malformedResponse = createResponse();

        await protect(
            createRequest({ headers: { authorization: "Bearer broken.token" } }),
            malformedResponse,
            next
        );

        const expiredResponse = createResponse();
        const expiredToken = jwt.sign(
            { id: "64b000000000000000000001" },
            config.JWT_SECRET,
            { expiresIn: "-1s" }
        );
        await protect(
            createRequest({
                headers: { authorization: `Bearer ${expiredToken}` },
            }),
            expiredResponse,
            next
        );

        expect(malformedResponse.statusCode).to.equal(401);
        expect(malformedResponse.body.message).to.match(/invalid/i);
        expect(expiredResponse.statusCode).to.equal(401);
        expect(expiredResponse.body.message).to.match(/expired/i);
        expect(findById.called).to.equal(false);
        expect(next.called).to.equal(false);
    });

    it("rejects valid tokens for missing or disabled users", async () => {
        const findById = sinon.stub(User, "findById");
        const token = jwt.sign(
            { id: "64b000000000000000000001" },
            config.JWT_SECRET
        );
        const request = createRequest({
            headers: { authorization: `Bearer ${token}` },
        });
        const next = sinon.spy();

        findById.onFirstCall().resolves(null);
        findById.onSecondCall().resolves({ isActive: false });

        const missingUserResponse = createResponse();
        await protect(request, missingUserResponse, next);
        const disabledUserResponse = createResponse();
        await protect(request, disabledUserResponse, next);

        expect(missingUserResponse.statusCode).to.equal(401);
        expect(disabledUserResponse.statusCode).to.equal(403);
        expect(next.called).to.equal(false);
    });

    it("attaches the active user and calls next", async () => {
        const user = { _id: "64b000000000000000000001", isActive: true };
        sinon.stub(User, "findById").resolves(user);
        const token = jwt.sign({ id: user._id }, config.JWT_SECRET);
        const request = createRequest({
            headers: { authorization: `Bearer ${token}` },
        });
        const next = sinon.spy();

        await protect(request, createResponse(), next);

        expect(request.user).to.equal(user);
        expect(next.calledOnce).to.equal(true);
    });

    it("returns a safe server error when user lookup fails", async () => {
        sinon.stub(User, "findById").rejects(new Error("private database detail"));
        const response = createResponse();
        const token = jwt.sign(
            { id: "64b000000000000000000001" },
            config.JWT_SECRET
        );

        await protect(
            createRequest({
                headers: { authorization: `Bearer ${token}` },
            }),
            response,
            sinon.spy()
        );

        expect(response.statusCode).to.equal(500);
        expect(response.body.message).to.equal("Authentication failed");
        expect(JSON.stringify(response.body)).not.to.include("private database detail");
    });
});
