"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userService = void 0;
const user_model_1 = require("./user.model");
exports.userService = {
    async getProfile(userId) {
        return user_model_1.User.findById(userId).select("-password");
    },
    // Restrict updateable fields to avoid leaking mongoose internals through keyof IUser
    // (Document adds many methods that break strict type checks)
    async updateProfile(userId, updates) {
        const allowed = ["fullName", "phone", "username"];
        const safeUpdates = {};
        for (const key of allowed) {
            const value = updates[key];
            if (value !== undefined) {
                safeUpdates[key] = value;
            }
        }
        return user_model_1.User.findByIdAndUpdate(userId, safeUpdates, {
            new: true,
            runValidators: true,
            projection: "-password",
        });
    },
    async listUsers(params) {
        const page = params.page ?? 1;
        const limit = params.limit ?? 20;
        const query = {};
        if (params.role)
            query.role = params.role;
        if (params.membershipTier)
            query.membershipTier = params.membershipTier;
        const [items, total] = await Promise.all([
            user_model_1.User.find(query)
                .select("-password")
                .skip((page - 1) * limit)
                .limit(limit)
                .sort({ createdAt: -1 }),
            user_model_1.User.countDocuments(query),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
    async getById(id) {
        return user_model_1.User.findById(id).select("-password");
    },
    async updateMembership(id, membershipTier) {
        return user_model_1.User.findByIdAndUpdate(id, { membershipTier }, { new: true, runValidators: true, projection: "-password" });
    },
};
