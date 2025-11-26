"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = exports.register = void 0;
const asyncHandler_1 = require("../../utils/asyncHandler");
const auth_service_1 = require("./auth.service");
const apiResponse_1 = require("../../utils/apiResponse");
const AppError_1 = require("../../utils/AppError");
exports.register = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { fullName, email, phone, username, password, dateOfBirth, role, brokerCode, } = req.body;
    if (!fullName || !email || !username || !password || !dateOfBirth) {
        throw new AppError_1.AppError("Missing required fields", 400);
    }
    const result = await auth_service_1.authService.register({
        fullName,
        email,
        phone,
        username,
        password,
        dateOfBirth,
        role,
        brokerCode,
    });
    res.status(201).json((0, apiResponse_1.successResponse)({
        token: result.token,
        user: result.user,
    }, "Registration successful"));
});
exports.login = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        throw new AppError_1.AppError("Email and password are required", 400);
    }
    const result = await auth_service_1.authService.login({ email, password });
    res.json((0, apiResponse_1.successResponse)({
        token: result.token,
        user: result.user,
    }, "Login successful"));
});
