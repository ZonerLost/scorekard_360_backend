"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateUserMembership = exports.getUserById = exports.listUsers = exports.updateMe = exports.getMe = void 0;
const asyncHandler_1 = require("../../utils/asyncHandler");
const user_service_1 = require("./user.service");
const apiResponse_1 = require("../../utils/apiResponse");
const AppError_1 = require("../../utils/AppError");
exports.getMe = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const user = await user_service_1.userService.getProfile(req.user.id);
    res.json((0, apiResponse_1.successResponse)(user, "Profile fetched"));
});
exports.updateMe = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const updates = {
        fullName: req.body.fullName,
        phone: req.body.phone,
        username: req.body.username,
    };
    const user = await user_service_1.userService.updateProfile(req.user.id, updates);
    res.json((0, apiResponse_1.successResponse)(user, "Profile updated"));
});
exports.listUsers = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const role = req.query.role || undefined;
    const membershipTier = req.query.membershipTier || undefined;
    const result = await user_service_1.userService.listUsers({ page, limit, role, membershipTier });
    res.json((0, apiResponse_1.successResponse)(result, "Users fetched"));
});
exports.getUserById = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = await user_service_1.userService.getById(req.params.id);
    if (!user) {
        throw new AppError_1.AppError("User not found", 404);
    }
    res.json((0, apiResponse_1.successResponse)(user, "User fetched"));
});
exports.updateUserMembership = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const membershipTier = req.body.membershipTier;
    if (!membershipTier || !["free", "paid", "vip"].includes(membershipTier)) {
        throw new AppError_1.AppError("Invalid membership tier", 400);
    }
    const user = await user_service_1.userService.updateMembership(req.params.id, membershipTier);
    if (!user) {
        throw new AppError_1.AppError("User not found", 404);
    }
    res.json((0, apiResponse_1.successResponse)(user, "Membership updated"));
});
