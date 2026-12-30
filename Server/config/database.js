import mongoose from "mongoose";
import config from "./config.js";
import User from "../models/user.model.js";

async function connectionDB() {
    try {
        const conn = await mongoose.connect(config.MONGO_URI);
        console.log(`MongoDB Connected successfully: ${conn.connection.host}`);

        // Drop stale username_1 unique index if left over from an earlier schema
        try {
            const indexes = await User.collection.indexes();
            if (indexes.some((index) => index.name === "username_1")) {
                await User.collection.dropIndex("username_1");
                console.log("Dropped stale username_1 index on users collection");
            }
        } catch (indexError) {
            if (indexError.codeName !== "NamespaceNotFound" && indexError.code !== 26 && indexError.code !== 27) {
                console.warn("User index check skipped:", indexError.message);
            }
        }

        return conn;
    } catch (error) {
        console.error(`Database connection error: ${error.message}`);
        throw error;
    }
}

export default connectionDB;
