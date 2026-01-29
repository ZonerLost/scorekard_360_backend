"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userService = void 0;
const user_model_1 = require("./user.model");
exports.userService = {
    async getProfile(userId) {
        return user_model_1.User.findById(userId).select("-password");
    },
    // Profile (name, phone, username, avatar, DOB)
    async updateProfile(userId, updates) {
        const allowed = [
            "fullName",
            "phone",
            "username",
            "avatarUrl",
            "dateOfBirth",
        ];
        const safeUpdates = {};
        for (const key of allowed) {
            const value = updates[key];
            if (value !== undefined) {
                // cast to any to avoid TypeScript inferring an intersection of field types
                safeUpdates[key] = value;
            }
        }
        return user_model_1.User.findByIdAndUpdate(userId, safeUpdates, {
            new: true,
            runValidators: true,
            projection: "-password",
        });
    },
    // Account settings (theme + language)
    async updateSettings(userId, updates) {
        const safeUpdates = {};
        if (updates.theme)
            safeUpdates.theme = updates.theme;
        if (updates.language)
            safeUpdates.language = updates.language;
        return user_model_1.User.findByIdAndUpdate(userId, safeUpdates, {
            new: true,
            runValidators: true,
            projection: "-password",
        });
    },
    // Linked accounts
    async getLinkedAccounts(userId) {
        const user = await user_model_1.User.findById(userId).select("linkedAccounts");
        return user?.linkedAccounts ?? [];
    },
    async linkAccount(userId, input) {
        const user = await user_model_1.User.findById(userId);
        if (!user)
            return null;
        const alreadyLinked = user.linkedAccounts.some((acc) => acc.provider === input.provider &&
            acc.providerId === input.providerId);
        if (!alreadyLinked) {
            user.linkedAccounts.push({
                provider: input.provider,
                providerId: input.providerId,
                email: input.email,
                linkedAt: new Date(),
            });
            await user.save();
        }
        return user.linkedAccounts;
    },
    async unlinkAccount(userId, provider) {
        const user = await user_model_1.User.findById(userId);
        if (!user)
            return null;
        user.linkedAccounts = user.linkedAccounts.filter((acc) => acc.provider !== provider);
        await user.save();
        return user.linkedAccounts;
    },
    // Deactivate account
    async deactivate(userId) {
        return user_model_1.User.findByIdAndUpdate(userId, { status: "deactivated" }, { new: true, runValidators: true, projection: "-password" });
    },
    // ----- admin stuff (unchanged) -----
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
