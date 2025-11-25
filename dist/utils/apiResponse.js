"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.successResponse = successResponse;
exports.errorResponse = errorResponse;
function successResponse(data, message = "success") {
    return { status: "success", message, data };
}
function errorResponse(message, code = 400) {
    return { status: "error", message, code };
}
