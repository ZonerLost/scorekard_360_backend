"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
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
            fullName: input.fullName,
            email: input.email,
            phone: input.phone,
            username: input.username,
            password: hashedPassword,
            dateOfBirth: new Date(input.dateOfBirth),
            role: input.role && input.role !== "admin" ? input.role : "user",
            membershipTier: "free", // default on signup
        });
        if (input.brokerCode) {
            try {
                await broker_service_1.brokerService.handleReferralOnSignup(input.brokerCode, user._id.toString());
            }
            catch (err) {
                // Log and continue so signup flow is not blocked
                console.error("Failed to handle referral on signup", err);
            }
        }
        const token = generateToken(user);
        return {
            token,
            user: sanitizeUser(user),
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
