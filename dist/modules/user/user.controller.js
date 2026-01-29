"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateUserMembership = exports.getUserById = exports.listUsers = exports.deactivateMe = exports.unlinkMyAccount = exports.linkMyAccount = exports.getMyLinkedAccounts = exports.updateMySettings = exports.updateMe = exports.getMe = void 0;
const asyncHandler_1 = require("../../utils/asyncHandler");
const user_service_1 = require("./user.service");
const apiResponse_1 = require("../../utils/apiResponse");
const AppError_1 = require("../../utils/AppError");
// ----- current user -----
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
        avatarUrl: req.body.avatarUrl,
        dateOfBirth: req.body.dateOfBirth
            ? new Date(req.body.dateOfBirth)
            : undefined,
    };
    const user = await user_service_1.userService.updateProfile(req.user.id, updates);
    res.json((0, apiResponse_1.successResponse)(user, "Profile updated"));
});
// Account settings (theme + language)
exports.updateMySettings = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const settings = {
        theme: req.body.theme,
        language: req.body.language,
    };
    const user = await user_service_1.userService.updateSettings(req.user.id, settings);
    res.json((0, apiResponse_1.successResponse)(user, "Settings updated"));
});
// Linked accounts
exports.getMyLinkedAccounts = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const accounts = await user_service_1.userService.getLinkedAccounts(req.user.id);
    res.json((0, apiResponse_1.successResponse)(accounts, "Linked accounts fetched"));
});
exports.linkMyAccount = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const { provider, providerId, email } = req.body;
    if (!provider || !providerId) {
        throw new AppError_1.AppError("Provider and providerId are required", 400);
    }
    const accounts = await user_service_1.userService.linkAccount(req.user.id, {
        provider,
        providerId,
        email,
    });
    if (!accounts) {
        throw new AppError_1.AppError("User not found", 404);
    }
    res.json((0, apiResponse_1.successResponse)(accounts, "Account linked"));
});
exports.unlinkMyAccount = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const provider = req.params.provider;
    const accounts = await user_service_1.userService.unlinkAccount(req.user.id, provider);
    if (!accounts) {
        throw new AppError_1.AppError("User not found", 404);
    }
    res.json((0, apiResponse_1.successResponse)(accounts, "Account unlinked"));
});
// Deactivate account
exports.deactivateMe = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new AppError_1.AppError("Unauthorized", 401);
    }
    const user = await user_service_1.userService.deactivate(req.user.id);
    if (!user) {
        throw new AppError_1.AppError("User not found", 404);
    }
    res.json((0, apiResponse_1.successResponse)(user, "Account deactivated"));
});
// ----- admin -----
exports.listUsers = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const role = req.query.role || undefined;
    const membershipTier = req.query.membershipTier || undefined;
    const result = await user_service_1.userService.listUsers({
        page,
        limit,
        role,
        membershipTier,
    });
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
    const membershipTier = req.body
        .membershipTier;
    if (!membershipTier || !["free", "paid", "vip"].includes(membershipTier)) {
        throw new AppError_1.AppError("Invalid membership tier", 400);
    }
    const user = await user_service_1.userService.updateMembership(req.params.id, membershipTier);
    if (!user) {
        throw new AppError_1.AppError("User not found", 404);
    }
    res.json((0, apiResponse_1.successResponse)(user, "Membership updated"));
});
