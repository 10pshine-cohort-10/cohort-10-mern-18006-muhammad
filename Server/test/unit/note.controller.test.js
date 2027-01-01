import { expect } from "chai";
import sinon from "sinon";
import { createNote, getNoteById } from "../../controllers/note.controller.js";
import Note from "../../models/note.model.js";
import Tag from "../../models/tag.model.js";
import { createRequest, createResponse } from "../helpers/http.js";

describe("note controllers", () => {
    afterEach(() => sinon.restore());

    describe("createNote", () => {
        it("rejects invalid input types without creating a note", async () => {
            const create = sinon.stub(Note, "create");
            const response = createResponse();

            await createNote(createRequest({ body: { content: { html: true } } }), response);

            expect(response.statusCode).to.equal(400);
            expect(response.body.message).to.match(/content must be a string/i);
            expect(create.called).to.equal(false);
        });

        it("rejects malformed tag IDs without accessing note data", async () => {
            const create = sinon.stub(Note, "create");
            const countTags = sinon.stub(Tag, "countDocuments");
            const response = createResponse();

            await createNote(createRequest({ body: { title: "Test", tags: ["bad-id"] } }), response);

            expect(response.statusCode).to.equal(400);
            expect(response.body.message).to.match(/tag IDs are invalid/i);
            expect(countTags.called).to.equal(false);
            expect(create.called).to.equal(false);
        });

        it("sanitizes executable content and assigns the authenticated owner", async () => {
            const userId = "64b000000000000000000001";
            const createdNote = { _id: "64b000000000000000000002" };
            const create = sinon.stub(Note, "create").resolves(createdNote);
            const query = { populate: sinon.stub() };
            query.populate.returns(query);
            sinon.stub(Note, "findById").returns(query);
            const response = createResponse();

            await createNote(
                createRequest({
                    user: { _id: userId },
                    body: {
                        title: "  Safe note  ",
                        content:
                            '<p onclick="steal()">Safe</p><script>steal()</script><img src="javascript:steal()">',
                    },
                }),
                response
            );

            const savedNote = create.firstCall.args[0];
            expect(savedNote.userId).to.equal(userId);
            expect(savedNote.title).to.equal("Safe note");
            expect(savedNote.content).to.equal("<p>Safe</p>");
            expect(savedNote.content).not.to.match(/script|onclick|javascript:/i);
            expect(response.statusCode).to.equal(201);
        });
    });

    describe("getNoteById", () => {
        it("rejects malformed IDs before querying", async () => {
            const findOne = sinon.stub(Note, "findOne");
            const response = createResponse();

            await getNoteById(
                createRequest({ params: { id: "not-an-object-id" } }),
                response
            );

            expect(response.statusCode).to.equal(400);
            expect(findOne.called).to.equal(false);
        });

        it("scopes reads to the authenticated user", async () => {
            const userId = "64b000000000000000000001";
            const noteId = "64b000000000000000000002";
            const query = { populate: sinon.stub() };
            query.populate.onFirstCall().returns(query);
            query.populate.onSecondCall().returns(null);
            const findOne = sinon.stub(Note, "findOne").returns(query);
            const response = createResponse();

            await getNoteById(
                createRequest({
                    user: { _id: userId },
                    params: { id: noteId },
                }),
                response
            );

            expect(findOne.firstCall.args[0]).to.deep.equal({
                _id: noteId,
                userId,
            });
            expect(response.statusCode).to.equal(404);
            expect(response.body.message).to.equal("Note not found");
        });
    });
});
