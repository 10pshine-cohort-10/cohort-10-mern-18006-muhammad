import mongoose from "mongoose";
import Note from "../models/note.model.js";
import Notebook from "../models/notebook.model.js";
import Tag from "../models/tag.model.js";

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const ALLOWED_STATUSES = ["active", "archived", "trash"];
const SAFE_IMAGE_SOURCE_RE = /^(https?:\/\/|\/uploads\/)/i;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Strip dangerous executable HTML tags/handlers while preserving rich-text formatting
const sanitizeNoteHtml = (html) => {
    if (typeof html !== "string") return "";
    return html
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
        .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
        .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .replace(/javascript:/gi, "")
        .replace(/<img\b([^>]*)>/gi, (_, attributes) => {
            const sourceMatch = attributes.match(
                /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
            );
            const altMatch = attributes.match(
                /\balt\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
            );
            const source = (
                sourceMatch?.[1] ??
                sourceMatch?.[2] ??
                sourceMatch?.[3] ??
                ""
            ).trim();

            if (!SAFE_IMAGE_SOURCE_RE.test(source)) return "";

            const alt = (
                altMatch?.[1] ??
                altMatch?.[2] ??
                altMatch?.[3] ??
                ""
            )
                .replace(/&/g, "&amp;")
                .replace(/"/g, "&quot;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;");
            return `<img src="${source}" alt="${alt}">`;
        });
};

const validateReferences = async (userId, folderOrNotebookId, tags) => {
    let normalizedNotebookId = folderOrNotebookId;
    if (folderOrNotebookId === "" || folderOrNotebookId === "none") {
        normalizedNotebookId = null;
    }

    if (normalizedNotebookId !== undefined && normalizedNotebookId !== null) {
        if (!mongoose.isValidObjectId(normalizedNotebookId)) {
            return { error: "Invalid folder ID" };
        }

        const folder = await Notebook.findOne({
            _id: normalizedNotebookId,
            userId,
        });

        if (!folder) {
            return { error: "Folder not found" };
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
            folderId,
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

        const targetFolderId =
            folderId !== undefined ? folderId : notebookId;

        const refCheck = await validateReferences(
            req.user._id,
            targetFolderId,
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
            content: sanitizeNoteHtml(content),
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

// 2 -> GET ALL USER NOTES (with search, status, pinned, and folder filtering)
export const getAllNotes = async (req, res) => {
    try {
        const {
            status = "active",
            search,
            q,
            notebookId,
            folderId,
            isPinned,
            isFavorite,
        } = req.query;

        const filter = {
            userId: req.user._id,
        };

        if (status !== "all") {
            if (!ALLOWED_STATUSES.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid note status filter",
                });
            }
            filter.status = status;
        }

        const targetFolderId = folderId ?? notebookId;
        if (targetFolderId) {
            if (targetFolderId === "none") {
                filter.notebookId = null;
            } else if (!mongoose.isValidObjectId(targetFolderId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid folder ID",
                });
            } else {
                filter.notebookId = targetFolderId;
            }
        }

        if (isPinned === "true" || isPinned === "false") {
            filter.isPinned = isPinned === "true";
        }

        if (isFavorite === "true" || isFavorite === "false") {
            filter.isFavorite = isFavorite === "true";
        }

        const searchTerm = String(search ?? q ?? "").trim();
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

// 3 -> GET NOTE STATS
export const getNoteStats = async (req, res) => {
    try {
        const userId = new mongoose.Types.ObjectId(req.user._id);

        const [statusAgg, pinnedCount] = await Promise.all([
            Note.aggregate([
                { $match: { userId } },
                { $group: { _id: "$status", count: { $sum: 1 } } },
            ]),
            Note.countDocuments({ userId, status: "active", isPinned: true }),
        ]);

        const counts = { active: 0, archived: 0, trash: 0 };
        statusAgg.forEach((item) => {
            if (Object.hasOwn(counts, item._id)) {
                counts[item._id] = item.count;
            }
        });

        return res.status(200).json({
            success: true,
            data: {
                total: counts.active + counts.archived + counts.trash,
                active: counts.active,
                archived: counts.archived,
                trash: counts.trash,
                pinned: pinnedCount,
            },
        });
    } catch (error) {
        console.error("getNoteStats error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve note statistics",
        });
    }
};

// 4 -> GET NOTE BY ID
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

// 5 -> UPDATE NOTE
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
            folderId,
            color,
            isPinned,
            isFavorite,
            status,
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
            updates.content = sanitizeNoteHtml(content);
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

        if (status !== undefined) {
            if (!ALLOWED_STATUSES.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid note status",
                });
            }
            updates.status = status;
            updates.trashedAt = status === "trash" ? new Date() : null;
            if (status !== "active") {
                updates.isPinned = false;
            }
        }

        const targetFolderId =
            folderId !== undefined ? folderId : notebookId;

        if (targetFolderId !== undefined || tags !== undefined) {
            const refCheck = await validateReferences(
                req.user._id,
                targetFolderId,
                tags
            );
            if (refCheck.error) {
                return res.status(400).json({
                    success: false,
                    message: refCheck.error,
                });
            }
            if (targetFolderId !== undefined) {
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

// 6 -> TOGGLE PIN NOTE
export const togglePinNote = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID",
            });
        }

        const note = await Note.findOne({ _id: id, userId: req.user._id });
        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found",
            });
        }

        note.isPinned =
            req.body?.isPinned !== undefined
                ? Boolean(req.body.isPinned)
                : !note.isPinned;
        await note.save();
        await note.populate("tags", "name color");
        await note.populate("notebookId", "name color");

        return res.status(200).json({
            success: true,
            message: note.isPinned ? "Note pinned" : "Note unpinned",
            data: note,
        });
    } catch (error) {
        console.error("togglePinNote error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to toggle pin",
        });
    }
};

