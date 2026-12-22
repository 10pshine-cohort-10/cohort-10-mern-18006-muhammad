import pino from "pino";

const loggerOptions = {
    level: process.env.LOG_LEVEL || (
        process.env.NODE_ENV === "production" ? "info" : "debug"
    ),
};

if (process.env.NODE_ENV !== "production" && process.stdout.isTTY) {
    loggerOptions.transport = {
        target: "pino-pretty",
        options: {
            colorize: true,
            ignore: "pid,hostname",
            translateTime: "SYS:standard",
        },
    };
}

const logger = pino(loggerOptions);

export default logger;
