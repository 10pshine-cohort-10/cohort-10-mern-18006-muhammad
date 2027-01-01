import mongoose from "mongoose";
import config from "./config.js";
import User from "../models/user.model.js";
import logger from "../utils/logger.js";

async function connectionDB() {
    try {
        const conn = await mongoose.connect(config.MONGO_URI);
        logger.info(
            { host: conn.connection.host },
            "MongoDB connected successfully"
        );

        // Drop stale username_1 unique index if left over from an earlier schema
        try {
            const indexes = await User.collection.indexes();
            if (indexes.some((index) => index.name === "username_1")) {
                await User.collection.dropIndex("username_1");
                logger.info("Dropped stale username index from users collection");
            }
        } catch (indexError) {
            if (indexError.codeName !== "NamespaceNotFound" && indexError.code !== 26 && indexError.code !== 27) {
                logger.warn(
                    { err: indexError },
                    "User index check was skipped"
                );
            }
        }

        return conn;
    } catch (error) {
        logger.error({ err: error }, "Database connection failed");
        throw error;
    }
}

export default connectionDB;
