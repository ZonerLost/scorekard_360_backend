"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
function errorHandler(err, req, res, 
// eslint-disable-next-line @typescript-eslint/no-unused-vars
_next) {
    const statusCode = err.statusCode || 500;
    const message = err.message || "Internal server error";
    if (process.env.NODE_ENV !== "production") {
        console.error(err);
    }
    res.status(statusCode).json({
        status: "error",
        message,
    });
}
