import mongoose from "mongoose";
import Note from "../models/note.model.js";
import Notebook from "../models/notebook.model.js";
import Tag from "../models/tag.model.js";

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validateReferences = async (userId, notebookId, tags) => {
    let normalizedNotebookId = notebookId;
    if (notebookId === "") {
        normalizedNotebookId = null;
    }

    if (normalizedNotebookId !== undefined && normalizedNotebookId !== null) {
        if (!mongoose.isValidObjectId(normalizedNotebookId)) {
            return { error: "Invalid notebook ID" };
        }

        const notebook = await Notebook.findOne({
            _id: normalizedNotebookId,
            userId,
        });

        if (!notebook) {
            return { error: "Notebook not found" };
        }
    }

    let normalizedTags = tags;
    if (tags !== undefined) {
        if (!Array.isArray(tags)) {
            return { error: "Tags must be an array" };
        }

        if (tags.some((id) => !mongoose.isValidObjectId(id))) {
            return { error: "One or more tag IDs are invalid" };
        }

        const uniqueIds = [...new Set(tags.map(String))];
        if (uniqueIds.length > 0) {
            const count = await Tag.countDocuments({
                _id: { $in: uniqueIds },
                userId,
            });
            if (count !== uniqueIds.length) {
                return { error: "One or more tags not found" };
            }
        }
        normalizedTags = uniqueIds;
    }

    return {
        notebookId: normalizedNotebookId,
        tags: normalizedTags,
    };
};

// 1 -> CREATE NOTE
export const createNote = async (req, res) => {
    try {
        const {
            title,
            content = "",
            tags,
            notebookId,
            color = "#FFFFFF",
            isPinned = false,
            isFavorite = false,
        } = req.body || {};

        if (title !== undefined && typeof title !== "string") {
            return res.status(400).json({
                success: false,
                message: "Note title must be a string",
            });
        }

        const trimmedTitle =
            typeof title === "string" && title.trim()
                ? title.trim()
                : "Untitled Note";

        if (trimmedTitle.length > 200) {
            return res.status(400).json({
                success: false,
                message: "Note title cannot exceed 200 characters",
            });
        }

        if (typeof content !== "string") {
            return res.status(400).json({
                success: false,
                message: "Note content must be a string",
            });
        }

        if (
            color !== undefined &&
            (typeof color !== "string" || !HEX_COLOR_RE.test(color))
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid hex color",
            });
        }

        const refCheck = await validateReferences(
            req.user._id,
            notebookId,
            tags
        );
        if (refCheck.error) {
            return res.status(400).json({
                success: false,
                message: refCheck.error,
            });
        }

        const note = await Note.create({
            userId: req.user._id,
            title: trimmedTitle,
            content,
            tags: refCheck.tags ?? [],
            notebookId: refCheck.notebookId ?? null,
            color,
            isPinned: Boolean(isPinned),
            isFavorite: Boolean(isFavorite),
        });

        const populatedNote = await Note.findById(note._id)
            .populate("tags", "name color")
            .populate("notebookId", "name color");

        return res.status(201).json({
            success: true,
            message: "Note created successfully",
            data: populatedNote,
        });
    } catch (error) {
        console.error("createNote error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create note",
        });
    }
};

// 2 -> GET ALL USER NOTES
export const getAllNotes = async (req, res) => {
    try {
        const searchTerm = String(
            req.query.search ?? req.query.q ?? ""
        ).trim();

        const filter = {
            userId: req.user._id,
            status: "active",
        };

        if (searchTerm) {
            const regex = new RegExp(escapeRegex(searchTerm), "i");
            filter.$or = [{ title: regex }, { content: regex }];
        }

        const notes = await Note.find(filter)
            .populate("tags", "name color")
            .populate("notebookId", "name color")
            .sort({ isPinned: -1, updatedAt: -1 });

        return res.status(200).json({
            success: true,
            count: notes.length,
            data: notes,
        });
    } catch (error) {
        console.error("getAllNotes error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve notes",
        });
    }
};

// 3 -> GET NOTE BY ID
export const getNoteById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID",
            });
        }

        const note = await Note.findOne({
            _id: id,
            userId: req.user._id,
        })
            .populate("tags", "name color")
            .populate("notebookId", "name color");

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: note,
        });
    } catch (error) {
        console.error("getNoteById error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve note",
        });
    }
};

// 4 -> UPDATE NOTE
export const updateNote = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID",
            });
        }

        const {
            title,
            content,
            tags,
            notebookId,
            color,
            isPinned,
            isFavorite,
        } = req.body || {};

        const updates = {};

        if (title !== undefined) {
            if (typeof title !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Note title must be a string",
                });
            }
            const trimmedTitle = title.trim() || "Untitled Note";
            if (trimmedTitle.length > 200) {
                return res.status(400).json({
                    success: false,
                    message: "Note title cannot exceed 200 characters",
                });
            }
            updates.title = trimmedTitle;
        }

        if (content !== undefined) {
            if (typeof content !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Note content must be a string",
                });
            }
            updates.content = content;
        }

        if (color !== undefined) {
            if (typeof color !== "string" || !HEX_COLOR_RE.test(color)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid hex color",
                });
            }
            updates.color = color;
        }

        if (isPinned !== undefined) {
            updates.isPinned = Boolean(isPinned);
        }

        if (isFavorite !== undefined) {
            updates.isFavorite = Boolean(isFavorite);
        }

        if (notebookId !== undefined || tags !== undefined) {
            const refCheck = await validateReferences(
                req.user._id,
                notebookId,
                tags
            );
            if (refCheck.error) {
                return res.status(400).json({
                    success: false,
                    message: refCheck.error,
                });
            }
            if (notebookId !== undefined) {
                updates.notebookId = refCheck.notebookId;
            }
            if (tags !== undefined) {
                updates.tags = refCheck.tags;
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update",
            });
        }

        const note = await Note.findOneAndUpdate(
            {
                _id: id,
                userId: req.user._id,
                status: "active",
            },
            { $set: updates },
            {
                new: true,
                runValidators: true,
            }
        )
            .populate("tags", "name color")
            .populate("notebookId", "name color");

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Note updated successfully",
            data: note,
        });
    } catch (error) {
        console.error("updateNote error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update note",
        });
    }
};

// 5 -> DELETE NOTE (Moves to Trash)
export const deleteNote = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID",
            });
        }

        const note = await Note.findOneAndUpdate(
            {
                _id: id,
                userId: req.user._id,
                status: { $ne: "trash" },
            },
            {
                status: "trash",
                isPinned: false,
                trashedAt: new Date(),
            },
            { new: true }
        );

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Note deleted successfully",
            data: note,
        });
    } catch (error) {
        console.error("deleteNote error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete note",
        });
    }
};
