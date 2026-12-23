import { expect } from "chai";
import mongoose from "mongoose";
import Note from "../../models/note.model.js";
import Notebook from "../../models/notebook.model.js";
import Task from "../../models/task.model.js";
import User from "../../models/user.model.js";

async function captureValidationError(document) {
    try {
        await document.validate();
    } catch (error) {
        return error;
    }

    return null;
}

describe("Mongoose data access schemas", () => {
    it("normalizes user data and keeps credential fields excluded by default", async () => {
        const user = new User({
            name: "  Ada Lovelace  ",
            email: " ADA@EXAMPLE.COM ",
            password: "hashed-password",
        });

        await user.validate();

        expect(user.name).to.equal("Ada Lovelace");
        expect(user.email).to.equal("ada@example.com");
        expect(user.profile.bio).to.equal("");
        expect(User.schema.path("password").options.select).to.equal(false);
        expect(User.schema.path("recoveryKeyHash").options.select).to.equal(false);
        expect(User.schema.path("email").options.unique).to.equal(true);
    });

    it("rejects too-short names and profile fields beyond their limits", async () => {
        const shortName = new User({
            name: "A",
            email: "a@example.com",
            password: "hashed",
        });
        const oversizedBio = new User({
            name: "Valid Name",
            email: "b@example.com",
            password: "hashed",
            profile: { bio: "x".repeat(501) },
        });

        expect(await captureValidationError(shortName)).to.be.instanceOf(
            mongoose.Error.ValidationError
        );
        expect(await captureValidationError(oversizedBio)).to.be.instanceOf(
            mongoose.Error.ValidationError
        );
    });

    it("requires note ownership and rejects unsupported note states", async () => {
        const missingOwner = new Note({ title: "Private note" });
        const invalidState = new Note({
            userId: new mongoose.Types.ObjectId(),
            title: "Private note",
            status: "published",
        });

        expect(await captureValidationError(missingOwner)).to.be.instanceOf(
            mongoose.Error.ValidationError
        );
        expect(await captureValidationError(invalidState)).to.be.instanceOf(
            mongoose.Error.ValidationError
        );
        expect(Note.schema.path("encryptedContent").options.select).to.equal(false);
        expect(Note.schema.indexes().some(([fields]) => fields.userId && fields.status))
            .to.equal(true);
    });

    it("rejects invalid task priorities and notebook colors", async () => {
        const invalidTask = new Task({
            userId: new mongoose.Types.ObjectId(),
            title: "Important",
            priority: "critical",
        });
        const invalidNotebook = new Notebook({
            userId: new mongoose.Types.ObjectId(),
            name: "Work",
            color: "red",
        });

        expect(await captureValidationError(invalidTask)).to.be.instanceOf(
            mongoose.Error.ValidationError
        );
        expect(await captureValidationError(invalidNotebook)).to.be.instanceOf(
            mongoose.Error.ValidationError
        );
        expect(Notebook.schema.indexes().some(([fields, options]) =>
            fields.userId && fields.name && options.unique
        )).to.equal(true);
    });
});
