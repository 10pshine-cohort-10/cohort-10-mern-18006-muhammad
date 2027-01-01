import { expect } from "chai";
import sinon from "sinon";
import logger from "../../utils/logger.js";
import { AppError, errorHandler, notFound } from "../../middleware/error.middleware.js";
import { createRequest, createResponse } from "../helpers/http.js";

describe("global error middleware", () => {
    let originalNodeEnvironment;

    beforeEach(() => {
        originalNodeEnvironment = process.env.NODE_ENV;
        process.env.NODE_ENV = "production";
    });

    afterEach(() => {
        process.env.NODE_ENV = originalNodeEnvironment;
        sinon.restore();
    });

    it("returns safe client errors for malformed and oversized request bodies", () => {
        const malformed = new SyntaxError("parser internals");
        malformed.type = "entity.parse.failed";
        const malformedResponse = createResponse();
        errorHandler(malformed, createRequest(), malformedResponse, sinon.spy());

        const oversized = new Error("payload internals");
        oversized.type = "entity.too.large";
        const oversizedResponse = createResponse();
        errorHandler(oversized, createRequest(), oversizedResponse, sinon.spy());

        expect(malformedResponse.statusCode).to.equal(400);
        expect(malformedResponse.body.message).to.equal(
            "Request body must contain valid JSON"
        );
        expect(JSON.stringify(malformedResponse.body)).not.to.include("parser internals");
        expect(oversizedResponse.statusCode).to.equal(413);
        expect(oversizedResponse.body.message).to.equal("Request body is too large");
        expect(JSON.stringify(oversizedResponse.body)).not.to.include("payload internals");
    });

    it("does not trust arbitrary error status fields or expose internal messages", () => {
        const error = new Error("database password was rejected");
        error.statusCode = 401;
        const response = createResponse();
        const logError = sinon.stub(logger, "error");

        errorHandler(error, createRequest(), response, sinon.spy());

        expect(response.statusCode).to.equal(500);
        expect(response.body.message).to.equal("Internal server error");
        expect(response.body).not.to.have.property("stack");
        expect(JSON.stringify(response.body)).not.to.include("database password");
        expect(logError.calledOnce).to.equal(true);
        expect(logError.firstCall.args[0].err).to.equal(error);
    });

    it("returns operational errors with their safe status and message", () => {
        const response = createResponse();

        errorHandler(
            new AppError("Invalid request", 422),
            createRequest(),
            response,
            sinon.spy()
        );

        expect(response.statusCode).to.equal(422);
        expect(response.body).to.deep.equal({
            success: false,
            status: "fail",
            message: "Invalid request",
        });
    });

    it("passes errors onward when response headers have already been sent", () => {
        const error = new Error("late failure");
        const response = { headersSent: true };
        const next = sinon.spy();

        errorHandler(error, createRequest(), response, next);

        expect(next.calledOnceWithExactly(error)).to.equal(true);
    });

    it("does not echo query parameters in not-found errors", () => {
        const request = {
            method: "GET",
            path: "/private-route",
            originalUrl: "/private-route?token=secret",
        };
        let forwardedError;

        notFound(request, {}, (error) => {
            forwardedError = error;
        });

        expect(forwardedError).to.be.instanceOf(AppError);
        expect(forwardedError.message).to.equal("Route not found: GET /private-route");
        expect(forwardedError.message).not.to.include("secret");
    });
});
