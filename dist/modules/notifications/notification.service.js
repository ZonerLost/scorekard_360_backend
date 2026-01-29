"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationService = void 0;
const notification_model_1 = require("./notification.model");
const user_model_1 = require("../user/user.model");
const notification_helpers_1 = require("./notification.helpers");
function fireAndForget(promise, context) {
    void promise.catch((err) => console.error("[notify]", context, err));
}
function buildDedupeKey(parts) {
    return parts
        .filter((p) => p !== undefined && p !== null)
        .map(String)
        .join(":");
}
exports.notificationService = {
    fireAndForget,
    buildDedupeKey,
    async notifyUser(userId, payload, opts) {
        return this.createNotification({ user: userId, ...payload }, opts);
    },
    async notifyAdmins(payload) {
        return this.adminBroadcast({ ...payload, roles: ["admin"] });
    },
    async createNotification(input, opts) {
        try {
            return await notification_model_1.Notification.create({
                user: input.user,
                title: input.title,
                message: input.message,
                type: input.type ?? "system",
                level: input.level ?? "info",
                data: input.data ?? {},
                dedupeKey: input.dedupeKey ?? null,
                expiresAt: input.expiresAt ?? null,
            });
        }
        catch (err) {
            if (opts?.ignoreDuplicate && (0, notification_helpers_1.isDuplicateKeyError)(err) && input.dedupeKey) {
                const existing = await notification_model_1.Notification.findOne({
                    user: input.user,
                    dedupeKey: input.dedupeKey,
                }).sort({ createdAt: -1 });
                if (existing)
                    return existing;
            }
            throw err;
        }
    },
    async listMyNotifications(params) {
        const page = (0, notification_helpers_1.clampInt)(params.page, 1, 1, 100000);
        const limit = (0, notification_helpers_1.clampInt)(params.limit, 20, 1, 100);
        const filter = { user: params.userId };
        if (params.unreadOnly)
            filter.isRead = false;
        if (params.type)
            filter.type = params.type;
        const [items, total] = await Promise.all([
            notification_model_1.Notification.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            notification_model_1.Notification.countDocuments(filter),
        ]);
        return {
            items,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
        };
    },
    async getUnreadCount(userId) {
        const count = await notification_model_1.Notification.countDocuments({
            user: userId,
            isRead: false,
        });
        return { unread: count };
    },
    async markOneRead(userId, notificationId) {
        return notification_model_1.Notification.findOneAndUpdate({ _id: notificationId, user: userId, isRead: false }, { $set: { isRead: true, readAt: new Date() } }, { new: true });
    },
    async markAllRead(userId) {
        const res = await notification_model_1.Notification.updateMany({ user: userId, isRead: false }, { $set: { isRead: true, readAt: new Date() } });
        return { modified: res.modifiedCount };
    },
    async deleteOne(userId, notificationId) {
        const res = await notification_model_1.Notification.deleteOne({ _id: notificationId, user: userId });
        return { deleted: res.deletedCount === 1 };
    },
    async adminListNotifications(params) {
        const page = (0, notification_helpers_1.clampInt)(params.page, 1, 1, 100000);
        const limit = (0, notification_helpers_1.clampInt)(params.limit, 50, 1, 200);
        const filter = {};
        if (params.userId)
            filter.user = params.userId;
        if (params.type)
            filter.type = params.type;
        if (params.unreadOnly)
            filter.isRead = false;
        const [items, total] = await Promise.all([
            notification_model_1.Notification.find(filter)
                .populate("user", "fullName email role membershipTier")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            notification_model_1.Notification.countDocuments(filter),
        ]);
        return { items, total, page, limit, pages: Math.ceil(total / limit) };
    },
    async adminSendToUser(userId, input) {
        return this.createNotification({
            user: userId,
            title: input.title,
            message: input.message,
            type: input.type ?? "system",
            level: input.level ?? "info",
            data: input.data ?? {},
            dedupeKey: input.dedupeKey ?? null,
            expiresAt: input.expiresAt ?? null,
        }, { ignoreDuplicate: true });
    },
    async adminBroadcast(input) {
        let userFilter = {};
        if (input.userIds?.length)
            userFilter._id = { $in: input.userIds };
        if (input.roles?.length)
            userFilter.role = { $in: input.roles };
        if (input.membershipTiers?.length)
            userFilter.membershipTier = { $in: input.membershipTiers };
        if (!input.userIds?.length && !input.roles?.length && !input.membershipTiers?.length) {
            userFilter = { role: { $in: ["user", "broker"] } };
        }
        const users = await user_model_1.User.find(userFilter).select("_id");
        if (!users.length) {
            return { inserted: 0 };
        }
        const docs = users.map((u) => ({
            user: u._id,
            title: input.title,
            message: input.message,
            type: input.type ?? "system",
            level: input.level ?? "info",
            data: input.data ?? {},
            dedupeKey: input.dedupeKey ? `${input.dedupeKey}:${u._id.toString()}` : null,
            expiresAt: input.expiresAt ?? null,
            isRead: false,
            readAt: null,
        }));
        let inserted = 0;
        try {
            const res = await notification_model_1.Notification.insertMany(docs, { ordered: false });
            inserted = res.length;
        }
        catch (err) {
            if (typeof err === "object" && err !== null && "insertedDocs" in err) {
                const insertedDocs = err.insertedDocs;
                if (Array.isArray(insertedDocs))
                    inserted = insertedDocs.length;
            }
        }
        return { inserted };
    },
};