// 7 -> ARCHIVE / UNARCHIVE NOTE
export const toggleArchiveNote = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID",
            });
        }

        const note = await Note.findOne({ _id: id, userId: req.user._id });
        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found",
            });
        }

        note.status = note.status === "archived" ? "active" : "archived";
        if (note.status === "archived") {
            note.isPinned = false;
        }
        note.trashedAt = null;
        await note.save();
        await note.populate("tags", "name color");
        await note.populate("notebookId", "name color");

        return res.status(200).json({
            success: true,
            message:
                note.status === "archived"
                    ? "Note archived"
                    : "Note unarchived",
            data: note,
        });
    } catch (error) {
        console.error("toggleArchiveNote error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update archive status",
        });
    }
};

// 8 -> MOVE NOTE INTO A FOLDER
export const moveNoteToFolder = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID",
            });
        }

        const targetFolderId =
            req.body?.folderId !== undefined
                ? req.body.folderId
                : req.body?.notebookId;

        const refCheck = await validateReferences(
            req.user._id,
            targetFolderId ?? null
        );
        if (refCheck.error) {
            return res.status(400).json({
                success: false,
                message: refCheck.error,
            });
        }

        const note = await Note.findOneAndUpdate(
            { _id: id, userId: req.user._id },
            { $set: { notebookId: refCheck.notebookId ?? null } },
            { new: true }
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
            message: note.notebookId
                ? `Note moved to folder "${note.notebookId.name}"`
                : "Note removed from folder",
            data: note,
        });
    } catch (error) {
        console.error("moveNoteToFolder error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to move note to folder",
        });
    }
};

// 9 -> RESTORE NOTE FROM TRASH / ARCHIVE
export const restoreNote = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID",
            });
        }

        const note = await Note.findOneAndUpdate(
            { _id: id, userId: req.user._id },
            { status: "active", trashedAt: null },
            { new: true }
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
            message: "Note restored",
            data: note,
        });
    } catch (error) {
        console.error("restoreNote error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to restore note",
        });
    }
};

// 10 -> DELETE NOTE (Moves to Trash)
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
            message: "Note moved to trash",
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

// 11 -> PERMANENT DELETE NOTE
export const permanentDeleteNote = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid note ID",
            });
        }

        const note = await Note.findOneAndDelete({
            _id: id,
            userId: req.user._id,
        });

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Note permanently deleted",
        });
    } catch (error) {
        console.error("permanentDeleteNote error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete note permanently",
        });
    }
};
