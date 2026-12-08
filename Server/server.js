import app from "./src/app.js";
import connectionDB from "./config/database.js";
import config from "./config/config.js";

const PORT = config.PORT || process.env.PORT || 5000;

async function startServer() {
    try {
        await connectionDB();
        app.listen(PORT, () => {
            console.log(`Server is running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error(
            "Failed to start server due to Database connection failure:",
            error.message
        );
        process.exit(1);
    }
}

process.on("SIGINT", async () => {
    console.log("\nGracefully shutting down server...");
    process.exit(0);
});

startServer();
