import logger from "../utils/logger.js";

export const requestLogger = (req, res, next) => {
    const startedAt = process.hrtime.bigint();

    res.on("finish", () => {
        const responseTimeMs = Number(
            process.hrtime.bigint() - startedAt
        ) / 1e6;
        const fields = {
            method: req.method,
            path: req.originalUrl.split("?")[0],
            statusCode: res.statusCode,
            responseTimeMs: Number(responseTimeMs.toFixed(2)),
        };

        if (res.statusCode >= 500) {
            logger.error(fields, "HTTP request failed");
        } else if (res.statusCode >= 400) {
            logger.warn(fields, "HTTP request completed with a client error");
        } else {
            logger.info(fields, "HTTP request completed");
        }
    });

    next();
};
