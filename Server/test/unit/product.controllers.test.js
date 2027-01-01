import { expect } from "chai";
import sinon from "sinon";
import { createNotebook } from "../../controllers/notebook.controller.js";
import { createTag } from "../../controllers/tag.controller.js";
import { createTask } from "../../controllers/task.controller.js";
import Notebook from "../../models/notebook.model.js";
import Tag from "../../models/tag.model.js";
import Task from "../../models/task.model.js";
import { createRequest, createResponse } from "../helpers/http.js";

describe("notebook, tag, and task controllers", () => {
    afterEach(() => sinon.restore());

    it("rejects invalid notebook colors before querying or writing", async () => {
        const findOne = sinon.stub(Notebook, "findOne");
        const create = sinon.stub(Notebook, "create");
        const response = createResponse();

        await createNotebook(
            createRequest({ body: { name: "Work", color: "red" } }),
            response
        );

        expect(response.statusCode).to.equal(400);
        expect(response.body.message).to.match(/hex color/i);
        expect(findOne.called).to.equal(false);
        expect(create.called).to.equal(false);
    });

    it("returns conflict for an existing notebook owned by the same user", async () => {
        const userId = "64b000000000000000000001";
        const findOne = sinon.stub(Notebook, "findOne").resolves({ _id: "existing" });
        const create = sinon.stub(Notebook, "create");
        const response = createResponse();

        await createNotebook(
            createRequest({
                user: { _id: userId },
                body: { name: "  Work  " },
            }),
            response
        );

        expect(findOne.firstCall.args[0]).to.deep.equal({
            userId,
            name: "Work",
        });
        expect(response.statusCode).to.equal(409);
        expect(create.called).to.equal(false);
    });

    it("normalizes tag names and scopes the write to the authenticated user", async () => {
        const userId = "64b000000000000000000001";
        const createdTag = { _id: "64b000000000000000000002" };
        sinon.stub(Tag, "findOne").resolves(null);
        const create = sinon.stub(Tag, "create").resolves(createdTag);
        const response = createResponse();

        await createTag(
            createRequest({
                user: { _id: userId },
                body: { name: "  Personal  " },
            }),
            response
        );

        expect(create.firstCall.args[0]).to.deep.equal({
            userId,
            name: "Personal",
            normalizedName: "personal",
            color: "#F97316",
        });
        expect(response.statusCode).to.equal(201);
    });

    it("rejects invalid task status and priority before persistence", async () => {
        const create = sinon.stub(Task, "create");
        const invalidStatusResponse = createResponse();

        await createTask(
            createRequest({ body: { title: "Task", status: "finished" } }),
            invalidStatusResponse
        );

        const invalidPriorityResponse = createResponse();
        await createTask(
            createRequest({ body: { title: "Task", priority: "blocker" } }),
            invalidPriorityResponse
        );

        expect(invalidStatusResponse.statusCode).to.equal(400);
        expect(invalidStatusResponse.body.message).to.equal("Invalid task status");
        expect(invalidPriorityResponse.statusCode).to.equal(400);
        expect(invalidPriorityResponse.body.message).to.equal("Invalid task priority");
        expect(create.called).to.equal(false);
    });
});
