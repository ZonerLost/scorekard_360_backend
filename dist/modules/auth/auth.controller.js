"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logout = exports.resetPassword = exports.forgotPassword = exports.changePassword = exports.login = exports.register = void 0;
const asyncHandler_1 = require("../../utils/asyncHandler");
const auth_service_1 = require("./auth.service");
const apiResponse_1 = require("../../utils/apiResponse");
const AppError_1 = require("../../utils/AppError");
const env_1 = require("../../config/env");
const emailService_1 = require("../../utils/emailService");
const notification_service_1 = require("../notifications/notification.service");
exports.register = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { email, username, password, role, brokerCode } = req.body;
    if (!email || !username || !password) {
        throw new AppError_1.AppError("Missing required fields", 400);
    }
    const result = await auth_service_1.authService.register({
        email,
        username,
        password,
        role,
        brokerCode,
    });
    res.status(201).json((0, apiResponse_1.successResponse)({
        token: result.token,
        user: result.user,
    }, "Registration successful"));
    const userId = result.userId;
    const membershipTier = typeof result.user === "object" &&
        result.user !== null &&
        "membershipTier" in result.user &&
        typeof result.user.membershipTier === "string"
        ? String(result.user.membershipTier)
        : "free";
    setImmediate(() => {
        notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyUser(userId, {
            type: "system",
            level: "success",
            title: "Welcome to SSL",
            message: "Your account is ready. Start exploring Events, Coaching, and Discounts.",
            dedupeKey: `auth:welcome:${userId}`,
        }, { ignoreDuplicate: true }), `auth:welcome:${userId}`);
        notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyAdmins({
            type: "system",
            level: "info",
            title: "New user signup",
            message: `New signup: ${username} (${email}) • tier: ${membershipTier}`,
            data: { userId, email, username, membershipTier },
            dedupeKey: `admin:new-user:${userId}`,
        }), `admin:new-user:${userId}`);
        if (result.referral) {
            const referral = result.referral;
            notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyUser(userId, {
                type: "broker",
                level: "info",
                title: "Referral applied",
                message: "Your referral was applied successfully. Welcome to SSL!",
                dedupeKey: `broker:referral-applied:${userId}`,
            }, { ignoreDuplicate: true }), `broker:referral-applied:${userId}`);
            notification_service_1.notificationService.fireAndForget(notification_service_1.notificationService.notifyUser(referral.brokerUserId, {
                type: "broker",
                level: "success",
                title: "New referral earned",
                message: `You earned $${referral.amount} from a new referral.`,
                data: { newUserId: referral.newUserId, amount: referral.amount },
                dedupeKey: `broker:referral-earned:${referral.brokerProfileId}:${referral.newUserId}`,
            }, { ignoreDuplicate: true }), `broker:referral-earned:${referral.brokerProfileId}:${referral.newUserId}`);
        }
    });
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
// Change password (Account Settings → Change Password)
exports.changePassword = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
        throw new AppError_1.AppError("Current and new password are required", 400);
    }
    await auth_service_1.authService.changePassword(req.user.id, {
        currentPassword,
        newPassword,
    });
    res.json((0, apiResponse_1.successResponse)(null, "Password changed successfully"));
});
// ---------- NEW: FORGOT + RESET PASSWORD ----------
exports.forgotPassword = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { email } = req.body;
    if (!email) {
        throw new AppError_1.AppError("Email is required", 400);
    }
    const resetToken = await auth_service_1.authService.requestPasswordReset(email);
    // For security, always respond success even if user not found
    if (resetToken) {
        const resetUrl = `${env_1.env.frontendUrl}/reset-password?token=${resetToken}`;
        await emailService_1.emailService.sendPasswordResetEmail(email, resetUrl);
    }
    res.json((0, apiResponse_1.successResponse)(null, "If an account with that email exists, a password reset link has been sent"));
});
exports.resetPassword = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { token, password } = req.body;
    if (!token || !password) {
        throw new AppError_1.AppError("Token and new password are required", 400);
    }
    const result = await auth_service_1.authService.resetPassword({ token, password });
    res.json((0, apiResponse_1.successResponse)({
        token: result.token,
        user: result.user,
    }, "Password has been reset"));
});
// Logout (Profile → Log Out)
exports.logout = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    // JWT logout is handled on the client by dropping the token
    res.json((0, apiResponse_1.successResponse)(null, "Logged out"));
});
