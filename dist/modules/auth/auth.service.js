"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const node_crypto_1 = __importDefault(require("node:crypto"));
const user_model_1 = require("../user/user.model");
const env_1 = require("../../config/env");
const AppError_1 = require("../../utils/AppError");
const broker_service_1 = require("../broker/broker.service");
exports.authService = {
    async register(input) {
        const existingEmail = await user_model_1.User.findOne({ email: input.email });
        if (existingEmail) {
            throw new AppError_1.AppError("Email already in use", 400);
        }
        const existingUsername = await user_model_1.User.findOne({ username: input.username });
        if (existingUsername) {
            throw new AppError_1.AppError("Username already in use", 400);
        }
        const hashedPassword = await bcrypt_1.default.hash(input.password, 10);
        const user = await user_model_1.User.create({
            email: input.email,
            username: input.username,
            password: hashedPassword,
            role: input.role && input.role !== "admin" ? input.role : "user",
            membershipTier: "free",
            // fullName / phone / dateOfBirth will be filled later via profile screen
        });
        let referral = null;
        if (input.brokerCode) {
            try {
                referral = await broker_service_1.brokerService.handleReferralOnSignup(input.brokerCode, user._id.toString());
            }
            catch (err) {
                console.error("Failed to handle referral on signup", err);
            }
        }
        const token = generateToken(user);
        return {
            token,
            user: sanitizeUser(user),
            userId: user._id.toString(),
            referral,
        };
    },
    async login(input) {
        const user = await user_model_1.User.findOne({ email: input.email });
        if (!user) {
            throw new AppError_1.AppError("Invalid credentials", 401);
        }
        const match = await bcrypt_1.default.compare(input.password, user.password);
        if (!match) {
            throw new AppError_1.AppError("Invalid credentials", 401);
        }
        if (user.status === "deactivated") {
            throw new AppError_1.AppError("Account is deactivated", 403);
        }
        const token = generateToken(user);
        return {
            token,
            user: sanitizeUser(user),
        };
    },
    async changePassword(userId, input) {
        const user = await user_model_1.User.findById(userId);
        if (!user) {
            throw new AppError_1.AppError("User not found", 404);
        }
        const match = await bcrypt_1.default.compare(input.currentPassword, user.password);
        if (!match) {
            throw new AppError_1.AppError("Current password is incorrect", 400);
        }
        user.password = await bcrypt_1.default.hash(input.newPassword, 10);
        await user.save();
    },
    // ---------- FORGOT PASSWORD FLOW ----------
    /**
     * Generates a reset token for a given email.
     * For security, this returns null if no user is found (no email enumeration).
     */
    async requestPasswordReset(email) {
        const user = await user_model_1.User.findOne({ email });
        if (!user) {
            // Don't reveal whether the email exists
            return null;
        }
        const resetToken = node_crypto_1.default.randomBytes(32).toString("hex");
        const hashedToken = node_crypto_1.default
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");
        user.passwordResetToken = hashedToken;
        user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 min
        await user.save({ validateBeforeSave: false });
        return resetToken; // raw token (for email link)
    },
    async resetPassword(input) {
        const hashedToken = node_crypto_1.default
            .createHash("sha256")
            .update(input.token)
            .digest("hex");
        const user = await user_model_1.User.findOne({
            passwordResetToken: hashedToken,
            passwordResetExpires: { $gt: new Date() },
        });
        if (!user) {
            throw new AppError_1.AppError("Token is invalid or has expired", 400);
        }
        user.password = await bcrypt_1.default.hash(input.password, 10);
        user.passwordResetToken = undefined;
        user.passwordResetExpires = undefined;
        await user.save();
        const token = generateToken(user);
        return {
            token,
            user: sanitizeUser(user),
        };
    },
};
function generateToken(user) {
    const payload = {
        id: user._id.toString(),
        role: user.role,
        membershipTier: user.membershipTier,
    };
    return jsonwebtoken_1.default.sign(payload, env_1.env.jwtSecret, {
        expiresIn: env_1.env.jwtExpiresIn,
    });
}
function sanitizeUser(user) {
    const obj = user.toObject();
    delete obj.password;
    return obj;
}
