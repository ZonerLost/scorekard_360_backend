import { Notification } from "./notification.model";
import { User } from "../user/user.model";
import type {
  AdminBroadcastInput,
  CreateNotificationInput,
  NotificationType,
} from "./notification.types";
import { clampInt, isDuplicateKeyError } from "./notification.helpers";

function fireAndForget(promise: Promise<unknown>, context: string): void {
  void promise.catch((err) => console.error("[notify]", context, err));
}

function buildDedupeKey(parts: Array<string | number | undefined | null>) {
  return parts
    .filter((p): p is string | number => p !== undefined && p !== null)
    .map(String)
    .join(":");
}

export const notificationService = {
  fireAndForget,
  buildDedupeKey,

  async notifyUser(
    userId: string,
    payload: Omit<CreateNotificationInput, "user">,
    opts?: { ignoreDuplicate?: boolean }
  ) {
    return this.createNotification({ user: userId, ...payload }, opts);
  },

  async notifyAdmins(payload: Omit<AdminBroadcastInput, "roles">) {
    return this.adminBroadcast({ ...payload, roles: ["admin"] });
  },

  async createNotification(
    input: CreateNotificationInput,
    opts?: { ignoreDuplicate?: boolean }
  ) {
    try {
      return await Notification.create({
        user: input.user,
        title: input.title,
        message: input.message,
        type: input.type ?? "system",
        level: input.level ?? "info",
        data: input.data ?? {},
        dedupeKey: input.dedupeKey ?? null,
        expiresAt: input.expiresAt ?? null,
      });
    } catch (err: unknown) {
      if (opts?.ignoreDuplicate && isDuplicateKeyError(err) && input.dedupeKey) {
        const existing = await Notification.findOne({
          user: input.user,
          dedupeKey: input.dedupeKey,
        }).sort({ createdAt: -1 });
        if (existing) return existing;
      }
      throw err;
    }
  },

  async listMyNotifications(params: {
    userId: string;
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
    type?: NotificationType;
  }) {
    const page = clampInt(params.page, 1, 1, 100000);
    const limit = clampInt(params.limit, 20, 1, 100);

    const filter: Record<string, unknown> = { user: params.userId };
    if (params.unreadOnly) filter.isRead = false;
    if (params.type) filter.type = params.type;

    const [items, total] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Notification.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  },

  async getUnreadCount(userId: string) {
    const count = await Notification.countDocuments({
      user: userId,
      isRead: false,
    });
    return { unread: count };
  },

  async markOneRead(userId: string, notificationId: string) {
    return Notification.findOneAndUpdate(
      { _id: notificationId, user: userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );
  },

  async markAllRead(userId: string) {
    const res = await Notification.updateMany(
      { user: userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    return { modified: res.modifiedCount };
  },

  async deleteOne(userId: string, notificationId: string) {
    const res = await Notification.deleteOne({ _id: notificationId, user: userId });
    return { deleted: res.deletedCount === 1 };
  },

  async adminListNotifications(params: {
    page?: number;
    limit?: number;
    userId?: string;
    type?: NotificationType;
    unreadOnly?: boolean;
  }) {
    const page = clampInt(params.page, 1, 1, 100000);
    const limit = clampInt(params.limit, 50, 1, 200);

    const filter: Record<string, unknown> = {};
    if (params.userId) filter.user = params.userId;
    if (params.type) filter.type = params.type;
    if (params.unreadOnly) filter.isRead = false;

    const [items, total] = await Promise.all([
      Notification.find(filter)
        .populate("user", "fullName email role membershipTier")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Notification.countDocuments(filter),
    ]);

    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  },

  async adminSendToUser(
    userId: string,
    input: Omit<CreateNotificationInput, "user">
  ) {
    return this.createNotification(
      {
        user: userId,
        title: input.title,
        message: input.message,
        type: input.type ?? "system",
        level: input.level ?? "info",
        data: input.data ?? {},
        dedupeKey: input.dedupeKey ?? null,
        expiresAt: input.expiresAt ?? null,
      },
      { ignoreDuplicate: true }
    );
  },

  async adminBroadcast(input: AdminBroadcastInput) {
    let userFilter: Record<string, unknown> = {};

    if (input.userIds?.length) userFilter._id = { $in: input.userIds };
    if (input.roles?.length) userFilter.role = { $in: input.roles };
    if (input.membershipTiers?.length)
      userFilter.membershipTier = { $in: input.membershipTiers };

    if (!input.userIds?.length && !input.roles?.length && !input.membershipTiers?.length) {
      userFilter = { role: { $in: ["user", "broker"] } };
    }

    const users = await User.find(userFilter).select("_id");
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
      const res = await Notification.insertMany(docs, { ordered: false });
      inserted = res.length;
    } catch (err: unknown) {
      if (typeof err === "object" && err !== null && "insertedDocs" in err) {
        const insertedDocs = (err as Record<string, unknown>).insertedDocs;
        if (Array.isArray(insertedDocs)) inserted = insertedDocs.length;
      }
    }

    return { inserted };
  },
};
