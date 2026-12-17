import express from "express";

import {
    createNote,
    getAllNotes,
    getNoteStats,
    getNoteById,
    updateNote,
    togglePinNote,
    toggleArchiveNote,
    moveNoteToFolder,
    restoreNote,
    deleteNote,
    permanentDeleteNote,
} from "../controllers/note.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// Note statistics (must come before /:id)
router.get("/stats", getNoteStats);

// Create note
router.post("/", createNote);

// Get all notes
router.get("/", getAllNotes);

// Get one note
router.get("/:id", getNoteById);

// Update note
router.put("/:id", updateNote);
router.patch("/:id", updateNote);

// Pin, archive, move to folder, restore
router.patch("/:id/pin", togglePinNote);
router.patch("/:id/archive", toggleArchiveNote);
router.patch("/:id/move", moveNoteToFolder);
router.patch("/:id/restore", restoreNote);

// Permanent delete & move to trash
router.delete("/:id/permanent", permanentDeleteNote);
router.delete("/:id", deleteNote);

export default router;
